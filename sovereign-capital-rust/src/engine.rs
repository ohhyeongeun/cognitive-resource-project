use std::fs;
use std::io::Read;

const MAX_SAVE_BYTES: usize = 2_000_000;

use crate::data::{
    default_social_groups, get_country_eras, get_country_stocks, get_era_events,
    get_historical_country_mult, get_rivals, PLAYABLE_COUNTRIES, SCENARIO_POOL,
};
use crate::models::{
    Difficulty, DiplomaticDoctrine, FiscalRule, FiscalStance, GameState, PartySystem,
    RealEstatePolicy, RegimeType, RivalNation, RndAllocation, Stock,
};

pub fn next_rand(seed: &mut u64) -> f64 {
    *seed = seed
        .wrapping_mul(6364136223846793005)
        .wrapping_add(1442695040888963407);
    ((*seed >> 11) as f64) / ((1u64 << 53) as f64)
}

pub fn shift_group_approval(state: &mut GameState, w: i32, s: i32, c: i32, p: i32, r: i32) {
    let g = &mut state.social_groups;
    g.workers_app = (g.workers_app + w).clamp(0, 100);
    g.smb_app = (g.smb_app + s).clamp(0, 100);
    g.capital_app = (g.capital_app + c).clamp(0, 100);
    g.public_app = (g.public_app + p).clamp(0, 100);
    g.retiree_app = (g.retiree_app + r).clamp(0, 100);
    state.approval = g.weighted_approval();
}

/// 게임 중 1회만 실행 가능한 행동의 대기 값
const PERMANENT: i32 = i32::MAX;

fn check_cooldown(state: &GameState, key: &str, what: &str) -> Result<(), String> {
    if let Some((_, ready)) = state.action_cooldowns.iter().find(|(k, _)| k == key) {
        if *ready == PERMANENT {
            return Err(format!("[{}] 이미 완료되어 다시 실행할 수 없습니다.", what));
        }
        if state.turn < *ready {
            return Err(format!("[{}] {}턴 뒤에 다시 실행할 수 있습니다.", what, *ready - state.turn));
        }
    }
    Ok(())
}

fn set_cooldown(state: &mut GameState, key: &str, turns: i32) {
    let ready = if turns == PERMANENT { PERMANENT } else { state.turn + turns };
    state.action_cooldowns.retain(|(k, _)| k != key);
    state.action_cooldowns.push((key.to_string(), ready));
}

fn stance_approval_profile(stance: FiscalStance) -> [i32; 5] {
    match stance {
        FiscalStance::Austerity => [-4, -3, 3, -6, -4],
        FiscalStance::BalancedRule => [0, 1, 2, 0, 1],
        FiscalStance::Expansionary => [5, 4, -2, 5, 3],
    }
}

fn real_estate_approval_profile(policy: RealEstatePolicy) -> [i32; 5] {
    match policy {
        RealEstatePolicy::SupplyBoom => [-2, 2, 5, 0, 4],
        RealEstatePolicy::TaxTightening => [4, -3, -6, 1, -4],
        RealEstatePolicy::BalancedRent => [3, 1, -1, 1, 1],
    }
}

/// 정책 전환 시 (새 정책 효과 - 기존 정책 효과)만큼만 지지율을 움직인다.
/// 정책을 왕복 전환해도 지지율이 누적 상승하지 않는다.
fn shift_by_profile_change(state: &mut GameState, from: [i32; 5], to: [i32; 5]) {
    shift_group_approval(state, to[0] - from[0], to[1] - from[1], to[2] - from[2], to[3] - from[3], to[4] - from[4]);
}

pub fn compute_tfp(rnd_budget_pct: f64, alloc: &RndAllocation, dem_index: i32, policy_trust: i32) -> f64 {
    let ai_factor = (alloc.ai_ax as f64) * 0.00018;
    let bio_factor = (alloc.bio_welfare as f64) * 0.00008;
    let green_factor = (alloc.green_energy as f64) * 0.00007;
    let def_factor = (alloc.defense_space as f64) * 0.00009;
    let budget_mult = (rnd_budget_pct / 2.5).clamp(0.4, 2.2);
    let inst_mult = 0.8 + ((dem_index + policy_trust) as f64) / 400.0;
    ((ai_factor + bio_factor + green_factor + def_factor) * budget_mult * inst_mult * 10000.0).round() / 10000.0
}

pub fn compute_credit_rating(debt_ratio: f64, primary_balance: f64, gdp: f64, dem_index: i32, war_level: i32, rule: FiscalRule) -> &'static str {
    let pb_ratio = (primary_balance / gdp.max(1.0)) * 100.0;
    let inst_bonus = if dem_index >= 70 { 4.0 } else if dem_index < 30 { -6.0 } else { 0.0 };
    let rule_bonus = match rule {
        FiscalRule::None => 0.0,
        FiscalRule::DeficitCap3Pct => 4.0,
        FiscalRule::DebtBrake60Pct => 7.0,
    };
    let war_penalty = (war_level as f64) * 8.0;
    let score = 100.0 - (debt_ratio * 0.45) + (pb_ratio * 3.0) + inst_bonus + rule_bonus - war_penalty;
    if score >= 82.0 { "AAA" }
    else if score >= 68.0 { "AA" }
    else if score >= 52.0 { "A" }
    else if score >= 36.0 { "BBB" }
    else if score >= 20.0 { "BB" }
    else { "B" }
}

pub fn compute_bond_yield(base_rate: f64, debt_ratio: f64, inflation: f64, stance: FiscalStance, dem_index: i32, war_level: i32, rule: FiscalRule) -> f64 {
    let term_premium = 0.65;
    let fiscal_risk_spread = ((debt_ratio - 50.0).max(0.0) * 0.025)
        + match stance {
            FiscalStance::Austerity => -0.25,
            FiscalStance::BalancedRule => 0.0,
            FiscalStance::Expansionary => 0.45,
        };
    let rule_spread = match rule {
        FiscalRule::None => 0.25,
        FiscalRule::DeficitCap3Pct => -0.20,
        FiscalRule::DebtBrake60Pct => -0.45,
    };
    let regime_spread = if dem_index < 35 { 0.65 } else if dem_index >= 75 { -0.15 } else { 0.10 };
    let war_spread = (war_level as f64) * 0.85;
    let crowding_out = (inflation - 2.5).max(0.0) * 0.20;
    let y = base_rate + term_premium + fiscal_risk_spread + rule_spread + crowding_out + regime_spread + war_spread;
    ((y.clamp(0.5, 25.0)) * 100.0).round() / 100.0
}

pub fn laffer_efficiency(tax_rate: f64) -> f64 {
    let diff = (tax_rate - 24.0) / 16.0;
    (1.0 - 0.35 * diff * diff).clamp(0.55, 1.02)
}

pub fn new_game(cid: &str, era_year: i32, difficulty: Difficulty) -> GameState {
    let c = PLAYABLE_COUNTRIES.iter().find(|x| x.id == cid).unwrap_or(&PLAYABLE_COUNTRIES[0]);
    let eras = get_country_eras(c.id);
    let era = eras.iter().find(|e| e.year == era_year).unwrap_or_else(|| eras.last().unwrap());

    let hist_mult = get_historical_country_mult(c.id, era.year);
    let gdp = (c.base_gdp * era.scale * hist_mult).round();
    let cash = (c.base_cash * era.scale * hist_mult * difficulty.cash_mult()).round();
    let debt = (gdp * (era.debt_ratio / 100.0)).round();
    let base_rate = (c.base_rate + era.rate_add).clamp(0.25, 24.0);
    let inflation = (2.4 + era.inf_add).clamp(0.2, 18.0);
    let fx_rate = (1320.0 + era.fx_add).max(850.0);

    let aging_ratio = ((c.aging_ratio * (0.72 + 0.28 * era.scale)).clamp(7.0, 31.0) * 10.0).round() / 10.0;
    let population_m = ((c.population_m * (0.88 + 0.12 * era.scale)) * 10.0).round() / 10.0;
    let unemployment_rate = ((c.base_unemployment + era.unemp_add).clamp(1.5, 22.0) * 10.0).round() / 10.0;
    let social_groups = default_social_groups(c.id, aging_ratio);
    let approval = social_groups.weighted_approval();

    let tax_rate = c.default_tax_rate;
    let fiscal_stance = if era.war_level >= 2 { FiscalStance::Expansionary } else { FiscalStance::BalancedRule };
    let fiscal_rule = if c.id == "de" { FiscalRule::DebtBrake60Pct } else { FiscalRule::None };
    let dem_index = c.default_dem_index;
    let policy_trust = if dem_index >= 70 { 62 } else { 42 };
    let rnd_budget_pct = if c.id == "kr" { 4.2 } else if c.id == "us" || c.id == "jp" { 3.4 } else { 2.4 };
    let rnd_alloc = RndAllocation { ai_ax: 40, bio_welfare: 25, green_energy: 20, defense_space: 15 };
    let tfp_growth = compute_tfp(rnd_budget_pct, &rnd_alloc, dem_index, policy_trust);

    let bond_yield = compute_bond_yield(base_rate, era.debt_ratio, inflation, fiscal_stance, dem_index, era.war_level, fiscal_rule);
    let credit_rating = compute_credit_rating(era.debt_ratio, 0.0, gdp, dem_index, era.war_level, fiscal_rule).to_string();
    let nwf_reserve = if c.id == "ru" { (110.0 * era.scale).max(25.0).round() } else { (50.0 * era.scale).round() };

    GameState {
        country_id: c.id.to_string(),
        country_name: c.name.to_string(),
        country_flag: c.flag.to_string(),
        difficulty,
        turn: 1,
        max_turns: 40,
        year: era.year,
        quarter: 1,
        gdp,
        cash,
        debt,
        base_rate,
        inflation,
        fx_rate,
        real_estate_index: 100.0,
        population_m,
        aging_ratio,
        unemployment_rate,
        social_groups,
        approval,
        influence_points: 20,
        shadow_capital: 15.0,
        xp: 0,
        party_system: PartySystem::TwoParty,
        divided_gov: false,
        real_estate_policy: RealEstatePolicy::BalancedRent,
        fiscal_stance,
        fiscal_rule,
        tax_rate,
        bond_yield,
        primary_balance: 0.0,
        overall_balance: 0.0,
        credit_rating: credit_rating.clone(),
        rate_changes_this_turn: 0,
        action_cooldowns: Vec::new(),
        rnd_budget_pct,
        rnd_alloc,
        tfp_growth,
        policy_trust,
        deliberative_ready: false,
        enacted_laws: Vec::new(),
        war_level: era.war_level,
        nwf_reserve,
        democratic_index: dem_index,
        polarization: 30,
        secret_police_level: if dem_index < 30 { 2 } else { 0 },
        soft_power: if dem_index >= 70 { 65 } else { 38 },
        diplomatic_doctrine: if c.id == "ru" { DiplomaticDoctrine::Realpolitik } else { DiplomaticDoctrine::Hedging },
        backers_count: 0,
        ma_count: 0,
        arms_profit_total: 0.0,
        region_levels: c.regions.iter().map(|r| ((*r).to_string(), 1)).collect(),
        stocks: get_country_stocks(c.id, era.scale),
        rivals: get_rivals(c.id, era.year, era.scale),
        triggered_events: Vec::new(),
        logs: vec![format!(
            "[{}년 Q1] {} {} ({}) 시작 — 인구 {:.1}M, 실업률 {:.1}%, R&D {:.1}%, 신용 {}",
            era.year, c.flag, c.name, era.label, population_m, unemployment_rate, rnd_budget_pct, credit_rating
        )],
        game_over: false,
        ending_reason: String::new(),
        rng_seed: (era.year as u64) * 987654321 ^ 0xCAFEBABE,
    }
}

pub fn policy_ip_cost(state: &GameState) -> i32 {
    if RegimeType::from_index(state.democratic_index) == RegimeType::Autocracy { 0 }
    else if state.divided_gov { 10 }
    else { 0 }
}

pub fn push_log(state: &mut GameState, msg: String) {
    state.logs.insert(0, format!("[T{}] {}", state.turn, msg));
    if state.logs.len() > 30 { state.logs.truncate(30); }
}

/// R&D Budget & 4-Pillar Sector Allocation (Innovation Economics)
pub fn set_rnd_policy(state: &mut GameState, budget_pct: f64, alloc: RndAllocation) -> Result<(), String> {
    if alloc.ai_ax + alloc.bio_welfare + alloc.green_energy + alloc.defense_space != 100 {
        return Err("R&D 배분 비율의 합은 반드시 100%여야 합니다.".to_string());
    }
    if alloc.ai_ax < 0 || alloc.bio_welfare < 0 || alloc.green_energy < 0 || alloc.defense_space < 0 {
        return Err("R&D 배분 비율은 음수가 될 수 없습니다.".to_string());
    }
    let budget_pct = budget_pct.clamp(1.0, 6.0);
    if alloc == state.rnd_alloc && (budget_pct - state.rnd_budget_pct).abs() < 1e-9 {
        return Err("이미 동일한 R&D 전략을 시행 중입니다.".to_string());
    }
    check_cooldown(state, "rnd_policy", "R&D 전략 개편")?;
    set_cooldown(state, "rnd_policy", 4); // 예산 주기: 연 1회(4분기)
    state.rnd_budget_pct = budget_pct;
    state.rnd_alloc = alloc;
    state.tfp_growth = compute_tfp(state.rnd_budget_pct, &state.rnd_alloc, state.democratic_index, state.policy_trust);
    if state.rnd_alloc.ai_ax >= 50 {
        shift_group_approval(state, -1, 0, 4, 0, -1); // AI 집중: 기업 환영 vs 노동 대체 불안
    } else if state.rnd_alloc.bio_welfare >= 40 {
        shift_group_approval(state, 2, 1, 0, 1, 4); // 바이오/복지 집중: 은퇴·노동층 환영
    }
    push_log(
        state,
        format!(
            "R&D 전략 개편 (GDP 대비 {:.1}%, AI {}% / 바이오 {}% / 그린 {}% / 국방 {}%) → TFP +{:.2}%p",
            state.rnd_budget_pct, state.rnd_alloc.ai_ax, state.rnd_alloc.bio_welfare,
            state.rnd_alloc.green_energy, state.rnd_alloc.defense_space, state.tfp_growth * 100.0
        ),
    );
    Ok(())
}

/// Legal Fiscal Rule Enactment (Law + Public Finance)
pub fn enact_fiscal_rule(state: &mut GameState, rule: FiscalRule) -> Result<(), String> {
    if state.fiscal_rule == rule {
        return Err("이미 동일한 재정준칙이 시행 중입니다.".to_string());
    }
    check_cooldown(state, "fiscal_rule", "재정준칙 입법")?;
    let ip_cost = policy_ip_cost(state) + 5;
    if state.influence_points < ip_cost {
        return Err(format!("재정준칙 입법에는 영향력 {} IP가 필요합니다.", ip_cost));
    }
    state.influence_points -= ip_cost;
    set_cooldown(state, "fiscal_rule", 4);
    // 신뢰도: 최초 제정 +6, 강화 +3, 완화·폐지 -3 (준칙 왕복 개정으로 신뢰도를 쌓는 것을 방지)
    let strictness = |r: FiscalRule| -> i32 {
        match r {
            FiscalRule::None => 0,
            FiscalRule::DeficitCap3Pct => 1,
            FiscalRule::DebtBrake60Pct => 2,
        }
    };
    let trust_delta = if state.fiscal_rule == FiscalRule::None { 6 }
        else if strictness(rule) > strictness(state.fiscal_rule) { 3 }
        else { -3 };
    state.fiscal_rule = rule;
    state.policy_trust = (state.policy_trust + trust_delta).clamp(0, 100);
    if rule == FiscalRule::DebtBrake60Pct && state.fiscal_stance == FiscalStance::Expansionary {
        let prev = state.fiscal_stance;
        state.fiscal_stance = FiscalStance::BalancedRule;
        shift_by_profile_change(state, stance_approval_profile(prev), stance_approval_profile(FiscalStance::BalancedRule));
        push_log(state, "국가채무 브레이크법 시행으로 확장 재정이 균형 재정으로 강제 전환되었습니다.".to_string());
    }
    let debt_ratio = (state.debt / state.gdp.max(1.0)) * 100.0;
    state.bond_yield = compute_bond_yield(state.base_rate, debt_ratio, state.inflation, state.fiscal_stance, state.democratic_index, state.war_level, state.fiscal_rule);
    push_log(state, format!("법적 재정준칙 제정: {} (국채금리 {:.2}%, 신뢰도 {})", rule.label(), state.bond_yield, state.policy_trust));
    Ok(())
}

/// Public Conflict Management & Data-Driven Deliberative Council
pub fn run_deliberative_council(state: &mut GameState) -> Result<(), String> {
    if state.deliberative_ready {
        return Err("이미 공론화를 마쳤습니다. 구조개혁 입법에 먼저 활용하세요.".to_string());
    }
    if state.cash < 8.0 || state.influence_points < 5 {
        return Err("숙의·공론화 위원회 및 데이터 시뮬레이션 공개에는 국고 ₩8조 + 5 IP가 필요합니다.".to_string());
    }
    state.cash -= 8.0;
    state.influence_points -= 5;
    state.polarization = (state.polarization - 12).max(0);
    state.policy_trust = (state.policy_trust + 10).min(100);
    state.deliberative_ready = true;
    shift_group_approval(state, 2, 2, 2, 2, 2);
    push_log(state, format!("데이터 기반 숙의·공론화 완료! 양극화 {}, 정책신뢰도 {} (다음 구조개혁 반발 50% 경감)", state.polarization, state.policy_trust));
    Ok(())
}

/// Structural Reforms & Legal Regulations (Demography, Welfare, Labor, AI/Carbon Law)
pub fn enact_structural_law(state: &mut GameState, kind: u8) -> Result<(), String> {
    let law_id = match kind {
        1 => "pension_reform",
        2 => "retirement_extension",
        3 => "immigration_talent",
        4 => "ai_platform_regulation",
        _ => return Err("알 수 없는 입법/개혁 항목입니다.".to_string()),
    };
    if state.enacted_laws.contains(&law_id.to_string()) {
        return Err("이미 제정·시행 중인 법률입니다.".to_string());
    }
    let ip_cost = policy_ip_cost(state) + if state.deliberative_ready { 4 } else { 8 };
    if state.influence_points < ip_cost {
        return Err(format!("법안 입법에는 영향력 {} IP가 필요합니다.", ip_cost));
    }
    state.influence_points -= ip_cost;
    let damp = if state.deliberative_ready { 0.5 } else { 1.0 };
    let scale_neg = |v: i32| -> i32 { if v < 0 { ((v as f64) * damp).round() as i32 } else { v } };

    match kind {
        1 => {
            // 연금·건강보험 개혁법
            state.enacted_laws.push(law_id.to_string());
            state.aging_ratio = (state.aging_ratio - 1.2).max(8.0); // 복지 부담 경감 환산
            shift_group_approval(state, scale_neg(-2), scale_neg(-2), 3, 2, scale_neg(-8));
            push_log(state, "연금·건강보험 구조개혁법 통과! 장기 복지 적자 완화 (은퇴층 반발)".to_string());
        }
        2 => {
            // 정년 연장·임금체계 개편법
            state.enacted_laws.push(law_id.to_string());
            state.unemployment_rate = (state.unemployment_rate - 0.5).max(1.5);
            shift_group_approval(state, 4, 1, scale_neg(-6), 3, 6);
            push_log(state, "정년 연장·임금체계 개편법 통과! 고령 인력 재편입 (기업가 부담)".to_string());
        }
        3 => {
            // 합리적 이민·글로벌 인재 비자법
            state.enacted_laws.push(law_id.to_string());
            state.population_m = ((state.population_m + 0.8) * 10.0).round() / 10.0;
            state.aging_ratio = (state.aging_ratio - 0.6).max(8.0);
            shift_group_approval(state, scale_neg(-4), 2, 6, 1, scale_neg(-4));
            push_log(state, "이민청·글로벌 인재 비자법 통과! 생산연령인구 확충 (+0.8M)".to_string());
        }
        4 => {
            // AI 기본법·플랫폼 공정화 규제
            state.enacted_laws.push(law_id.to_string());
            state.policy_trust = (state.policy_trust + 8).min(100);
            state.tfp_growth = compute_tfp(state.rnd_budget_pct, &state.rnd_alloc, state.democratic_index, state.policy_trust);
            shift_group_approval(state, 4, 5, scale_neg(-5), 3, 2);
            push_log(state, "AI 기본법·플랫폼 공정화법 제정! 신뢰도·소상공인↑ (빅테크 규제 부담)".to_string());
        }
        _ => {}
    }
    state.deliberative_ready = false;
    state.xp += 25;
    Ok(())
}

pub fn adjust_rate(state: &mut GameState, delta: f64) -> Result<(), String> {
    if state.rate_changes_this_turn >= 1 {
        return Err("기준금리는 한 턴에 1회만 조절할 수 있습니다.".to_string());
    }
    let next = ((state.base_rate + delta).clamp(0.25, 25.0) * 100.0).round() / 100.0;
    if (next - state.base_rate).abs() < 1e-9 {
        return Err("기준금리가 이미 허용 범위(0.25%~25%)의 한계에 도달했습니다.".to_string());
    }
    state.base_rate = next;
    state.rate_changes_this_turn += 1;
    let debt_ratio = (state.debt / state.gdp.max(1.0)) * 100.0;
    state.bond_yield = compute_bond_yield(state.base_rate, debt_ratio, state.inflation, state.fiscal_stance, state.democratic_index, state.war_level, state.fiscal_rule);
    if delta > 0.0 {
        state.inflation = (state.inflation - 0.35).max(0.2);
        state.fx_rate = (state.fx_rate - 14.0).max(800.0);
        shift_group_approval(state, -2, -5, -3, 0, 3);
        push_log(state, format!("기준금리 인상 → {:.2}% (물가↓ vs 자영업·고용 부담)", state.base_rate));
    } else {
        state.inflation = (state.inflation + 0.35).min(20.0);
        state.fx_rate += 12.0;
        shift_group_approval(state, 2, 4, 3, 0, -3);
        push_log(state, format!("기준금리 인하 → {:.2}% (자영업·투자↑ vs 물가·은퇴층 부담)", state.base_rate));
    }
    Ok(())
}

pub fn set_fiscal_stance(state: &mut GameState, stance: FiscalStance) -> Result<(), String> {
    if state.fiscal_rule == FiscalRule::DebtBrake60Pct && stance == FiscalStance::Expansionary {
        return Err("국가채무 브레이크법이 시행 중이어서 확장 재정 전환이 법적으로 제한됩니다.".to_string());
    }
    if state.fiscal_stance == stance {
        return Err("이미 해당 재정 기조를 시행 중입니다.".to_string());
    }
    check_cooldown(state, "fiscal_stance", "재정 기조 전환")?;
    let ip_cost = policy_ip_cost(state);
    if state.influence_points < ip_cost {
        return Err(format!("여소야대 국면에서는 예산안/재정 기조 전환에 {} IP가 필요합니다.", ip_cost));
    }
    state.influence_points -= ip_cost;
    set_cooldown(state, "fiscal_stance", 1);
    let prev = state.fiscal_stance;
    state.fiscal_stance = stance;
    shift_by_profile_change(state, stance_approval_profile(prev), stance_approval_profile(stance));
    let debt_ratio = (state.debt / state.gdp.max(1.0)) * 100.0;
    state.bond_yield = compute_bond_yield(state.base_rate, debt_ratio, state.inflation, state.fiscal_stance, state.democratic_index, state.war_level, state.fiscal_rule);
    push_log(state, format!("재정 기조 전환: {} (국채금리 {:.2}%)", stance.label(), state.bond_yield));
    Ok(())
}

pub fn adjust_tax_rate(state: &mut GameState, delta: f64) -> Result<(), String> {
    let ip_cost = policy_ip_cost(state);
    if state.influence_points < ip_cost {
        return Err(format!("여소야대 국면에서는 세법 개정에 {} IP가 필요합니다.", ip_cost));
    }
    let next = (state.tax_rate + delta).clamp(12.0, 38.0);
    if (next - state.tax_rate).abs() < 1e-9 {
        return Err("세율이 이미 허용 범위(12%~38%)의 한계에 도달했습니다.".to_string());
    }
    check_cooldown(state, "tax_rate", "세율 조정")?;
    state.influence_points -= ip_cost;
    set_cooldown(state, "tax_rate", 1);
    state.tax_rate = next;
    if delta > 0.0 {
        shift_group_approval(state, -2, -5, -7, 2, -1);
    } else {
        shift_group_approval(state, 2, 5, 7, -2, 1);
    }
    let eff = laffer_efficiency(state.tax_rate) * 100.0;
    push_log(state, format!("실효세율 조정 → {:.1}% (래퍼 징수효율 {:.1}%)", state.tax_rate, eff));
    Ok(())
}

pub fn wartime_economic_action(state: &mut GameState, kind: u8) -> Result<(), String> {
    let (cd_key, cd_label, cd_turns) = match kind {
        1 => ("war_nwf", "국부펀드 인출", 1),
        2 => ("war_windfall_tax", "횡재세 부과", 4),
        3 => ("war_shadow_fleet", "그림자 선단", 1),
        4 => ("war_keynes", "전시 케인스주의", 1),
        5 => ("war_capital_control", "자본통제", 4),
        6 => ("war_ceasefire", "정전 협상", 1),
        _ => return Err("알 수 없는 전시 경제 명령입니다.".to_string()),
    };
    check_cooldown(state, cd_key, cd_label)?;
    match kind {
        1 => {
            if state.nwf_reserve < 20.0 { return Err("국부펀드(NWF) 가용 유동성이 고갈되었습니다.".to_string()); }
            let draw = 28.0_f64.min(state.nwf_reserve);
            state.nwf_reserve -= draw;
            state.cash += draw;
            state.inflation = (state.inflation + 0.5).min(22.0);
            shift_group_approval(state, 1, 1, -2, 3, 1);
            push_log(state, format!("국부펀드(NWF) ₩{:.0}조 인출 투입 (잔고 ₩{:.0}조)", draw, state.nwf_reserve));
        }
        2 => {
            if state.influence_points < 5 { return Err("에너지·횡재세 부과에 영향력 5 IP가 필요합니다.".to_string()); }
            state.influence_points -= 5;
            state.cash += 22.0;
            shift_group_approval(state, 2, 0, -7, 2, 1);
            for st in &mut state.stocks {
                if st.sector.contains("에너지") || st.sector.contains("석유") { st.price = (st.price * 0.94).max(5.0); }
            }
            push_log(state, "전시 횡재세·에너지 수출관세 징수 (+₩22조, 기업·금융층 반발)".to_string());
        }
        3 => {
            if state.cash < 10.0 { return Err("그림자 선단·대체 결제망 구축에 국고 ₩10조가 필요합니다.".to_string()); }
            state.cash -= 10.0;
            state.shadow_capital += 18.0;
            state.gdp += state.gdp * 0.008;
            for rv in &mut state.rivals {
                if matches!(rv.id.as_str(), "us" | "de" | "gb") { rv.relation = (rv.relation - 6).max(0); }
            }
            push_log(state, "그림자 선단·비달러 우회 결제 가동 (비자금 +₩18조, GDP +0.8%)".to_string());
        }
        4 => {
            if state.cash < 14.0 { return Err("군수 공장 증설에 국고 ₩14조가 필요합니다.".to_string()); }
            state.cash -= 14.0;
            state.gdp += state.gdp * 0.015;
            state.arms_profit_total += 22.0;
            state.inflation = (state.inflation + 1.1).min(22.0);
            state.debt += 16.0;
            state.unemployment_rate = (state.unemployment_rate - 0.3).max(1.2);
            shift_group_approval(state, 3, -2, 1, 5, -2);
            push_log(state, "군산복합체 전시 케인스주의 가동 (실업↓·공공↑, 물가 +1.1%p)".to_string());
        }
        5 => {
            state.fx_rate = (state.fx_rate - 45.0).max(850.0);
            state.democratic_index = (state.democratic_index - 6).max(0);
            state.soft_power = (state.soft_power - 5).max(0);
            shift_group_approval(state, -1, -3, -8, 1, 0);
            push_log(state, "자본통제·국채 강제 소화 발동 (환율 방어 vs 기업·금융층 반발)".to_string());
        }
        6 => {
            if state.war_level == 0 { return Err("현재 평시 상태입니다.".to_string()); }
            if state.influence_points < 12 { return Err("정전 협상에 12 IP가 필요합니다.".to_string()); }
            state.influence_points -= 12;
            state.war_level -= 1;
            shift_group_approval(state, 4, 3, 4, -6, -2);
            for rv in &mut state.rivals { rv.relation = (rv.relation + 8).min(100); }
            push_log(state, format!("전비 감축·정전 협상 진전 → 전시 단계 Lv.{}", state.war_level));
        }
        _ => return Err("알 수 없는 전시 경제 명령입니다.".to_string()),
    }
    set_cooldown(state, cd_key, cd_turns);
    Ok(())
}

pub fn set_real_estate_policy(state: &mut GameState, policy: RealEstatePolicy) -> Result<(), String> {
    let ip_cost = policy_ip_cost(state);
    if state.influence_points < ip_cost {
        return Err(format!("여소야대 국면에서는 법안 통과에 {} IP가 필요합니다.", ip_cost));
    }
    if state.real_estate_policy == policy {
        return Err("이미 해당 부동산 정책을 시행 중입니다.".to_string());
    }
    check_cooldown(state, "real_estate_policy", "부동산 정책 전환")?;
    state.influence_points -= ip_cost;
    set_cooldown(state, "real_estate_policy", 1);
    let prev = state.real_estate_policy;
    state.real_estate_policy = policy;
    shift_by_profile_change(state, real_estate_approval_profile(prev), real_estate_approval_profile(policy));
    push_log(state, format!("부동산 정책 전환: {}", policy.label()));
    Ok(())
}

pub fn set_party_system(state: &mut GameState, sys: PartySystem) -> Result<(), String> {
    if state.party_system == sys {
        return Err("이미 해당 정당 체제입니다.".to_string());
    }
    let ip_cost = 15;
    if state.influence_points < ip_cost { return Err("정당 체제 개편에는 영향력 15 IP가 필요합니다.".to_string()); }
    state.influence_points -= ip_cost;
    state.party_system = sys;
    push_log(state, format!("정당 체제 개편 완료: {}", sys.label()));
    Ok(())
}

pub fn domestic_politics_action(state: &mut GameState, kind: u8) -> Result<(), String> {
    let (cd_key, cd_label) = match kind {
        1 => ("dom_secret_police", "비밀경찰 증강"),
        2 => ("dom_surveillance", "야당·언론 사찰 공작"),
        3 => ("dom_reform", "민주주의·제도 개혁"),
        _ => return Err("알 수 없는 국내정치 명령입니다.".to_string()),
    };
    check_cooldown(state, cd_key, cd_label)?;
    let prev_regime = RegimeType::from_index(state.democratic_index);
    match kind {
        1 => {
            if state.secret_police_level >= 3 { return Err("비밀경찰 통제망이 이미 최고 단계(Lv.3)입니다.".to_string()); }
            let cost = 15.0 + (state.secret_police_level as f64) * 10.0;
            if state.cash < cost { return Err(format!("비밀경찰 예산 ₩{:.0}조가 필요합니다.", cost)); }
            state.cash -= cost;
            state.secret_police_level += 1;
            state.democratic_index = (state.democratic_index - 14).max(0);
            state.polarization = (state.polarization + 12).min(100);
            state.policy_trust = (state.policy_trust - 8).max(0);
            state.influence_points += 14;
            state.soft_power = (state.soft_power - 8).max(0);
            shift_group_approval(state, -4, -3, -4, 6, 1);
            let next_regime = RegimeType::from_index(state.democratic_index);
            push_log(state, format!("비밀경찰국 Lv.{} 가동 — 민주주의 {} ({})", state.secret_police_level, state.democratic_index, next_regime.label()));
            if prev_regime != next_regime {
                push_log(state, format!("⚠️ 체제 드리프트: [{}] → [{}]", prev_regime.label(), next_regime.label()));
            }
        }
        2 => {
            if state.secret_police_level == 0 { return Err("먼저 비밀경찰국(Lv.1+)을 창설해야 합니다.".to_string()); }
            if state.shadow_capital < 12.0 { return Err("공작 자금(비자금) ₩12조가 필요합니다.".to_string()); }
            state.shadow_capital -= 12.0;
            state.democratic_index = (state.democratic_index - 10).max(0);
            state.divided_gov = false;
            state.polarization = (state.polarization + 10).min(100);
            shift_group_approval(state, -3, -2, -3, 3, 0);
            for rv in &mut state.rivals { rv.relation = (rv.relation - 5).max(0); }
            push_log(state, "비밀경찰 야당·언론 공작 실행 — 여대야소 전환".to_string());
        }
        3 => {
            if state.cash < 14.0 { return Err("제도 개혁 예산 ₩14조가 필요합니다.".to_string()); }
            state.cash -= 14.0;
            state.democratic_index = (state.democratic_index + 12).min(100);
            state.polarization = (state.polarization - 10).max(0);
            state.policy_trust = (state.policy_trust + 8).min(100);
            state.soft_power = (state.soft_power + 10).min(100);
            if state.secret_police_level > 0 { state.secret_police_level -= 1; }
            shift_group_approval(state, 4, 3, 4, -2, 2);
            let next_regime = RegimeType::from_index(state.democratic_index);
            push_log(state, format!("민주적 제도 개혁 단행 — 민주주의 {} ({})", state.democratic_index, next_regime.label()));
        }
        _ => return Err("알 수 없는 국내정치 명령입니다.".to_string()),
    }
    set_cooldown(state, cd_key, 1);
    Ok(())
}

pub fn set_diplomatic_doctrine(state: &mut GameState, doc: DiplomaticDoctrine) {
    state.diplomatic_doctrine = doc;
    push_log(state, format!("외교 독트린 전환: {}", doc.label()));
}

pub fn develop_region(state: &mut GameState, idx: usize) -> Result<(), String> {
    if idx >= state.region_levels.len() { return Err("잘못된 지역 번호입니다.".to_string()); }
    let cd_key = format!("region:{}", idx);
    check_cooldown(state, &cd_key, "지역 거점 개발")?;
    let cost = 18.0 * (state.region_levels[idx].1 as f64);
    if state.cash < cost { return Err(format!("국고 부족 (필요: ₩{:.0}조)", cost)); }
    state.cash -= cost;
    set_cooldown(state, &cd_key, 1);
    state.region_levels[idx].1 += 1;
    state.gdp += 35.0;
    state.unemployment_rate = (state.unemployment_rate - 0.25).max(1.2);
    state.xp += 15;
    shift_group_approval(state, 3, 2, 2, 1, 1);
    let rname = state.region_levels[idx].0.clone();
    let lvl = state.region_levels[idx].1;
    push_log(state, format!("{} 거점 개발 Lv.{} 완료 (GDP +₩35조, 실업률↓)", rname, lvl));
    Ok(())
}

pub fn trade_stock(state: &mut GameState, idx: usize, qty: i64, is_buy: bool) -> Result<(), String> {
    if idx >= state.stocks.len() || qty <= 0 { return Err("잘못된 종목 또는 수량입니다.".to_string()); }
    let price = state.stocks[idx].price;
    let total = price * (qty as f64) * 0.01;
    if is_buy {
        if state.shadow_capital < total { return Err(format!("비자금/투자자본 부족 (필요: ₩{:.2}조)", total)); }
        state.shadow_capital -= total;
        state.stocks[idx].shares_owned += qty;
        let name = state.stocks[idx].name.clone();
        push_log(state, format!("HTS 매수: {} {}주 (₩{:.2}조)", name, qty, total));
    } else {
        if state.stocks[idx].shares_owned < qty { return Err("보유 주식 수량이 부족합니다.".to_string()); }
        state.stocks[idx].shares_owned -= qty;
        state.shadow_capital += total;
        let name = state.stocks[idx].name.clone();
        push_log(state, format!("HTS 매도: {} {}주 (+₩{:.2}조)", name, qty, total));
    }
    Ok(())
}

pub fn shadow_and_arms_action(state: &mut GameState, kind: u8) -> Result<(), String> {
    let (cd_key, cd_label) = match kind {
        1 => ("shadow_backer", "쩐주 모집"),
        2 => ("shadow_ma", "기업 M&A"),
        3 => ("arms_export", "방산 수출"),
        _ => return Err("알 수 없는 명령입니다.".to_string()),
    };
    check_cooldown(state, cd_key, cd_label)?;
    match kind {
        1 => {
            if state.influence_points < 8 { return Err("쩐주 모집에는 영향력 8 IP가 필요합니다.".to_string()); }
            state.influence_points -= 8;
            state.backers_count += 1;
            state.shadow_capital += 22.0;
            shift_group_approval(state, -3, -2, 4, 0, -1);
            push_log(state, format!("비선 쩐주 모집 성공 (#{}) — 비자금 +₩22조", state.backers_count));
        }
        2 => {
            if state.shadow_capital < 35.0 { return Err("기업 M&A 인수에는 비자금 ₩35조가 필요합니다.".to_string()); }
            state.shadow_capital -= 35.0;
            state.ma_count += 1;
            state.gdp += state.gdp * 0.014;
            state.xp += 25;
            shift_group_approval(state, -2, -2, 5, 0, 0);
            push_log(state, format!("전략 기업 M&A 완료 (#{}) — GDP +1.4%", state.ma_count));
        }
        3 => {
            if state.cash < 15.0 { return Err("방산 라인 증설에 국고 ₩15조가 필요합니다.".to_string()); }
            state.cash -= 15.0;
            let doc_bonus = if state.diplomatic_doctrine == DiplomaticDoctrine::Realpolitik { 1.2 } else { 1.0 };
            let profit = (26.0 + (state.ma_count as f64) * 3.0) * doc_bonus;
            state.arms_profit_total += profit;
            state.shadow_capital += profit * 0.5;
            state.cash += profit * 0.7;
            state.xp += 18;
            push_log(state, format!("방산 무기 수출 특수 (+₩{:.1}조, 누적 ₩{:.1}조)", profit, state.arms_profit_total));
        }
        _ => return Err("알 수 없는 명령입니다.".to_string()),
    }
    set_cooldown(state, cd_key, 1);
    Ok(())
}

pub fn diplomacy_action(state: &mut GameState, rival_idx: usize, kind: u8) -> Result<(), String> {
    if rival_idx >= state.rivals.len() { return Err("잘못된 대상 국가입니다.".to_string()); }
    let rname = state.rivals[rival_idx].name.clone();
    let rid = state.rivals[rival_idx].id.clone();
    // FTA는 국가당 1회, 통화 스와프는 국가당 연 1회(4턴), 제재는 국가당 턴당 1회
    let (cd_key, cd_label, cd_turns) = match kind {
        1 => (format!("fta:{}", rid), "FTA 체결", PERMANENT),
        2 => (format!("swap:{}", rid), "통화 스와프", 4),
        3 => (format!("sanction:{}", rid), "경제 제재", 1),
        _ => return Err("알 수 없는 외교 명령입니다.".to_string()),
    };
    check_cooldown(state, &cd_key, cd_label)?;
    match kind {
        1 => {
            if state.cash < 10.0 { return Err("국고 ₩10조가 필요합니다.".to_string()); }
            state.cash -= 10.0;
            let lib_bonus = if state.diplomatic_doctrine == DiplomaticDoctrine::LiberalInstitutionalism { 1.35 } else { 1.0 };
            let sp_bonus = 1.0 + (state.soft_power as f64) * 0.003;
            state.gdp += state.gdp * 0.008 * lib_bonus * sp_bonus;
            state.rivals[rival_idx].relation = (state.rivals[rival_idx].relation + 15).min(100);
            state.xp += 12;
            shift_group_approval(state, -1, 1, 4, 0, 1);
            push_log(state, format!("{}와 자유무역협정(FTA) 체결 (우호도 +15)", rname));
        }
        2 => {
            if state.rivals[rival_idx].relation < 50 { return Err("통화 스와프는 우호도 50 이상이 필요합니다.".to_string()); }
            state.cash += 25.0;
            state.debt += 10.0;
            state.fx_rate = (state.fx_rate - 25.0).max(850.0);
            push_log(state, format!("{}와 통화 스와프 체결 (국고 +₩25조, 환율 안정)", rname));
        }
        3 => {
            if state.influence_points < 15 { return Err("경제 제재에는 영향력 15 IP가 필요합니다.".to_string()); }
            state.influence_points -= 15;
            let real_mult = if state.diplomatic_doctrine == DiplomaticDoctrine::Realpolitik { 0.94 } else { 0.96 };
            state.rivals[rival_idx].gdp *= real_mult;
            state.rivals[rival_idx].relation = (state.rivals[rival_idx].relation - 20).max(0);
            shift_group_approval(state, 1, 0, -2, 3, 2);
            push_log(state, format!("{} 대상 전략 관세·제재 압박", rname));
        }
        _ => return Err("알 수 없는 외교 명령입니다.".to_string()),
    }
    set_cooldown(state, &cd_key, cd_turns);
    Ok(())
}

pub fn nis_operation(state: &mut GameState, kind: u8) -> Result<(), String> {
    let (cd_key, cd_label) = match kind {
        1 => ("nis_tech", "기술 첩보"),
        2 => ("nis_cyber", "사이버 방첩"),
        _ => return Err("알 수 없는 첩보 작전입니다.".to_string()),
    };
    check_cooldown(state, cd_key, cd_label)?;
    match kind {
        1 => {
            if state.cash < 12.0 { return Err("기술 첩보 작전에 ₩12조가 필요합니다.".to_string()); }
            state.cash -= 12.0;
            if next_rand(&mut state.rng_seed) > 0.28 {
                state.gdp += state.gdp * 0.015;
                state.xp += 20;
                push_log(state, "정보기관 산업기술 확보 작전 성공! (GDP +1.5%)".to_string());
            } else {
                shift_group_approval(state, -3, -2, -4, -2, -3);
                state.soft_power = (state.soft_power - 4).max(0);
                push_log(state, "첩보 노출! 외교 마찰로 전 계층 지지율 하락".to_string());
            }
        }
        2 => {
            if state.cash < 8.0 { return Err("여론·심리전 예산 ₩8조가 필요합니다.".to_string()); }
            state.cash -= 8.0;
            state.influence_points += 12;
            shift_group_approval(state, 2, 2, 1, 3, 2);
            push_log(state, "사이버 방첩·여론 안정 작전 완료 (+12 IP)".to_string());
        }
        _ => return Err("알 수 없는 첩보 작전입니다.".to_string()),
    }
    set_cooldown(state, cd_key, 1);
    Ok(())
}

pub fn advance_turn(state: &mut GameState) {
    if state.game_over { return; }

    state.turn += 1;
    state.quarter += 1;
    if state.quarter > 4 { state.quarter = 1; state.year += 1; }
    state.rate_changes_this_turn = 0;
    let now = state.turn;
    state.action_cooldowns.retain(|(_, ready)| *ready > now);

    // Aging & Pension Reform check
    let aging_step = if state.enacted_laws.contains(&"pension_reform".to_string()) { 0.06 } else { 0.12 };
    // 소수 둘째 자리까지 유지 (첫째 자리 반올림 시 0.06과 0.12가 모두 0.1이 되어 연금개혁 효과가 사라짐)
    state.aging_ratio = ((state.aging_ratio + aging_step) * 100.0).round() / 100.0;
    let retiree_share = (state.aging_ratio * 0.95).clamp(10.0, 32.0);
    state.social_groups.set_retiree_share(retiree_share);
    let aging_welfare_drag = (state.aging_ratio - 15.0).max(0.0) * 0.0012;

    if state.secret_police_level > 0 {
        let sp_cost = (state.secret_police_level as f64) * 3.5;
        state.cash = (state.cash - sp_cost).max(0.0);
        state.democratic_index = (state.democratic_index - state.secret_police_level).max(0);
    }

    let war_spend = match state.war_level {
        1 => (state.gdp * 0.008).max(8.0),
        2 => (state.gdp * 0.020).max(20.0),
        _ => 0.0,
    };
    if state.war_level > 0 {
        state.inflation = (state.inflation + (state.war_level as f64) * 0.35).min(24.0);
    }

    let re_delta = match state.real_estate_policy {
        RealEstatePolicy::SupplyBoom => 1.8 - (state.base_rate - 3.0) * 0.4,
        RealEstatePolicy::TaxTightening => -1.4 - (state.base_rate - 3.0) * 0.3,
        RealEstatePolicy::BalancedRent => 0.3,
    };
    state.real_estate_index = (state.real_estate_index + re_delta).clamp(60.0, 220.0);

    // R&D Spend & TFP recalculation
    state.tfp_growth = compute_tfp(state.rnd_budget_pct, &state.rnd_alloc, state.democratic_index, state.policy_trust);
    let rnd_quarterly_cost = (state.gdp * 0.25) * (state.rnd_budget_pct / 100.0);

    let eff = laffer_efficiency(state.tax_rate);
    let labor_tax_drag = (state.unemployment_rate - 4.0).max(0.0) * 0.004;
    let quarterly_tax = (state.gdp * 0.25) * ((state.tax_rate / 100.0) * eff - labor_tax_drag).max(0.05);
    let quarterly_spend = (state.gdp * 0.25) * (state.fiscal_stance.spending_ratio() + aging_welfare_drag) + war_spend + rnd_quarterly_cost;
    state.primary_balance = ((quarterly_tax - quarterly_spend) * 10.0).round() / 10.0;

    let debt_ratio = (state.debt / state.gdp.max(1.0)) * 100.0;
    state.bond_yield = compute_bond_yield(state.base_rate, debt_ratio, state.inflation, state.fiscal_stance, state.democratic_index, state.war_level, state.fiscal_rule);
    let interest_cost = ((state.debt * (state.bond_yield / 100.0) * 0.25) * 10.0).round() / 10.0;
    state.overall_balance = ((state.primary_balance - interest_cost) * 10.0).round() / 10.0;

    // Fiscal Rule compliance check
    let deficit_pct = (state.overall_balance / (state.gdp * 0.25).max(1.0)) * 100.0;
    if state.fiscal_rule == FiscalRule::DeficitCap3Pct && deficit_pct < -3.0 {
        state.policy_trust = (state.policy_trust - 4).max(0);
        push_log(state, format!("⚠️ 재정준칙(-3% 상한) 위반! (수지 {:.1}%) — 국채신뢰도 하락", deficit_pct));
    }

    let fiscal_stimulus = match state.fiscal_stance {
        FiscalStance::Austerity => -0.002,
        FiscalStance::BalancedRule => 0.001,
        FiscalStance::Expansionary => if state.inflation < 3.5 { 0.0045 } else { 0.001 },
    };
    let war_keynes_boost = if state.war_level == 2 && state.turn < 16 { 0.003 } else if state.war_level == 2 { -0.004 } else { 0.0 };
    let regime_growth_mod = if state.democratic_index >= 70 { 0.0015 } else if state.democratic_index < 30 { -0.0025 } else { 0.0 };
    let aging_growth_drag = (state.aging_ratio - 18.0).max(0.0) * 0.0003;
    let tax_drag = ((state.tax_rate - 24.0).max(0.0)) * 0.0004;
    let rate_drag = (state.base_rate - 3.0) * 0.0022;
    let inf_drag = (state.inflation - 2.5).max(0.0) * 0.0015;
    let regional_bonus: f64 = state.region_levels.iter().map(|(_, lv)| (*lv as f64 - 1.0) * 0.0015).sum();
    let growth_rate = (0.0055 + state.tfp_growth + fiscal_stimulus + war_keynes_boost + regime_growth_mod + regional_bonus - aging_growth_drag - tax_drag - rate_drag - inf_drag).clamp(-0.04, 0.052);

    let unemp_delta = (0.008 - growth_rate) * 28.0 + (state.base_rate - 3.5).max(0.0) * 0.05;
    // 소수 둘째 자리까지 유지 (첫째 자리 반올림 시 분기당 0.05%p 미만의 변화가 전부 버려짐)
    state.unemployment_rate = (((state.unemployment_rate + unemp_delta).clamp(1.5, 22.0)) * 100.0).round() / 100.0;
    if state.unemployment_rate > 6.5 {
        shift_group_approval(state, -3, -2, 0, 0, -1);
    } else if state.unemployment_rate < 2.8 {
        state.inflation = (state.inflation + 0.25).min(24.0);
    }

    if state.social_groups.workers_app < 25 {
        state.gdp = (state.gdp * 0.988).round();
        state.unemployment_rate = (state.unemployment_rate + 0.4).min(22.0);
        push_log(state, "⚠️ [계층 역풍] 노동자 지지율 붕괴 → 총파업 발생 (GDP -1.2%, 실업률↑)".to_string());
    }
    if state.social_groups.smb_app < 25 {
        state.cash = (state.cash - 12.0).max(0.0);
        push_log(state, "⚠️ [계층 역풍] 자영업·소상공인 연쇄 폐업 → 내수·세수 급감 (-₩12조)".to_string());
    }
    if state.social_groups.capital_app < 25 {
        state.fx_rate += 35.0;
        state.gdp = (state.gdp * 0.992).round();
        push_log(state, "⚠️ [계층 역풍] 기업가·금융층 이탈 → 자본 유출 및 환율 급등 (+35)".to_string());
    }
    if state.social_groups.public_app < 25 {
        state.influence_points = (state.influence_points - 5).max(0);
        push_log(state, "⚠️ [계층 역풍] 공공·행정 이반 → 정책 집행력 및 영향력(-5 IP) 저하".to_string());
    }

    state.gdp = (state.gdp * (1.0 + growth_rate)).round();
    state.cash += state.overall_balance;
    if state.cash < 0.0 {
        state.debt += (-state.cash).round();
        state.cash = 0.0;
    } else if state.fiscal_stance == FiscalStance::Austerity && state.overall_balance > 0.0 {
        let repay = (state.overall_balance * 0.5).min(state.debt);
        state.debt -= repay;
        state.cash -= repay;
    }

    let new_debt_ratio = (state.debt / state.gdp.max(1.0)) * 100.0;
    state.credit_rating = compute_credit_rating(new_debt_ratio, state.primary_balance, state.gdp, state.democratic_index, state.war_level, state.fiscal_rule).to_string();
    state.approval = state.social_groups.weighted_approval();

    let ip_gain = match state.party_system {
        PartySystem::StrongExecutive => 6,
        PartySystem::TwoParty => 4,
        PartySystem::MultiParty => 5,
    };
    state.influence_points += ip_gain;
    state.shadow_capital += 2.5 + (state.backers_count as f64) * 1.2 + (state.ma_count as f64) * 1.5;
    state.xp += 10;

    if state.turn % 8 == 0 {
        let r = next_rand(&mut state.rng_seed);
        let sp_rig = (state.secret_police_level as f64) * 0.12;
        let win_prob = ((state.approval as f64) / 100.0 + sp_rig).min(0.95);
        let was_divided = state.divided_gov;
        state.divided_gov = r > win_prob;
        let status_str = if state.divided_gov { "여소야대" } else { "여대야소" };
        if was_divided != state.divided_gov {
            push_log(state, format!("총선 결과: 의회 구도가 [{}]로 전환되었습니다!", status_str));
        } else {
            push_log(state, format!("총선 결과: [{}] 국면이 유지되었습니다.", status_str));
        }
    }

    for st in &mut state.stocks {
        st.prev_price = st.price;
        let shock = (next_rand(&mut state.rng_seed) - 0.48) * 0.14;
        st.price = (st.price * (1.0 + shock + growth_rate * 0.5)).max(5.0);
        st.price = (st.price * 10.0).round() / 10.0;
    }

    let ai_mult = state.difficulty.ai_growth_mult();
    for rv in &mut state.rivals {
        let g = (0.005 + next_rand(&mut state.rng_seed) * 0.009) * ai_mult;
        rv.gdp = (rv.gdp * (1.0 + g)).round();
    }

    let mut event_fired = false;
    for ev in get_era_events(&state.country_id) {
        if ev.year == state.year && !state.triggered_events.contains(&ev.title) {
            state.triggered_events.push(ev.title.clone());
            state.gdp = (state.gdp * (1.0 + ev.gdp_delta_pct / 100.0)).round();
            state.cash = (state.cash + ev.cash_delta).max(0.0);
            let d = ev.approval_delta;
            shift_group_approval(state, d, d, d, d, d);
            push_log(state, format!("역사 이벤트 [{}]: {}", ev.title, ev.desc));
            event_fired = true;
            break;
        }
    }
    if !event_fired && state.turn % 3 == 0 {
        // 아직 발생하지 않은 시나리오 중 하나를 무작위로 선택 (기존: 항상 목록 순서대로 발생)
        let remaining: Vec<usize> = SCENARIO_POOL
            .iter()
            .enumerate()
            .filter(|(_, sc)| !state.triggered_events.iter().any(|t| t == sc.id))
            .map(|(i, _)| i)
            .collect();
        if !remaining.is_empty() {
            let pick = ((next_rand(&mut state.rng_seed) * remaining.len() as f64) as usize).min(remaining.len() - 1);
            let sc = &SCENARIO_POOL[remaining[pick]];
            state.triggered_events.push(sc.id.to_string());
            state.gdp = (state.gdp * (1.0 + sc.gdp_pct / 100.0)).round();
            state.cash = (state.cash + sc.cash_delta).max(0.0);
            state.inflation = (state.inflation + sc.inf_delta).clamp(0.2, 22.0);
            let d = sc.approval_delta;
            shift_group_approval(state, d, d, d, d, d);
            push_log(state, format!("시나리오 [{}]: {}", sc.title, sc.desc));
        }
    }
    state.approval = state.social_groups.weighted_approval();

    // turn은 1부터 시작하므로 max_turns번째 분기까지 모두 진행한 뒤 임기가 끝난다.
    let term_finished = state.turn > state.max_turns;
    if term_finished { state.turn = state.max_turns; }

    if state.polarization >= 85 && state.approval < 35 {
        state.game_over = true;
        state.ending_reason = "극심한 양극화와 비밀경찰 통제에 맞선 대규모 시민 항쟁으로 체제가 붕괴했습니다.".to_string();
    } else if state.approval <= 10 && state.secret_police_level < 3 {
        state.game_over = true;
        state.ending_reason = "가중 지지율 붕괴로 탄핵·정권 교체가 발생했습니다.".to_string();
    } else if state.credit_rating == "B" && new_debt_ratio > 260.0 && state.overall_balance < -50.0 {
        state.game_over = true;
        state.ending_reason = "국가신용등급 추락과 채무불이행(디폴트) 위기로 정권이 붕괴했습니다.".to_string();
    } else if term_finished {
        state.game_over = true;
        let rank = get_player_rank(state);
        let regime = RegimeType::from_index(state.democratic_index).label();
        state.ending_reason = format!(
            "{}턴 완주! 최종 순위 {}위 (GDP ₩{:.0}조, 실업률 {:.1}%, 입법 {}건, 체제: {}, 신용 {})",
            state.max_turns, rank, state.gdp, state.unemployment_rate, state.enacted_laws.len(), regime, state.credit_rating
        );
    }
}

pub fn get_player_rank(state: &GameState) -> usize {
    let higher = state.rivals.iter().filter(|r| r.gdp > state.gdp).count();
    higher + 1
}

pub fn is_valid_slot(slot: &str) -> bool {
    matches!(slot.trim(), "auto" | "1" | "2" | "3")
}

fn escape_field(s: &str) -> String {
    s.replace('\\', "\\\\").replace('\n', "\\n").replace('|', "\\p")
}

fn unescape_field(s: &str) -> String {
    // 한 글자씩 순서대로 해석한다. (replace를 연달아 쓰면 `\p`·`\n` 같은 원문이 잘못 복원됨)
    let mut out = String::with_capacity(s.len());
    let mut chars = s.chars();
    while let Some(c) = chars.next() {
        if c != '\\' {
            out.push(c);
            continue;
        }
        match chars.next() {
            Some('p') => out.push('|'),
            Some('n') => out.push('\n'),
            Some('\\') => out.push('\\'),
            Some(other) => {
                out.push('\\');
                out.push(other);
            }
            None => out.push('\\'),
        }
    }
    out
}

pub fn save_to_slot(state: &GameState, slot: &str) -> Result<(), String> {
    let clean = slot.trim();
    if !is_valid_slot(clean) {
        return Err("유효하지 않은 슬롯입니다. (1, 2, 3, auto 중 선택)".to_string());
    }
    let filename = format!("save_{}.dat", clean);
    fs::write(filename, serialize_state(state)).map_err(|e| format!("파일 쓰기 오류: {}", e))
}

pub fn serialize_state(state: &GameState) -> String {
    let mut out = String::new();
    out.push_str(&format!("country_id={}\n", state.country_id));
    out.push_str(&format!("country_name={}\n", state.country_name));
    out.push_str(&format!("country_flag={}\n", state.country_flag));
    out.push_str(&format!("difficulty={}\n", state.difficulty.as_str()));
    out.push_str(&format!("turn={}\n", state.turn));
    out.push_str(&format!("max_turns={}\n", state.max_turns));
    out.push_str(&format!("year={}\n", state.year));
    out.push_str(&format!("quarter={}\n", state.quarter));
    out.push_str(&format!("gdp={}\n", state.gdp));
    out.push_str(&format!("cash={}\n", state.cash));
    out.push_str(&format!("debt={}\n", state.debt));
    out.push_str(&format!("base_rate={}\n", state.base_rate));
    out.push_str(&format!("inflation={}\n", state.inflation));
    out.push_str(&format!("fx_rate={}\n", state.fx_rate));
    out.push_str(&format!("real_estate_index={}\n", state.real_estate_index));
    out.push_str(&format!("population_m={}\n", state.population_m));
    out.push_str(&format!("aging_ratio={}\n", state.aging_ratio));
    out.push_str(&format!("unemployment_rate={}\n", state.unemployment_rate));
    let sg = &state.social_groups;
    out.push_str(&format!(
        "social_groups={}|{}|{}|{}|{}|{}|{}|{}|{}|{}\n",
        sg.workers_share, sg.workers_app, sg.smb_share, sg.smb_app,
        sg.capital_share, sg.capital_app, sg.public_share, sg.public_app,
        sg.retiree_share, sg.retiree_app
    ));
    out.push_str(&format!("approval={}\n", state.approval));
    out.push_str(&format!("influence_points={}\n", state.influence_points));
    out.push_str(&format!("shadow_capital={}\n", state.shadow_capital));
    out.push_str(&format!("xp={}\n", state.xp));
    out.push_str(&format!("party_system={}\n", state.party_system.as_code()));
    out.push_str(&format!("divided_gov={}\n", state.divided_gov));
    out.push_str(&format!("real_estate_policy={}\n", state.real_estate_policy.as_code()));
    out.push_str(&format!("fiscal_stance={}\n", state.fiscal_stance.as_code()));
    out.push_str(&format!("fiscal_rule={}\n", state.fiscal_rule.as_code()));
    out.push_str(&format!("tax_rate={}\n", state.tax_rate));
    out.push_str(&format!("bond_yield={}\n", state.bond_yield));
    out.push_str(&format!("primary_balance={}\n", state.primary_balance));
    out.push_str(&format!("overall_balance={}\n", state.overall_balance));
    out.push_str(&format!("credit_rating={}\n", state.credit_rating));
    out.push_str(&format!("rate_changes_this_turn={}\n", state.rate_changes_this_turn));
    out.push_str(&format!("rnd_budget_pct={}\n", state.rnd_budget_pct));
    out.push_str(&format!(
        "rnd_alloc={}|{}|{}|{}\n",
        state.rnd_alloc.ai_ax, state.rnd_alloc.bio_welfare, state.rnd_alloc.green_energy, state.rnd_alloc.defense_space
    ));
    out.push_str(&format!("tfp_growth={}\n", state.tfp_growth));
    out.push_str(&format!("policy_trust={}\n", state.policy_trust));
    out.push_str(&format!("deliberative_ready={}\n", state.deliberative_ready));
    out.push_str(&format!("war_level={}\n", state.war_level));
    out.push_str(&format!("nwf_reserve={}\n", state.nwf_reserve));
    out.push_str(&format!("democratic_index={}\n", state.democratic_index));
    out.push_str(&format!("polarization={}\n", state.polarization));
    out.push_str(&format!("secret_police_level={}\n", state.secret_police_level));
    out.push_str(&format!("soft_power={}\n", state.soft_power));
    out.push_str(&format!("diplomatic_doctrine={}\n", state.diplomatic_doctrine.as_code()));
    out.push_str(&format!("backers_count={}\n", state.backers_count));
    out.push_str(&format!("ma_count={}\n", state.ma_count));
    out.push_str(&format!("arms_profit_total={}\n", state.arms_profit_total));
    out.push_str(&format!("game_over={}\n", state.game_over));
    out.push_str(&format!("ending_reason={}\n", escape_field(&state.ending_reason)));
    out.push_str(&format!("rng_seed={}\n", state.rng_seed));

    for lw in &state.enacted_laws { out.push_str(&format!("law={}\n", escape_field(lw))); }
    for (rname, rlv) in &state.region_levels { out.push_str(&format!("region={}|{}\n", escape_field(rname), rlv)); }
    for st in &state.stocks {
        out.push_str(&format!("stock={}|{}|{}|{}|{}|{}\n", st.ticker, escape_field(&st.name), escape_field(&st.sector), st.price, st.prev_price, st.shares_owned));
    }
    for rv in &state.rivals {
        out.push_str(&format!("rival={}|{}|{}|{}|{}\n", rv.id, escape_field(&rv.name), rv.flag, rv.gdp, rv.relation));
    }
    for ev in &state.triggered_events { out.push_str(&format!("event={}\n", escape_field(ev))); }
    for lg in &state.logs { out.push_str(&format!("log={}\n", escape_field(lg))); }
    for (key, ready) in &state.action_cooldowns { out.push_str(&format!("cooldown={}|{}\n", escape_field(key), ready)); }
    out
}

pub fn load_from_slot(slot: &str) -> Result<GameState, String> {
    let clean = slot.trim();
    if !is_valid_slot(clean) {
        return Err("유효하지 않은 슬롯입니다. (1, 2, 3, auto 중 선택)".to_string());
    }
    let filename = format!("save_{}.dat", clean);
    let file = fs::File::open(&filename).map_err(|_| format!("슬롯 {}의 파일을 열 수 없습니다.", clean))?;
    let mut content = String::new();
    file.take(MAX_SAVE_BYTES as u64 + 1)
        .read_to_string(&mut content)
        .map_err(|_| "세이브 파일을 읽을 수 없습니다.".to_string())?;
    let mut state = deserialize_state(&content)?;
    push_log(&mut state, format!("슬롯 '{}'에서 게임을 불러왔습니다.", clean));
    Ok(state)
}

pub fn deserialize_state(content: &str) -> Result<GameState, String> {
    if content.len() > MAX_SAVE_BYTES {
        return Err("세이브 파일은 2 MB 이하여야 합니다.".to_string());
    }
    let parse_number = |v: &str| -> Result<f64, String> {
        v.parse::<f64>().ok().filter(|n| n.is_finite())
            .ok_or_else(|| "세이브 파일에 올바르지 않은 수치가 있습니다.".to_string())
    };
    let mut has_country = false;
    let mut state = new_game("kr", 2026, Difficulty::Normal);
    state.region_levels.clear();
    state.stocks.clear();
    state.rivals.clear();
    state.triggered_events.clear();
    state.logs.clear();
    state.enacted_laws.clear();
    state.action_cooldowns.clear();

    for line in content.lines() {
        if let Some((k, v)) = line.split_once('=') {
            match k {
                "country_id" => {
                    if has_country || !PLAYABLE_COUNTRIES.iter().any(|country| country.id == v) {
                        return Err("세이브 파일의 국가 ID가 없거나 중복되었거나 알 수 없습니다.".to_string());
                    }
                    state.country_id = v.to_string();
                    has_country = true;
                }
                "country_name" => state.country_name = v.to_string(),
                "country_flag" => state.country_flag = v.to_string(),
                "difficulty" => state.difficulty = Difficulty::from_str(v),
                "turn" => state.turn = v.parse().unwrap_or(1),
                "max_turns" => state.max_turns = v.parse().unwrap_or(40),
                "year" => state.year = v.parse().unwrap_or(2026),
                "quarter" => state.quarter = v.parse().unwrap_or(1),
                "gdp" => state.gdp = parse_number(v)?,
                "cash" => state.cash = parse_number(v)?,
                "debt" => state.debt = parse_number(v)?,
                "base_rate" => state.base_rate = parse_number(v)?,
                "inflation" => state.inflation = parse_number(v)?,
                "fx_rate" => state.fx_rate = parse_number(v)?,
                "real_estate_index" => state.real_estate_index = parse_number(v)?,
                "population_m" => state.population_m = parse_number(v)?,
                "aging_ratio" => state.aging_ratio = parse_number(v)?,
                "unemployment_rate" => state.unemployment_rate = parse_number(v)?,
                "social_groups" => {
                    let p: Vec<&str> = v.split('|').collect();
                    if p.len() == 10 {
                        state.social_groups.workers_share = parse_number(p[0])?;
                        state.social_groups.workers_app = p[1].parse().unwrap_or(55);
                        state.social_groups.smb_share = parse_number(p[2])?;
                        state.social_groups.smb_app = p[3].parse().unwrap_or(55);
                        state.social_groups.capital_share = parse_number(p[4])?;
                        state.social_groups.capital_app = p[5].parse().unwrap_or(55);
                        state.social_groups.public_share = parse_number(p[6])?;
                        state.social_groups.public_app = p[7].parse().unwrap_or(55);
                        state.social_groups.retiree_share = parse_number(p[8])?;
                        state.social_groups.retiree_app = p[9].parse().unwrap_or(55);
                    }
                }
                "approval" => state.approval = v.parse().unwrap_or(50),
                "influence_points" => state.influence_points = v.parse().unwrap_or(20),
                "shadow_capital" => state.shadow_capital = parse_number(v)?,
                "xp" => state.xp = v.parse().unwrap_or(0),
                "party_system" => state.party_system = PartySystem::from_code(v),
                "divided_gov" => state.divided_gov = v == "true",
                "real_estate_policy" => state.real_estate_policy = RealEstatePolicy::from_code(v),
                "fiscal_stance" => state.fiscal_stance = FiscalStance::from_code(v),
                "fiscal_rule" => state.fiscal_rule = FiscalRule::from_code(v),
                "tax_rate" => state.tax_rate = parse_number(v)?,
                "bond_yield" => state.bond_yield = parse_number(v)?,
                "primary_balance" => state.primary_balance = parse_number(v)?,
                "overall_balance" => state.overall_balance = parse_number(v)?,
                "credit_rating" => state.credit_rating = v.to_string(),
                "rate_changes_this_turn" => state.rate_changes_this_turn = v.parse().unwrap_or(0),
                "rnd_budget_pct" => state.rnd_budget_pct = parse_number(v)?,
                "rnd_alloc" => {
                    let p: Vec<&str> = v.split('|').collect();
                    if p.len() == 4 {
                        state.rnd_alloc.ai_ax = p[0].parse().unwrap_or(40);
                        state.rnd_alloc.bio_welfare = p[1].parse().unwrap_or(25);
                        state.rnd_alloc.green_energy = p[2].parse().unwrap_or(20);
                        state.rnd_alloc.defense_space = p[3].parse().unwrap_or(15);
                    }
                }
                "tfp_growth" => state.tfp_growth = parse_number(v)?,
                "policy_trust" => state.policy_trust = v.parse().unwrap_or(60),
                "deliberative_ready" => state.deliberative_ready = v == "true",
                "war_level" => state.war_level = v.parse().unwrap_or(0),
                "nwf_reserve" => state.nwf_reserve = parse_number(v)?,
                "democratic_index" => state.democratic_index = v.parse().unwrap_or(80),
                "polarization" => state.polarization = v.parse().unwrap_or(30),
                "secret_police_level" => state.secret_police_level = v.parse().unwrap_or(0),
                "soft_power" => state.soft_power = v.parse().unwrap_or(60),
                "diplomatic_doctrine" => state.diplomatic_doctrine = DiplomaticDoctrine::from_code(v),
                "backers_count" => state.backers_count = v.parse().unwrap_or(0),
                "ma_count" => state.ma_count = v.parse().unwrap_or(0),
                "arms_profit_total" => state.arms_profit_total = parse_number(v)?,
                "game_over" => state.game_over = v == "true",
                "ending_reason" => state.ending_reason = unescape_field(v),
                "rng_seed" => state.rng_seed = v.parse().unwrap_or(12345),
                "law" => state.enacted_laws.push(unescape_field(v)),
                "region" => {
                    let p: Vec<&str> = v.split('|').collect();
                    if p.len() == 2 { state.region_levels.push((unescape_field(p[0]), p[1].parse().unwrap_or(1))); }
                }
                "stock" => {
                    let p: Vec<&str> = v.split('|').collect();
                    if p.len() == 6 {
                        state.stocks.push(Stock {
                            ticker: p[0].to_string(),
                            name: unescape_field(p[1]),
                            sector: unescape_field(p[2]),
                            price: parse_number(p[3])?,
                            prev_price: parse_number(p[4])?,
                            shares_owned: p[5].parse().unwrap_or(0),
                        });
                    }
                }
                "rival" => {
                    let p: Vec<&str> = v.split('|').collect();
                    if p.len() == 5 {
                        state.rivals.push(RivalNation {
                            id: p[0].to_string(),
                            name: unescape_field(p[1]),
                            flag: p[2].to_string(),
                            gdp: parse_number(p[3])?,
                            relation: p[4].parse().unwrap_or(50),
                        });
                    }
                }
                "event" => state.triggered_events.push(unescape_field(v)),
                "log" => state.logs.push(unescape_field(v)),
                "cooldown" => {
                    let p: Vec<&str> = v.split('|').collect();
                    if p.len() == 2 {
                        if let Ok(ready) = p[1].parse::<i32>() {
                            state.action_cooldowns.push((unescape_field(p[0]), ready));
                        }
                    }
                }
                _ => {}
            }
        }
    }
    // 손상되었거나 다른 형식의 파일은 기본값으로 조용히 채우지 않고 거부한다.
    if !has_country || state.stocks.is_empty() || state.rivals.is_empty() || state.region_levels.is_empty() {
        return Err("세이브 파일이 손상되었거나 형식이 올바르지 않습니다.".to_string());
    }
    state.max_turns = state.max_turns.max(1);
    state.turn = state.turn.max(1);
    state.quarter = state.quarter.clamp(1, 4);
    state.approval = state.social_groups.weighted_approval();
    Ok(state)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_rnd_allocation_boosts_tfp() {
        let mut s = new_game("kr", 2026, Difficulty::Normal);
        let base_tfp = s.tfp_growth;
        let alloc = RndAllocation { ai_ax: 70, bio_welfare: 10, green_energy: 10, defense_space: 10 };
        assert!(set_rnd_policy(&mut s, 5.0, alloc).is_ok());
        assert!(s.tfp_growth > base_tfp);
    }

    #[test]
    fn test_fiscal_rule_and_debt_brake_constraint() {
        let mut s = new_game("kr", 2026, Difficulty::Normal);
        let prev_yield = s.bond_yield;
        assert!(enact_fiscal_rule(&mut s, FiscalRule::DebtBrake60Pct).is_ok());
        assert!(s.bond_yield < prev_yield);
        assert!(set_fiscal_stance(&mut s, FiscalStance::Expansionary).is_err());
    }

    #[test]
    fn test_deliberative_council_and_structural_law() {
        let mut s = new_game("kr", 2026, Difficulty::Normal);
        assert!(run_deliberative_council(&mut s).is_ok());
        assert!(s.deliberative_ready);
        assert!(enact_structural_law(&mut s, 1).is_ok());
        assert!(s.enacted_laws.contains(&"pension_reform".to_string()));
        assert!(!s.deliberative_ready);
    }

    #[test]
    fn test_escape_roundtrip() {
        for raw in ["a|b", "back\\slash", "\\p", "\\n", "line1\nline2", "mix\\|p\n\\\\n", ""] {
            assert_eq!(unescape_field(&escape_field(raw)), raw);
        }
    }

    #[test]
    fn test_save_load_roundtrip() {
        let mut s = new_game("jp", 2013, Difficulty::Hard);
        assert!(set_fiscal_stance(&mut s, FiscalStance::Austerity).is_ok());
        assert!(enact_structural_law(&mut s, 3).is_ok());
        assert!(diplomacy_action(&mut s, 0, 1).is_ok());
        advance_turn(&mut s);
        advance_turn(&mut s);
        let loaded = deserialize_state(&serialize_state(&s)).expect("roundtrip");
        assert_eq!(loaded.country_id, s.country_id);
        assert_eq!(loaded.turn, s.turn);
        assert_eq!(loaded.year, s.year);
        assert_eq!(loaded.gdp, s.gdp);
        assert_eq!(loaded.cash, s.cash);
        assert_eq!(loaded.debt, s.debt);
        assert_eq!(loaded.unemployment_rate, s.unemployment_rate);
        assert_eq!(loaded.fiscal_stance, s.fiscal_stance);
        assert_eq!(loaded.rnd_alloc, s.rnd_alloc);
        assert_eq!(loaded.enacted_laws, s.enacted_laws);
        assert_eq!(loaded.action_cooldowns, s.action_cooldowns);
        assert_eq!(loaded.logs, s.logs);
        assert_eq!(loaded.rng_seed, s.rng_seed);
        assert_eq!(loaded.stocks.len(), s.stocks.len());
        assert_eq!(loaded.rivals.len(), s.rivals.len());
        assert!(deserialize_state("garbage").is_err());
    }

    #[test]
    fn test_invalid_save_is_rejected() {
        let s = new_game("kr", 2026, Difficulty::Normal);
        let saved = serialize_state(&s);
        for bad_id in ["unknown", ""] {
            assert!(deserialize_state(&saved.replace("country_id=kr", &format!("country_id={bad_id}"))).is_err());
        }
        assert!(deserialize_state(&format!("{saved}\ncountry_id=kr\n")).is_err());
        let gdp_line = saved.lines().find(|line| line.starts_with("gdp=")).unwrap();
        for invalid in ["NaN", "inf", "oops"] {
            assert!(deserialize_state(&saved.replace(gdp_line, &format!("gdp={invalid}"))).is_err());
        }
        assert!(deserialize_state(&"x".repeat(MAX_SAVE_BYTES + 1)).is_err());
        assert!(deserialize_state(&saved).is_ok());
    }

    #[test]
    fn test_once_per_turn_and_no_free_approval() {
        let mut s = new_game("kr", 2026, Difficulty::Normal);
        // 같은 턴에 재정 기조를 두 번 바꿀 수 없다.
        assert!(set_fiscal_stance(&mut s, FiscalStance::Expansionary).is_ok());
        assert!(set_fiscal_stance(&mut s, FiscalStance::BalancedRule).is_err());
        // 방산 수출·FTA 반복으로 자금/GDP를 무한 증식할 수 없다.
        assert!(shadow_and_arms_action(&mut s, 3).is_ok());
        assert!(shadow_and_arms_action(&mut s, 3).is_err());
        assert!(diplomacy_action(&mut s, 0, 1).is_ok());
        assert!(diplomacy_action(&mut s, 0, 1).is_err());
        advance_turn(&mut s);
        s.cash = 100.0;
        assert!(shadow_and_arms_action(&mut s, 3).is_ok());
        assert!(diplomacy_action(&mut s, 0, 1).is_err()); // FTA는 국가당 1회
        // 세율이 하한에 닿으면 감세로 지지율만 올릴 수 없다.
        s.tax_rate = 12.0;
        assert!(adjust_tax_rate(&mut s, -2.0).is_err());
    }

    #[test]
    fn test_group_shares_stay_normalized() {
        let mut s = new_game("jp", 2026, Difficulty::Normal);
        for _ in 0..8 { advance_turn(&mut s); }
        let g = &s.social_groups;
        let total = g.workers_share + g.smb_share + g.capital_share + g.public_share + g.retiree_share;
        assert!((total - 100.0).abs() < 0.5);
    }

    #[test]
    fn test_game_runs_full_term() {
        let mut s = new_game("kr", 2026, Difficulty::Easy);
        let mut advances = 0;
        while !s.game_over && advances < 100 {
            advance_turn(&mut s);
            advances += 1;
        }
        assert!(s.game_over);
        assert!(s.turn <= s.max_turns);
    }
}
