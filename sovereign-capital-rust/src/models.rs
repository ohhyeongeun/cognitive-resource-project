#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Difficulty {
    Easy,
    Normal,
    Hard,
}

impl Difficulty {
    pub fn as_str(&self) -> &'static str {
        match self {
            Difficulty::Easy => "easy",
            Difficulty::Normal => "normal",
            Difficulty::Hard => "hard",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s.trim() {
            "easy" => Difficulty::Easy,
            "hard" => Difficulty::Hard,
            _ => Difficulty::Normal,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Difficulty::Easy => "쉬움 (여유로운 국고·완만한 위기)",
            Difficulty::Normal => "보통 (표준 밸런스)",
            Difficulty::Hard => "어려움 (긴축 국고·강력한 AI 경쟁)",
        }
    }

    pub fn cash_mult(&self) -> f64 {
        match self {
            Difficulty::Easy => 1.35,
            Difficulty::Normal => 1.0,
            Difficulty::Hard => 0.75,
        }
    }

    pub fn ai_growth_mult(&self) -> f64 {
        match self {
            Difficulty::Easy => 0.85,
            Difficulty::Normal => 1.0,
            Difficulty::Hard => 1.25,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum PartySystem {
    TwoParty,
    MultiParty,
    StrongExecutive,
}

impl PartySystem {
    pub fn label(&self) -> &'static str {
        match self {
            PartySystem::TwoParty => "양당제",
            PartySystem::MultiParty => "다당제·연정",
            PartySystem::StrongExecutive => "강력한 행정부",
        }
    }

    pub fn as_code(&self) -> &'static str {
        match self {
            PartySystem::TwoParty => "two",
            PartySystem::MultiParty => "multi",
            PartySystem::StrongExecutive => "exec",
        }
    }

    pub fn from_code(s: &str) -> Self {
        match s.trim() {
            "multi" => PartySystem::MultiParty,
            "exec" => PartySystem::StrongExecutive,
            _ => PartySystem::TwoParty,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum RegimeType {
    LiberalDemocracy,
    FlawedDemocracy,
    HybridRegime,
    Autocracy,
}

impl RegimeType {
    pub fn from_index(idx: i32) -> Self {
        if idx >= 70 {
            RegimeType::LiberalDemocracy
        } else if idx >= 45 {
            RegimeType::FlawedDemocracy
        } else if idx >= 25 {
            RegimeType::HybridRegime
        } else {
            RegimeType::Autocracy
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            RegimeType::LiberalDemocracy => "자유민주정",
            RegimeType::FlawedDemocracy => "결함 있는 민주정",
            RegimeType::HybridRegime => "혼합정권 (경쟁적 권위주의)",
            RegimeType::Autocracy => "권위주의·비상체제",
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum DiplomaticDoctrine {
    Realpolitik,
    LiberalInstitutionalism,
    Hedging,
}

impl DiplomaticDoctrine {
    pub fn label(&self) -> &'static str {
        match self {
            DiplomaticDoctrine::Realpolitik => "현실주의·세력균형",
            DiplomaticDoctrine::LiberalInstitutionalism => "자유주의·다자협력",
            DiplomaticDoctrine::Hedging => "실리적 헤징 외교",
        }
    }

    pub fn as_code(&self) -> &'static str {
        match self {
            DiplomaticDoctrine::Realpolitik => "realpolitik",
            DiplomaticDoctrine::LiberalInstitutionalism => "liberal",
            DiplomaticDoctrine::Hedging => "hedging",
        }
    }

    pub fn from_code(s: &str) -> Self {
        match s.trim() {
            "realpolitik" => DiplomaticDoctrine::Realpolitik,
            "liberal" => DiplomaticDoctrine::LiberalInstitutionalism,
            _ => DiplomaticDoctrine::Hedging,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum RealEstatePolicy {
    SupplyBoom,
    TaxTightening,
    BalancedRent,
}

impl RealEstatePolicy {
    pub fn label(&self) -> &'static str {
        match self {
            RealEstatePolicy::SupplyBoom => "공급 확대·규제 완화",
            RealEstatePolicy::TaxTightening => "보유세 강화·대출 규제",
            RealEstatePolicy::BalancedRent => "공공임대·균형 안정",
        }
    }

    pub fn as_code(&self) -> &'static str {
        match self {
            RealEstatePolicy::SupplyBoom => "supply",
            RealEstatePolicy::TaxTightening => "tax",
            RealEstatePolicy::BalancedRent => "balanced",
        }
    }

    pub fn from_code(s: &str) -> Self {
        match s.trim() {
            "tax" => RealEstatePolicy::TaxTightening,
            "balanced" => RealEstatePolicy::BalancedRent,
            _ => RealEstatePolicy::SupplyBoom,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum FiscalStance {
    Austerity,
    BalancedRule,
    Expansionary,
}

impl FiscalStance {
    pub fn label(&self) -> &'static str {
        match self {
            FiscalStance::Austerity => "긴축 재정 (부채 감축·신용 방어)",
            FiscalStance::BalancedRule => "균형 재정·재정준칙 (안정 성장)",
            FiscalStance::Expansionary => "확장 재정 (재정승수 경기부양·적자 감수)",
        }
    }

    pub fn as_code(&self) -> &'static str {
        match self {
            FiscalStance::Austerity => "austerity",
            FiscalStance::BalancedRule => "balanced",
            FiscalStance::Expansionary => "expansion",
        }
    }

    pub fn from_code(s: &str) -> Self {
        match s.trim() {
            "austerity" => FiscalStance::Austerity,
            "expansion" => FiscalStance::Expansionary,
            _ => FiscalStance::BalancedRule,
        }
    }

    pub fn spending_ratio(&self) -> f64 {
        match self {
            FiscalStance::Austerity => 0.19,
            FiscalStance::BalancedRule => 0.225,
            FiscalStance::Expansionary => 0.275,
        }
    }
}

/// 법적 재정준칙 (Legal Fiscal Rule)
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum FiscalRule {
    None,
    DeficitCap3Pct,
    DebtBrake60Pct,
}

impl FiscalRule {
    pub fn label(&self) -> &'static str {
        match self {
            FiscalRule::None => "미제정 (재량 재정)",
            FiscalRule::DeficitCap3Pct => "재정적자 -3% 상한법",
            FiscalRule::DebtBrake60Pct => "국가채무 브레이크법 (엄격)",
        }
    }

    pub fn as_code(&self) -> &'static str {
        match self {
            FiscalRule::None => "none",
            FiscalRule::DeficitCap3Pct => "cap3",
            FiscalRule::DebtBrake60Pct => "brake60",
        }
    }

    pub fn from_code(s: &str) -> Self {
        match s.trim() {
            "cap3" => FiscalRule::DeficitCap3Pct,
            "brake60" => FiscalRule::DebtBrake60Pct,
            _ => FiscalRule::None,
        }
    }
}

/// R&D 예산 배분 비율 (합계 100%)
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct RndAllocation {
    pub ai_ax: i32,         // AI·반도체·AX 전환
    pub bio_welfare: i32,   // 바이오·고령친화·의료
    pub green_energy: i32,  // 친환경·에너지 전환
    pub defense_space: i32, // 국방·우주·사이버안보
}

#[derive(Clone, Debug)]
pub struct SocialGroups {
    pub workers_share: f64,
    pub workers_app: i32,
    pub smb_share: f64,
    pub smb_app: i32,
    pub capital_share: f64,
    pub capital_app: i32,
    pub public_share: f64,
    pub public_app: i32,
    pub retiree_share: f64,
    pub retiree_app: i32,
}

impl SocialGroups {
    pub fn weighted_approval(&self) -> i32 {
        let total_share = (self.workers_share + self.smb_share + self.capital_share + self.public_share + self.retiree_share).max(1.0);
        let sum = self.workers_share * (self.workers_app as f64)
            + self.smb_share * (self.smb_app as f64)
            + self.capital_share * (self.capital_app as f64)
            + self.public_share * (self.public_app as f64)
            + self.retiree_share * (self.retiree_app as f64);
        (sum / total_share).round().clamp(0.0, 100.0) as i32
    }

    /// 은퇴·고령층 비중을 갱신하고, 나머지 4개 계층 비중을 기존 비율대로 재조정해
    /// 전체 합계가 항상 100%가 되도록 유지한다.
    pub fn set_retiree_share(&mut self, new_share: f64) {
        let new_share = new_share.clamp(0.0, 95.0);
        let others = self.workers_share + self.smb_share + self.capital_share + self.public_share;
        if others > 0.0 {
            let k = (100.0 - new_share) / others;
            self.workers_share *= k;
            self.smb_share *= k;
            self.capital_share *= k;
            self.public_share *= k;
        }
        self.retiree_share = new_share;
    }
}

#[derive(Clone, Debug)]
pub struct CountryTemplate {
    pub id: &'static str,
    pub name: &'static str,
    pub flag: &'static str,
    pub desc: &'static str,
    pub base_gdp: f64,
    pub base_cash: f64,
    pub base_rate: f64,
    pub default_tax_rate: f64,
    pub default_dem_index: i32,
    pub population_m: f64,
    pub aging_ratio: f64,
    pub base_unemployment: f64,
    pub regions: &'static [&'static str],
}

#[derive(Clone, Debug)]
pub struct EraSpec {
    pub year: i32,
    pub label: &'static str,
    pub desc: &'static str,
    pub scale: f64,
    pub rate_add: f64,
    pub inf_add: f64,
    pub fx_add: f64,
    pub debt_ratio: f64,
    pub war_level: i32,
    pub unemp_add: f64,
}

#[derive(Clone, Debug)]
pub struct Stock {
    pub ticker: String,
    pub name: String,
    pub sector: String,
    pub price: f64,
    pub prev_price: f64,
    pub shares_owned: i64,
}

#[derive(Clone, Debug)]
pub struct RivalNation {
    pub id: String,
    pub name: String,
    pub flag: String,
    pub gdp: f64,
    pub relation: i32,
}

#[derive(Clone, Debug)]
pub struct EraEvent {
    pub year: i32,
    pub title: String,
    pub desc: String,
    pub gdp_delta_pct: f64,
    pub cash_delta: f64,
    pub approval_delta: i32,
}

#[derive(Clone, Debug)]
pub struct ScenarioEvent {
    pub id: &'static str,
    pub title: &'static str,
    pub desc: &'static str,
    pub gdp_pct: f64,
    pub cash_delta: f64,
    pub inf_delta: f64,
    pub approval_delta: i32,
}

#[derive(Clone, Debug)]
pub struct GameState {
    pub country_id: String,
    pub country_name: String,
    pub country_flag: String,
    pub difficulty: Difficulty,
    pub turn: i32,
    pub max_turns: i32,
    pub year: i32,
    pub quarter: i32,
    pub gdp: f64,
    pub cash: f64,
    pub debt: f64,
    pub base_rate: f64,
    pub inflation: f64,
    pub fx_rate: f64,
    pub real_estate_index: f64,
    // Demographics & Multi-class approval
    pub population_m: f64,
    pub aging_ratio: f64,
    pub unemployment_rate: f64,
    pub social_groups: SocialGroups,
    pub approval: i32,
    pub influence_points: i32,
    pub shadow_capital: f64,
    pub xp: i32,
    pub party_system: PartySystem,
    pub divided_gov: bool,
    pub real_estate_policy: RealEstatePolicy,
    // Public finance & Legal Fiscal Rule
    pub fiscal_stance: FiscalStance,
    pub fiscal_rule: FiscalRule,
    pub tax_rate: f64,
    pub bond_yield: f64,
    pub primary_balance: f64,
    pub overall_balance: f64,
    pub credit_rating: String,
    pub rate_changes_this_turn: i32,
    /// 행동별 재사용 대기 (행동 키, 다시 실행 가능한 턴). i32::MAX = 게임 중 1회 한정
    pub action_cooldowns: Vec<(String, i32)>,
    // Innovation Economics (R&D + TFP) & Conflict Management / Legal Reform
    pub rnd_budget_pct: f64, // GDP 대비 R&D 예산 비율 (%)
    pub rnd_alloc: RndAllocation,
    pub tfp_growth: f64,     // 총요소생산성(TFP) 기여율 (%p/분기)
    pub policy_trust: i32,   // 데이터·제도 신뢰 지수 (0..=100)
    pub deliberative_ready: bool, // 숙의·공론화 위원회 통과 여부
    pub enacted_laws: Vec<String>,
    // Wartime & Special Reserve
    pub war_level: i32,
    pub nwf_reserve: f64,
    // Political Science & International Relations
    pub democratic_index: i32,
    pub polarization: i32,
    pub secret_police_level: i32,
    pub soft_power: i32,
    pub diplomatic_doctrine: DiplomaticDoctrine,
    // Geopolitics & Shadow power
    pub backers_count: i32,
    pub ma_count: i32,
    pub arms_profit_total: f64,
    pub region_levels: Vec<(String, i32)>,
    pub stocks: Vec<Stock>,
    pub rivals: Vec<RivalNation>,
    pub triggered_events: Vec<String>,
    pub logs: Vec<String>,
    pub game_over: bool,
    pub ending_reason: String,
    pub rng_seed: u64,
}
