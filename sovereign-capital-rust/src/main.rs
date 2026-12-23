mod data;
mod engine;
mod models;

use std::io::{self, Write};

use data::{get_country_eras, PLAYABLE_COUNTRIES};
use engine::{
    adjust_rate, adjust_tax_rate, advance_turn, develop_region, diplomacy_action,
    domestic_politics_action, enact_fiscal_rule, enact_structural_law, get_player_rank,
    laffer_efficiency, load_from_slot, new_game, nis_operation, policy_ip_cost,
    run_deliberative_council, save_to_slot, set_diplomatic_doctrine, set_fiscal_stance,
    set_party_system, set_real_estate_policy, set_rnd_policy, shadow_and_arms_action,
    trade_stock, wartime_economic_action,
};
use models::{
    Difficulty, DiplomaticDoctrine, FiscalRule, FiscalStance, GameState, PartySystem,
    RealEstatePolicy, RegimeType, RndAllocation,
};

fn read_line_prompt(prompt: &str) -> String {
    print!("{}", prompt);
    let _ = io::stdout().flush();
    let mut input = String::new();
    match io::stdin().read_line(&mut input) {
        // 입력 스트림이 닫히면(EOF·파이프 종료) 메뉴가 무한 반복되므로 정상 종료한다.
        Ok(0) | Err(_) => {
            println!("\n입력이 종료되어 게임을 마칩니다.");
            std::process::exit(0);
        }
        Ok(_) => {}
    }
    input.trim().to_string()
}

fn read_choice_in_range(prompt: &str, min: usize, max: usize, default: usize) -> usize {
    loop {
        let raw = read_line_prompt(prompt);
        if raw.is_empty() { return default; }
        match raw.parse::<usize>() {
            Ok(n) if n >= min && n <= max => return n,
            _ => println!("⚠️ {}에서 {} 사이의 숫자를 입력해주세요.", min, max),
        }
    }
}

fn setup_wizard() -> GameState {
    println!("\n============================================================");
    println!("  🏛️  SOVEREIGN CAPITAL (Rust Edition) — NEW GAME SETUP");
    println!("============================================================");

    // 이미 끝난 게임의 자동 저장은 이어하기 대상으로 제안하지 않는다.
    if let Some(loaded) = load_from_slot("auto").ok().filter(|g| !g.game_over) {
        let ans = read_line_prompt(&format!(
            "자동 저장된 게임({} {} · {}년 T{})이 있습니다. 이어하시겠습니까? (y/N): ",
            loaded.country_flag, loaded.country_name, loaded.year, loaded.turn
        ));
        if ans.eq_ignore_ascii_case("y") { return loaded; }
    }

    println!("\n[1단계] 난이도 선택");
    println!("  1) 쉬움  - {}", Difficulty::Easy.label());
    println!("  2) 보통  - {}", Difficulty::Normal.label());
    println!("  3) 어려움 - {}", Difficulty::Hard.label());
    let diff = match read_choice_in_range("번호 선택 (기본 2): ", 1, 3, 2) {
        1 => Difficulty::Easy,
        3 => Difficulty::Hard,
        _ => Difficulty::Normal,
    };

    println!("\n[2단계] 플레이할 국가 선택");
    for (i, c) in PLAYABLE_COUNTRIES.iter().enumerate() {
        println!("  {}) {} {} (인구 {:.1}M · 고령화 {:.1}%) — {}", i + 1, c.flag, c.name, c.population_m, c.aging_ratio, c.desc);
    }
    let c_idx = read_choice_in_range("국가 번호 (기본 1): ", 1, PLAYABLE_COUNTRIES.len(), 1) - 1;
    let cid = PLAYABLE_COUNTRIES[c_idx].id;

    let eras = get_country_eras(cid);
    println!("\n[3단계] {} 역사적 분기점 선택", PLAYABLE_COUNTRIES[c_idx].name);
    for (i, er) in eras.iter().enumerate() {
        println!("  {}) {} (부채비율 {:.1}%) — {}", i + 1, er.label, er.debt_ratio, er.desc);
    }
    let e_idx = read_choice_in_range("분기점 번호 (기본 마지막): ", 1, eras.len(), eras.len()) - 1;

    new_game(cid, eras[e_idx].year, diff)
}

fn print_dashboard(state: &GameState) {
    let debt_ratio = (state.debt / state.gdp.max(1.0)) * 100.0;
    let rank = get_player_rank(state);
    let regime = RegimeType::from_index(state.democratic_index).label();
    let gov_badge = if RegimeType::from_index(state.democratic_index) == RegimeType::Autocracy {
        "비상체제 (의회 무력화)"
    } else if state.divided_gov {
        "여소야대 (법안 10 IP)"
    } else {
        "여대야소"
    };
    let eff = laffer_efficiency(state.tax_rate) * 100.0;
    let sg = &state.social_groups;
    println!("\n============================================================");
    println!(
        "{} {} | {}년 Q{} (턴 {}/{}) | 글로벌 {}위 | 신용 {} | XP {}",
        state.country_flag, state.country_name, state.year, state.quarter,
        state.turn, state.max_turns, rank, state.credit_rating, state.xp
    );
    println!(
        "인구/고용: {:.1}M명 (고령화 {:.1}%) | 실업률 {:.1}% | 가중 지지율 {}% | 입법 {}건",
        state.population_m, state.aging_ratio, state.unemployment_rate, state.approval, state.enacted_laws.len()
    );
    println!(
        "계층별 지지: 노동({:.0}%):{}% | 자영업({:.0}%):{}% | 기업({:.0}%):{}% | 공공({:.0}%):{}% | 은퇴({:.0}%):{}%",
        sg.workers_share, sg.workers_app, sg.smb_share, sg.smb_app,
        sg.capital_share, sg.capital_app, sg.public_share, sg.public_app,
        sg.retiree_share, sg.retiree_app
    );
    println!(
        "GDP: ₩{:.0}조 | 국고: ₩{:.0}조 | NWF: ₩{:.0}조 | 부채: ₩{:.0}조 ({:.1}%)",
        state.gdp, state.cash, state.nwf_reserve, state.debt, debt_ratio
    );
    println!(
        "재정/준칙: {} [{}] | 세율 {:.1}%(효율 {:.0}%) | 국채 {:.2}% | 기초 {:+.1}조",
        state.fiscal_stance.label(), state.fiscal_rule.label(), state.tax_rate, eff, state.bond_yield, state.primary_balance
    );
    println!(
        "R&D/신뢰: R&D {:.1}% (AI {}·바이오 {}·그린 {}·국방 {}) → TFP +{:.2}%p | 정책신뢰 {}",
        state.rnd_budget_pct, state.rnd_alloc.ai_ax, state.rnd_alloc.bio_welfare,
        state.rnd_alloc.green_energy, state.rnd_alloc.defense_space, state.tfp_growth * 100.0, state.policy_trust
    );
    println!(
        "정치/통화: {} (민주 {} · 양극화 {} · 비밀경찰 Lv.{}) | 정부: {} | 기준금리 {:.2}% · 물가 {:.1}% | {} IP",
        regime, state.democratic_index, state.polarization, state.secret_police_level,
        gov_badge, state.base_rate, state.inflation, state.influence_points
    );
    println!("============================================================");
    println!("최근 로그:");
    for line in state.logs.iter().take(4) { println!("  • {}", line); }
}

fn main() {
    let mut state = setup_wizard();

    loop {
        print_dashboard(&state);
        if state.game_over {
            println!("\n🏁 게임 종료: {}", state.ending_reason);
            if read_line_prompt("새 게임을 시작하시겠습니까? (y/N): ").eq_ignore_ascii_case("y") {
                state = setup_wizard();
                continue;
            }
            break;
        }

        println!("\n[명령 메뉴]");
        println!("  1) 턴 진행 (다음 분기)       2) 통화·기준금리 조절 (턴당 1회)");
        println!("  3) 재정·세율·재정준칙·전시   4) R&D 예산·갈등관리(공론화)·구조개혁법");
        println!("  5) 국내정치·비밀경찰·부동산   6) HTS 주식 매매 & 지역 개발");
        println!("  7) 외교 협상·외교 독트린     8) 방산·M&A·쩐주·정보기관");
        println!("  9) 세이브 / 로드             R) 새 게임   0) 종료");
        println!("  ※ 정책·작전은 종류별로 턴당 1회 (R&D 개편·횡재세·자본통제·통화스와프·재정준칙은 4턴 대기)");

        match read_line_prompt("선택 > ").as_str() {
            "1" => { advance_turn(&mut state); let _ = save_to_slot(&state, "auto"); }
            "2" => {
                let d = read_line_prompt("금리 변동 (+ 또는 1: +0.25%p / - 또는 2: -0.25%p): ");
                let res = if d == "1" || d == "+" { adjust_rate(&mut state, 0.25) }
                else if d == "2" || d == "-" { adjust_rate(&mut state, -0.25) }
                else { Err("+, -, 1, 2 중 하나를 입력해주세요.".to_string()) };
                if let Err(e) = res { println!("⚠️ {}", e); }
            }
            "3" => {
                println!("\n[재정학 & 법적 재정준칙 & 전시재정]");
                println!("  1) 긴축 재정  2) 균형 재정  3) 확장 재정  4) 세율 +2%p  5) 세율 -2%p");
                println!("  6) 재정준칙 입법: 적자 -3% 상한법  7) 재정준칙 입법: 부채 브레이크법");
                println!("  8) NWF 인출  9) 횡재세  10) 그림자 선단  11) 전시 케인스주의  12) 자본통제  13) 정전 협상");
                match read_line_prompt("선택: ").as_str() {
                    "1" => if let Err(e) = set_fiscal_stance(&mut state, FiscalStance::Austerity) { println!("⚠️ {}", e); },
                    "2" => if let Err(e) = set_fiscal_stance(&mut state, FiscalStance::BalancedRule) { println!("⚠️ {}", e); },
                    "3" => if let Err(e) = set_fiscal_stance(&mut state, FiscalStance::Expansionary) { println!("⚠️ {}", e); },
                    "4" => if let Err(e) = adjust_tax_rate(&mut state, 2.0) { println!("⚠️ {}", e); },
                    "5" => if let Err(e) = adjust_tax_rate(&mut state, -2.0) { println!("⚠️ {}", e); },
                    "6" => if let Err(e) = enact_fiscal_rule(&mut state, FiscalRule::DeficitCap3Pct) { println!("⚠️ {}", e); },
                    "7" => if let Err(e) = enact_fiscal_rule(&mut state, FiscalRule::DebtBrake60Pct) { println!("⚠️ {}", e); },
                    "8" => if let Err(e) = wartime_economic_action(&mut state, 1) { println!("⚠️ {}", e); },
                    "9" => if let Err(e) = wartime_economic_action(&mut state, 2) { println!("⚠️ {}", e); },
                    "10" => if let Err(e) = wartime_economic_action(&mut state, 3) { println!("⚠️ {}", e); },
                    "11" => if let Err(e) = wartime_economic_action(&mut state, 4) { println!("⚠️ {}", e); },
                    "12" => if let Err(e) = wartime_economic_action(&mut state, 5) { println!("⚠️ {}", e); },
                    "13" => if let Err(e) = wartime_economic_action(&mut state, 6) { println!("⚠️ {}", e); },
                    _ => {}
                }
            }
            "4" => {
                println!("\n[R&D 예산 배분 · 공공갈등관리(공론화) · 구조개혁 입법]");
                println!("  1) R&D 선택과 집중: AI·AX 초격차 (예산 5.0%, AI 60/바이오 15/그린 15/국방 10)");
                println!("  2) R&D 선택과 집중: 고령사회·바이오 복지 (예산 4.0%, AI 25/바이오 45/그린 20/국방 10)");
                println!("  3) R&D 선택과 집중: 그린·안보 균형 (예산 3.5%, AI 25/바이오 20/그린 30/국방 25)");
                println!("  4) 데이터 기반 숙의·공론화 위원회 개최 (₩8조 + 5 IP → 양극화↓, 반발 50% 경감)");
                println!("  5) 입법: 연금·건강보험 구조개혁법   6) 입법: 정년 연장·임금체계 개편법");
                println!("  7) 입법: 이민청·글로벌 인재 비자법  8) 입법: AI 기본법·플랫폼 공정화 규제");
                match read_line_prompt("선택: ").as_str() {
                    "1" => if let Err(e) = set_rnd_policy(&mut state, 5.0, RndAllocation { ai_ax: 60, bio_welfare: 15, green_energy: 15, defense_space: 10 }) { println!("⚠️ {}", e); },
                    "2" => if let Err(e) = set_rnd_policy(&mut state, 4.0, RndAllocation { ai_ax: 25, bio_welfare: 45, green_energy: 20, defense_space: 10 }) { println!("⚠️ {}", e); },
                    "3" => if let Err(e) = set_rnd_policy(&mut state, 3.5, RndAllocation { ai_ax: 25, bio_welfare: 20, green_energy: 30, defense_space: 25 }) { println!("⚠️ {}", e); },
                    "4" => if let Err(e) = run_deliberative_council(&mut state) { println!("⚠️ {}", e); },
                    "5" => if let Err(e) = enact_structural_law(&mut state, 1) { println!("⚠️ {}", e); },
                    "6" => if let Err(e) = enact_structural_law(&mut state, 2) { println!("⚠️ {}", e); },
                    "7" => if let Err(e) = enact_structural_law(&mut state, 3) { println!("⚠️ {}", e); },
                    "8" => if let Err(e) = enact_structural_law(&mut state, 4) { println!("⚠️ {}", e); },
                    _ => {}
                }
            }
            "5" => {
                println!("\n[국내정치·비밀경찰·부동산] ({} IP 소모)", policy_ip_cost(&state));
                println!("  1) 비밀경찰국 창설/증강  2) 야당·언론 사찰 공작  3) 민주주의·제도 개혁");
                println!("  4) 부동산 정책 변경      5) 정당 체제 개편 (15 IP)");
                match read_line_prompt("선택: ").as_str() {
                    "1" => if let Err(e) = domestic_politics_action(&mut state, 1) { println!("⚠️ {}", e); },
                    "2" => if let Err(e) = domestic_politics_action(&mut state, 2) { println!("⚠️ {}", e); },
                    "3" => if let Err(e) = domestic_politics_action(&mut state, 3) { println!("⚠️ {}", e); },
                    "4" => match read_line_prompt("1) 공급확대  2) 보유세강화  3) 공공임대·균형: ").as_str() {
                        "1" => if let Err(e) = set_real_estate_policy(&mut state, RealEstatePolicy::SupplyBoom) { println!("⚠️ {}", e); },
                        "2" => if let Err(e) = set_real_estate_policy(&mut state, RealEstatePolicy::TaxTightening) { println!("⚠️ {}", e); },
                        "3" => if let Err(e) = set_real_estate_policy(&mut state, RealEstatePolicy::BalancedRent) { println!("⚠️ {}", e); },
                        _ => {}
                    },
                    "5" => {
                        // 잘못된 입력으로 15 IP가 소모되지 않도록 명시적으로 선택한 경우에만 실행
                        let p = match read_line_prompt("1) 양당제  2) 다당제·연정  3) 강력한 행정부: ").as_str() {
                            "1" => Some(PartySystem::TwoParty),
                            "2" => Some(PartySystem::MultiParty),
                            "3" => Some(PartySystem::StrongExecutive),
                            _ => None,
                        };
                        match p {
                            Some(sys) => if let Err(e) = set_party_system(&mut state, sys) { println!("⚠️ {}", e); },
                            None => println!("⚠️ 취소되었습니다."),
                        }
                    }
                    _ => {}
                }
            }
            "6" => {
                println!("  1) HTS 주식 매매  2) 지역 거점 개발");
                let sub = read_line_prompt("선택: ");
                if sub == "1" {
                    for (i, st) in state.stocks.iter().enumerate() {
                        println!("  {}) [{}] {} ({}) — {:.1} ({:+.1}) | 보유 {}주", i + 1, st.ticker, st.name, st.sector, st.price, st.price - st.prev_price, st.shares_owned);
                    }
                    let s_idx = read_choice_in_range("종목 번호: ", 1, state.stocks.len(), 1) - 1;
                    let mode = read_line_prompt("1) 매수  2) 매도: ");
                    let qty = read_line_prompt("수량 (주): ").parse::<i64>().unwrap_or(0);
                    if let Err(e) = trade_stock(&mut state, s_idx, qty, mode == "1") { println!("⚠️ {}", e); }
                } else if sub == "2" {
                    for (i, (rname, lv)) in state.region_levels.iter().enumerate() {
                        println!("  {}) {} Lv.{} (개발비 ₩{:.0}조)", i + 1, rname, lv, 18.0 * (*lv as f64));
                    }
                    let r_idx = read_choice_in_range("지역 번호: ", 1, state.region_levels.len(), 1) - 1;
                    if let Err(e) = develop_region(&mut state, r_idx) { println!("⚠️ {}", e); }
                }
            }
            "7" => {
                println!("\n[외교 독트린: {} | 소프트파워 {}]", state.diplomatic_doctrine.label(), state.soft_power);
                println!("  0) 외교 독트린 변경");
                for (i, rv) in state.rivals.iter().enumerate() {
                    println!("  {}) {} {} — GDP ₩{:.0}조 | 우호도 {}/100", i + 1, rv.flag, rv.name, rv.gdp, rv.relation);
                }
                let pick = read_choice_in_range("번호 선택 (0: 독트린): ", 0, state.rivals.len(), 0);
                if pick == 0 {
                    match read_line_prompt("1) 현실주의  2) 자유주의  3) 헤징 (그 외: 취소): ").as_str() {
                        "1" => set_diplomatic_doctrine(&mut state, DiplomaticDoctrine::Realpolitik),
                        "2" => set_diplomatic_doctrine(&mut state, DiplomaticDoctrine::LiberalInstitutionalism),
                        "3" => set_diplomatic_doctrine(&mut state, DiplomaticDoctrine::Hedging),
                        _ => {}
                    }
                } else {
                    let kind: u8 = read_line_prompt("1) FTA(₩10조·국가당 1회)  2) 통화스와프(우호50+·4턴 대기)  3) 경제제재(15 IP): ").parse().unwrap_or(0);
                    if let Err(e) = diplomacy_action(&mut state, pick - 1, kind) { println!("⚠️ {}", e); }
                }
            }
            "8" => {
                println!("  1) 쩐주 모집(8 IP)  2) 기업 M&A(₩35조)  3) 방산 수출(₩15조)  4) 기술 첩보(₩12조)  5) 사이버 방첩(₩8조)");
                match read_line_prompt("선택: ").as_str() {
                    "1" => if let Err(e) = shadow_and_arms_action(&mut state, 1) { println!("⚠️ {}", e); },
                    "2" => if let Err(e) = shadow_and_arms_action(&mut state, 2) { println!("⚠️ {}", e); },
                    "3" => if let Err(e) = shadow_and_arms_action(&mut state, 3) { println!("⚠️ {}", e); },
                    "4" => if let Err(e) = nis_operation(&mut state, 1) { println!("⚠️ {}", e); },
                    "5" => if let Err(e) = nis_operation(&mut state, 2) { println!("⚠️ {}", e); },
                    _ => {}
                }
            }
            "9" => {
                let act = read_line_prompt("1) 저장  2) 불러오기: ");
                let slot = read_line_prompt("슬롯 (1, 2, 3, auto): ");
                if act == "1" {
                    match save_to_slot(&state, &slot) {
                        Ok(_) => println!("✅ 저장 완료"),
                        Err(e) => println!("⚠️ {}", e),
                    }
                } else if act == "2" {
                    match load_from_slot(&slot) {
                        Ok(loaded) => state = loaded,
                        Err(e) => println!("⚠️ {}", e),
                    }
                }
            }
            "r" | "R" => state = setup_wizard(),
            "0" => break,
            _ => println!("⚠️ 올바른 메뉴 번호를 입력해주세요."),
        }
    }
}
