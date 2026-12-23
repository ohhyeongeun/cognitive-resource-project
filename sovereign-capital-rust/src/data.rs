use crate::models::{CountryTemplate, EraEvent, EraSpec, RivalNation, ScenarioEvent, SocialGroups, Stock};

pub const PLAYABLE_COUNTRIES: &[CountryTemplate] = &[
    CountryTemplate {
        id: "kr",
        name: "대한민국",
        flag: "🇰🇷",
        desc: "반도체·방산·조선 제조 강국, 초저출생·고령화와 자영업 비중이 높은 구조",
        base_gdp: 2450.0,
        base_cash: 110.0,
        base_rate: 3.25,
        default_tax_rate: 22.0,
        default_dem_index: 80,
        population_m: 51.7,
        aging_ratio: 19.5,
        base_unemployment: 2.8,
        regions: &["서울", "인천", "세종", "대전", "부산"],
    },
    CountryTemplate {
        id: "us",
        name: "미국",
        flag: "🇺🇸",
        desc: "기축통화 달러 패권과 빅테크·월스트리트 중심의 초강대국",
        base_gdp: 37200.0,
        base_cash: 1200.0,
        base_rate: 4.50,
        default_tax_rate: 21.0,
        default_dem_index: 79,
        population_m: 336.0,
        aging_ratio: 17.7,
        base_unemployment: 4.1,
        regions: &["뉴욕", "샌프란시스코", "오스틴", "휴스턴"],
    },
    CountryTemplate {
        id: "cn",
        name: "중국",
        flag: "🇨🇳",
        desc: "거대 내수·공급망·국가자본주의 기반의 제조·테크 굴기",
        base_gdp: 25400.0,
        base_cash: 950.0,
        base_rate: 3.10,
        default_tax_rate: 20.0,
        default_dem_index: 22,
        population_m: 1409.0,
        aging_ratio: 15.4,
        base_unemployment: 5.2,
        regions: &["베이징", "상하이", "선전", "우한"],
    },
    CountryTemplate {
        id: "de",
        name: "독일",
        flag: "🇩🇪",
        desc: "유럽 최대 제조·수출 강국이자 엄격한 재정 준칙의 중심",
        base_gdp: 6200.0,
        base_cash: 260.0,
        base_rate: 3.00,
        default_tax_rate: 26.5,
        default_dem_index: 86,
        population_m: 84.4,
        aging_ratio: 22.8,
        base_unemployment: 5.9,
        regions: &["프랑크푸르트", "뮌헨", "베를린", "함부르크"],
    },
    CountryTemplate {
        id: "jp",
        name: "일본",
        flag: "🇯🇵",
        desc: "초고령 사회(29.5%)·인구 감소와 막대한 순대외자산, 소부장 정밀기술",
        base_gdp: 5600.0,
        base_cash: 240.0,
        base_rate: 0.50,
        default_tax_rate: 23.0,
        default_dem_index: 82,
        population_m: 124.5,
        aging_ratio: 29.5,
        base_unemployment: 2.5,
        regions: &["도쿄", "오사카", "나고야", "후쿠오카"],
    },
    CountryTemplate {
        id: "gb",
        name: "영국",
        flag: "🇬🇧",
        desc: "런던 시티 금융 허브와 AI·바이오·방산 강국",
        base_gdp: 4800.0,
        base_cash: 190.0,
        base_rate: 4.50,
        default_tax_rate: 24.5,
        default_dem_index: 83,
        population_m: 68.3,
        aging_ratio: 19.0,
        base_unemployment: 4.3,
        regions: &["런던", "케임브리지", "맨체스터", "에든버러"],
    },
    CountryTemplate {
        id: "ru",
        name: "러시아",
        flag: "🇷🇺",
        desc: "에너지·방산 국가자본주의, 전시 인력난·초고금리·제재의 딜레마",
        base_gdp: 2950.0,
        base_cash: 135.0,
        base_rate: 16.00,
        default_tax_rate: 20.0,
        default_dem_index: 24,
        population_m: 144.2,
        aging_ratio: 16.5,
        base_unemployment: 2.6,
        regions: &["모스크바", "상트페테르부르크", "노보시비르스크", "예카테린부르크", "블라디보스토크"],
    },
];

pub fn default_social_groups(cid: &str, aging_ratio: f64) -> SocialGroups {
    let retiree_share = (aging_ratio * 0.95).clamp(10.0, 32.0);
    let (w, s, cap, pub_s) = match cid {
        "kr" => (38.0, 22.0, 10.0, 11.5), // 높은 자영업 비중 반영
        "us" => (44.0, 12.0, 16.0, 11.0), // 금융/기업가 비중 높음
        "de" => (43.0, 11.0, 11.0, 13.0),
        "jp" => (36.0, 11.0, 10.0, 15.0), // 고령층 비중 매우 높음
        "ru" => (39.0, 10.0, 8.0, 27.0),  // 국가/군경/공공부문 비중 높음
        "cn" => (45.0, 14.0, 9.0, 17.0),
        _ => (42.0, 13.0, 14.0, 13.0),
    };
    let rem = 100.0 - retiree_share;
    let sum4 = w + s + cap + pub_s;
    SocialGroups {
        workers_share: ((w / sum4) * rem * 10.0).round() / 10.0,
        workers_app: 56,
        smb_share: ((s / sum4) * rem * 10.0).round() / 10.0,
        smb_app: 54,
        capital_share: ((cap / sum4) * rem * 10.0).round() / 10.0,
        capital_app: 58,
        public_share: ((pub_s / sum4) * rem * 10.0).round() / 10.0,
        public_app: 62,
        retiree_share: (retiree_share * 10.0).round() / 10.0,
        retiree_app: 60,
    }
}

pub fn get_country_eras(cid: &str) -> Vec<EraSpec> {
    match cid {
        "kr" => vec![
            EraSpec { year: 1997, label: "1997 IMF 외환위기", desc: "외환보유고 고갈과 대기업 연쇄 부도·대량 실업 위기", scale: 0.30, rate_add: 4.5, inf_add: 3.2, fx_add: 420.0, debt_ratio: 11.4, war_level: 0, unemp_add: 4.2 },
            EraSpec { year: 2008, label: "2008 글로벌 금융위기", desc: "리먼 사태 충격과 환율 급등·수출 둔화", scale: 0.58, rate_add: 1.0, inf_add: 2.0, fx_add: 180.0, debt_ratio: 28.2, war_level: 0, unemp_add: 1.0 },
            EraSpec { year: 2026, label: "2026 AI·반도체 패권전", desc: "초격차 기술 투자와 인구 절벽·가계부채 구조개혁", scale: 1.00, rate_add: 0.0, inf_add: 0.0, fx_add: 0.0, debt_ratio: 51.5, war_level: 0, unemp_add: 0.0 },
        ],
        "us" => vec![
            EraSpec { year: 2008, label: "2008 서브프라임 위기", desc: "월스트리트 붕괴와 양적완화(QE)의 서막", scale: 0.55, rate_add: -2.0, inf_add: 1.1, fx_add: -120.0, debt_ratio: 73.0, war_level: 0, unemp_add: 3.8 },
            EraSpec { year: 2020, label: "2020 팬데믹 유동성", desc: "제로금리와 무제한 달러 공급, 빅테크 폭등", scale: 0.82, rate_add: -3.5, inf_add: -0.5, fx_add: -50.0, debt_ratio: 126.2, war_level: 0, unemp_add: 4.0 },
            EraSpec { year: 2026, label: "2026 관세·AI 초패권", desc: "고금리 장기화·재정적자와 AI 인프라 경쟁", scale: 1.00, rate_add: 0.0, inf_add: 0.0, fx_add: 0.0, debt_ratio: 124.0, war_level: 0, unemp_add: 0.0 },
        ],
        "cn" => vec![
            EraSpec { year: 2001, label: "2001 WTO 가입", desc: "세계의 공장으로 도약하는 고속 성장기", scale: 0.18, rate_add: 1.8, inf_add: 0.8, fx_add: -200.0, debt_ratio: 24.5, war_level: 0, unemp_add: -0.8 },
            EraSpec { year: 2015, label: "2015 제조 2025", desc: "첨단 제조 굴기와 증시·부동산 레버리지", scale: 0.68, rate_add: 1.2, inf_add: 0.5, fx_add: -80.0, debt_ratio: 41.5, war_level: 0, unemp_add: -0.5 },
            EraSpec { year: 2026, label: "2026 디플레이션·청년실업", desc: "부동산 침체·인구 감소와 미·중 기술 패권 대결", scale: 1.00, rate_add: 0.0, inf_add: -1.2, fx_add: 0.0, debt_ratio: 88.6, war_level: 0, unemp_add: 0.8 },
        ],
        "de" => vec![
            EraSpec { year: 2003, label: "2003 하르츠 개혁", desc: "높은 실업률(10%+)에서 노동개혁으로 재도약", scale: 0.52, rate_add: 0.5, inf_add: 0.3, fx_add: -100.0, debt_ratio: 63.1, war_level: 0, unemp_add: 4.0 },
            EraSpec { year: 2026, label: "2026 에너지·산업 전환", desc: "탈러시아 에너지 전환과 고령화·유럽 재무장", scale: 1.00, rate_add: 0.0, inf_add: 0.4, fx_add: 0.0, debt_ratio: 62.9, war_level: 0, unemp_add: 0.0 },
        ],
        "jp" => vec![
            EraSpec { year: 1990, label: "1990 버블 붕괴", desc: "자산 거품 붕괴와 잃어버린 30년의 시작", scale: 0.78, rate_add: 4.5, inf_add: 1.2, fx_add: -150.0, debt_ratio: 63.0, war_level: 0, unemp_add: -0.3 },
            EraSpec { year: 2013, label: "2013 아베노믹스", desc: "무제한 금융완화와 엔저 수출 드라이브", scale: 0.90, rate_add: -0.4, inf_add: -0.8, fx_add: -100.0, debt_ratio: 229.0, war_level: 0, unemp_add: 1.2 },
            EraSpec { year: 2026, label: "2026 초고령·금리 정상화", desc: "심각한 일손 부족과 BOJ 금리 인상 전환", scale: 1.00, rate_add: 0.0, inf_add: 0.2, fx_add: 0.0, debt_ratio: 254.0, war_level: 0, unemp_add: 0.0 },
        ],
        "ru" => vec![
            EraSpec { year: 1998, label: "1998 루블 모라토리엄", desc: "국채 디폴트·실업 급증과 외환위기", scale: 0.28, rate_add: 8.0, inf_add: 7.5, fx_add: 350.0, debt_ratio: 75.0, war_level: 1, unemp_add: 9.5 },
            EraSpec { year: 1999, label: "1999 제2차 체첸 전쟁", desc: "체첸 전비 부담과 에너지 국유화·권력 집중", scale: 0.34, rate_add: 4.0, inf_add: 5.0, fx_add: 220.0, debt_ratio: 62.0, war_level: 1, unemp_add: 7.0 },
            EraSpec { year: 2022, label: "2022 우크라이나 전쟁·제재", desc: "외환보유고 동결·동원령 인력난과 전시 재정 전환", scale: 0.92, rate_add: 2.0, inf_add: 6.2, fx_add: 190.0, debt_ratio: 19.0, war_level: 2, unemp_add: 0.5 },
            EraSpec { year: 2026, label: "2026 전시경제 장기화", desc: "국부펀드(NWF) 고갈 압박과 초고금리 스태그플레이션", scale: 1.00, rate_add: 0.0, inf_add: 5.8, fx_add: 140.0, debt_ratio: 22.5, war_level: 2, unemp_add: 0.0 },
        ],
        _ => vec![
            EraSpec { year: 2016, label: "2016 브렉시트 국민투표", desc: "EU 탈퇴 결정과 파운드화·무역 재편", scale: 0.78, rate_add: -1.5, inf_add: 0.6, fx_add: -80.0, debt_ratio: 87.8, war_level: 0, unemp_add: 0.5 },
            EraSpec { year: 2026, label: "2026 포스트 브렉시트 AI", desc: "런던 금융 허브 재건과 AI·방산 투자", scale: 1.00, rate_add: 0.0, inf_add: 0.0, fx_add: 0.0, debt_ratio: 101.2, war_level: 0, unemp_add: 0.0 },
        ],
    }
}

pub fn get_historical_country_mult(cid: &str, year: i32) -> f64 {
    match cid {
        "cn" => if year <= 1995 { 0.08 } else if year <= 2002 { 0.14 } else if year <= 2010 { 0.42 } else if year <= 2018 { 0.78 } else { 1.0 },
        "jp" => if year <= 1995 { 1.45 } else if year <= 2005 { 1.25 } else if year <= 2015 { 1.10 } else { 1.0 },
        "kr" => if year <= 1998 { 0.38 } else if year <= 2008 { 0.65 } else if year <= 2016 { 0.85 } else { 1.0 },
        "us" => if year <= 1995 { 0.48 } else if year <= 2008 { 0.68 } else if year <= 2020 { 0.88 } else { 1.0 },
        "de" => if year <= 2003 { 0.62 } else if year <= 2015 { 0.85 } else { 1.0 },
        "gb" => if year <= 2008 { 0.75 } else if year <= 2016 { 0.86 } else { 1.0 },
        "ru" => if year <= 1999 { 0.26 } else if year <= 2008 { 0.72 } else if year <= 2021 { 0.90 } else { 1.0 },
        "in" => if year <= 2005 { 0.28 } else if year <= 2016 { 0.62 } else { 1.0 },
        _ => if year <= 2000 { 0.55 } else if year <= 2015 { 0.80 } else { 1.0 },
    }
}

pub fn get_country_stocks(cid: &str, scale: f64) -> Vec<Stock> {
    let raw: Vec<(&str, &str, &str, f64)> = match cid {
        "kr" => vec![("SEC", "삼성전자", "반도체", 78.0), ("SKH", "SK하이닉스", "HBM", 195.0), ("HMA", "한화에어로스페이스", "방산", 340.0), ("KBF", "KB금융", "금융", 88.0)],
        "us" => vec![("NVDA", "엔비디아", "AI칩", 138.0), ("AAPL", "애플", "빅테크", 228.0), ("JPM", "JP모건", "금융", 242.0), ("LMT", "록히드마틴", "방산", 510.0)],
        "cn" => vec![("BABA", "알리바바", "클라우드", 98.0), ("BYD", "비야디(BYD)", "전기차", 280.0), ("CATL", "CATL", "배터리", 215.0), ("ICBC", "중국공상은행", "금융", 64.0)],
        "de" => vec![("SAP", "SAP", "소프트웨어", 220.0), ("SIE", "지멘스", "자동화", 185.0), ("RHM", "라인메탈", "방산", 540.0), ("ALV", "알리안츠", "금융", 290.0)],
        "jp" => vec![("TM", "도요타자동차", "모빌리티", 260.0), ("TEL", "도쿄일렉트론", "반도체장비", 245.0), ("MHI", "미쓰비시중공업", "방산·우주", 210.0), ("MUFG", "미쓰비시UFJ", "금융", 165.0)],
        "ru" => vec![("GAZP", "가스프롬", "에너지·가스", 130.0), ("SBER", "스베르방크", "금융", 275.0), ("ROSN", "로스네프트", "석유", 490.0), ("ROST", "로스텍 방산", "군수·방산", 320.0)],
        _ => vec![("ARM", "ARM 홀딩스", "반도체설계", 145.0), ("AZN", "아스트라제네카", "바이오", 160.0), ("BA", "BAE 시스템즈", "방산", 135.0), ("HSBC", "HSBC", "금융", 92.0)],
    };

    raw.into_iter()
        .map(|(t, n, s, p)| {
            let scaled = (p * scale.max(0.35)).round();
            Stock { ticker: t.to_string(), name: n.to_string(), sector: s.to_string(), price: scaled, prev_price: scaled, shares_owned: 0 }
        })
        .collect()
}

/// `era_scale`: 플레이어 GDP에 적용되는 시대 규모 계수(EraSpec::scale).
/// 경쟁국에도 같은 계수를 적용해야 과거 시대에서 플레이어만 축소되지 않는다.
pub fn get_rivals(cid: &str, year: i32, era_scale: f64) -> Vec<RivalNation> {
    let all = [
        ("us", "미국", "🇺🇸", 37200.0, 62),
        ("cn", "중국", "🇨🇳", 25400.0, 48),
        ("de", "독일", "🇩🇪", 6200.0, 60),
        ("jp", "일본", "🇯🇵", 5600.0, 54),
        ("in", "인도", "🇮🇳", 5300.0, 57),
        ("gb", "영국", "🇬🇧", 4800.0, 59),
        ("fr", "프랑스", "🇫🇷", 4350.0, 58),
        ("it", "이탈리아", "🇮🇹", 3200.0, 56),
        ("ca", "캐나다", "🇨🇦", 3050.0, 64),
        ("ru", "러시아", "🇷🇺", 2950.0, 38),
        ("br", "브라질", "🇧🇷", 2950.0, 53),
        ("kr", "대한민국", "🇰🇷", 2450.0, 60),
        ("au", "호주", "🇦🇺", 2380.0, 63),
    ];
    all.iter()
        .filter(|(id, _, _, _, _)| *id != cid)
        .map(|(id, name, flag, gdp, rel)| RivalNation {
            id: (*id).to_string(),
            name: (*name).to_string(),
            flag: (*flag).to_string(),
            gdp: (gdp * era_scale * get_historical_country_mult(id, year)).round(),
            relation: if cid == "ru" && matches!(*id, "us" | "de" | "gb" | "fr") { 20 } else { *rel },
        })
        .collect()
}

pub fn get_era_events(cid: &str) -> Vec<EraEvent> {
    match cid {
        "kr" => vec![
            EraEvent { year: 1998, title: "금모으기 운동과 구조조정".to_string(), desc: "국민적 외환위기 극복 의지로 외화 유동성이 회복됩니다.".to_string(), gdp_delta_pct: 1.5, cash_delta: 22.0, approval_delta: 8 },
            EraEvent { year: 2010, title: "G20 정상회의 서울 개최".to_string(), desc: "금융위기 이후 신흥·선진국 가교 역할로 대외 신인도가 상승합니다.".to_string(), gdp_delta_pct: 1.1, cash_delta: 15.0, approval_delta: 5 },
            EraEvent { year: 2027, title: "K-반도체·방산 슈퍼사이클".to_string(), desc: "AI HBM과 K-방산 수출이 동반 급증하며 무역흑자를 견인합니다.".to_string(), gdp_delta_pct: 1.8, cash_delta: 30.0, approval_delta: 6 },
        ],
        "us" => vec![
            EraEvent { year: 2009, title: "ARRA 경기부양 및 QE1".to_string(), desc: "대규모 유동성 공급으로 금융 시스템이 안정을 되찾습니다.".to_string(), gdp_delta_pct: 1.4, cash_delta: 120.0, approval_delta: 5 },
            EraEvent { year: 2021, title: "초대형 인프라·반도체 법안".to_string(), desc: "미국 내 제조 리쇼어링과 AI 데이터센터 투자가 가속화됩니다.".to_string(), gdp_delta_pct: 1.6, cash_delta: 80.0, approval_delta: 4 },
            EraEvent { year: 2027, title: "소버린 AI 전력망 혁신".to_string(), desc: "빅테크와 연방정부가 차세대 원자력·AI 전력망을 구축합니다.".to_string(), gdp_delta_pct: 1.5, cash_delta: 140.0, approval_delta: 5 },
        ],
        "cn" => vec![
            EraEvent { year: 2003, title: "수출 대폭발과 인프라 굴기".to_string(), desc: "WTO 가입 이후 글로벌 제조 허브로 급부상하며 외환이 유입됩니다.".to_string(), gdp_delta_pct: 2.2, cash_delta: 95.0, approval_delta: 6 },
            EraEvent { year: 2017, title: "일대일로·모바일 플랫폼 전성기".to_string(), desc: "내수 디지털 경제와 신흥시장 인프라 투자가 확대됩니다.".to_string(), gdp_delta_pct: 1.3, cash_delta: 70.0, approval_delta: 4 },
            EraEvent { year: 2027, title: "전기차·배터리·휴머노이드 양산".to_string(), desc: "신질생산력(New Productive Forces) 중심 산업 재편이 가속화됩니다.".to_string(), gdp_delta_pct: 1.4, cash_delta: 85.0, approval_delta: 4 },
        ],
        "de" => vec![
            EraEvent { year: 2005, title: "유럽 수출 챔피언 복귀".to_string(), desc: "노동시장 유연화와 제조 경쟁력으로 유로존 성장을 견인합니다.".to_string(), gdp_delta_pct: 1.3, cash_delta: 35.0, approval_delta: 4 },
            EraEvent { year: 2027, title: "유럽 방위산업·그린수소 투자".to_string(), desc: "재정준칙(Debt Brake) 완화 논의 속에 전략 투자가 확대됩니다.".to_string(), gdp_delta_pct: 1.2, cash_delta: 40.0, approval_delta: 4 },
        ],
        "jp" => vec![
            EraEvent { year: 1992, title: "불량채권 위기와 금융경색".to_string(), desc: "자산 디플레이션이 심화되며 대규모 재정 투입 압력이 커집니다.".to_string(), gdp_delta_pct: -1.4, cash_delta: -25.0, approval_delta: -5 },
            EraEvent { year: 2014, title: "엔저 수출 및 소비세 인상 논란".to_string(), desc: "기업 이익은 급증했으나 내수 소비 심리 둔화가 동반됩니다.".to_string(), gdp_delta_pct: 0.9, cash_delta: 20.0, approval_delta: 2 },
            EraEvent { year: 2027, title: "일본 반도체·소부장 부활".to_string(), desc: "구마모토·홋카이도 팹 가동과 임금 상승이 맞물립니다.".to_string(), gdp_delta_pct: 1.3, cash_delta: 32.0, approval_delta: 5 },
        ],
        "ru" => vec![
            EraEvent { year: 1999, title: "제2차 체첸 전쟁 발발과 전비 부담".to_string(), desc: "체첸 분쟁 격화로 국방비 지출이 급증하나 내부 결집으로 지지율이 상승합니다.".to_string(), gdp_delta_pct: -0.6, cash_delta: -22.0, approval_delta: 6 },
            EraEvent { year: 2000, title: "올리가르히 재편과 유가 상승".to_string(), desc: "에너지 기업 국유화·징세 강화로 만성 재정적자에서 벗어나기 시작합니다.".to_string(), gdp_delta_pct: 1.6, cash_delta: 28.0, approval_delta: 5 },
            EraEvent { year: 2023, title: "우크라이나 전쟁 장기화·전시 케인스주의".to_string(), desc: "서방 제재 속 군수 공장 24시간 가동으로 단기 GDP는 버티나 물가와 금리가 치솟습니다.".to_string(), gdp_delta_pct: 1.2, cash_delta: -35.0, approval_delta: 2 },
            EraEvent { year: 2027, title: "국부펀드(NWF) 소진과 전시 재정 한계".to_string(), desc: "누적된 전비와 고금리 이자 부담이 민수 산업과 재정 여력을 강하게 압박합니다.".to_string(), gdp_delta_pct: -1.3, cash_delta: -40.0, approval_delta: -5 },
        ],
        _ => vec![
            EraEvent { year: 2018, title: "브렉시트 협상 불확실성".to_string(), desc: "금융권 일부 유럽 이전과 파운드화 변동성 확대에 대응합니다.".to_string(), gdp_delta_pct: -0.7, cash_delta: -15.0, approval_delta: -3 },
            EraEvent { year: 2027, title: "런던 핀테크·방산·AI 허브".to_string(), desc: "영미권 AI 동맹과 시티 금융 규제 완화로 자본이 유입됩니다.".to_string(), gdp_delta_pct: 1.3, cash_delta: 35.0, approval_delta: 5 },
        ],
    }
}

pub const SCENARIO_POOL: &[ScenarioEvent] = &[
    ScenarioEvent { id: "chip_boom", title: "글로벌 AI 데이터센터 증설 붐", desc: "고성능 반도체·전력기기 수요가 폭발적으로 증가합니다.", gdp_pct: 1.1, cash_delta: 18.0, inf_delta: 0.2, approval_delta: 3 },
    ScenarioEvent { id: "oil_shock", title: "중동 해협 봉쇄·유가 급등", desc: "에너지 수입 비용 상승으로 소비자물가 압력이 확대됩니다.", gdp_pct: -0.7, cash_delta: -12.0, inf_delta: 0.9, approval_delta: -3 },
    ScenarioEvent { id: "bond_taper", title: "글로벌 국채 금리 발작", desc: "선진국 장기채 금리가 급등하며 신흥국·고부채국 조달비용이 상승합니다.", gdp_pct: -0.5, cash_delta: -10.0, inf_delta: 0.3, approval_delta: -2 },
    ScenarioEvent { id: "tax_windfall", title: "초대기업 수출 호황·초과세수", desc: "법인세와 부가가치세 수입이 예상을 웃돌아 재정 여력이 커집니다.", gdp_pct: 0.8, cash_delta: 28.0, inf_delta: 0.1, approval_delta: 4 },
    ScenarioEvent { id: "labor_strike", title: "공공·물류 대규모 파업", desc: "물가 상승에 따른 임금 인상 요구로 공급망이 일시 마비됩니다.", gdp_pct: -0.6, cash_delta: -8.0, inf_delta: 0.4, approval_delta: -4 },
    ScenarioEvent { id: "bio_breakthrough", title: "국책 R&D 차세대 바이오 신약 승인", desc: "글로벌 라이선스 아웃 계약이 성사되며 외화가 유입됩니다.", gdp_pct: 0.9, cash_delta: 15.0, inf_delta: -0.1, approval_delta: 3 },
    ScenarioEvent { id: "cyber_attack", title: "금융망·전력망 사이버 침투", desc: "긴급 복구 예산 집행과 보안 강화가 시급합니다.", gdp_pct: -0.4, cash_delta: -14.0, inf_delta: 0.0, approval_delta: -2 },
    ScenarioEvent { id: "sovereign_fund", title: "국부펀드 해외 투자 대박", desc: "글로벌 인프라·AI 지분 배당금이 국고로 환수됩니다.", gdp_pct: 0.4, cash_delta: 25.0, inf_delta: 0.0, approval_delta: 2 },
];
