# 인류 인지자원 확충 프로젝트 1: 생물학적 병목 제거

영유아 영양·미량영양소 결핍, 수면 부족, 초미세먼지(PM2.5), 미치료
정신질환의 인지 손실 근거와 고효율 개입, 개인·소팀용 오픈소스 청사진을
정리했다.

- **1.50억 명** — 5세 미만 발육부진 아동 (2024년, 23.2%)
- **99%** — WHO PM2.5 기준 초과 노출 인구
- **연 $1조** — 우울·불안 장애 글로벌 경제 손실
- **30:1** — 소금 요오드 강화 편익-비용비

## 인지 잠재력을 깎는 주요 생물학적 병목

| 병목 요인 | 피해 규모 및 유병률 | 인지·발달 영향 | 주요 출처 |
|---|---|---|---|
| 영유아 발육부진 | 1.50억 명 (23.2%) | 중저소득국 5세 미만 약 2.49억 명 발달 지연 위험, 성인 평균 소득 약 25% 손실 추정 | WHO·UNICEF·WB, Lancet |
| 요오드·철분 결핍 | 빈혈 5,000만 년 손실 | 요오드 결핍으로 매년 신생아 약 1,900만 명 뇌손상 위험; 5~12세 철결핍성 빈혈 9.4% | UNICEF, WHO, PMC12828442 |
| 대기오염 (PM2.5) | 세계 인구 99% 초과 노출 | PM2.5 2.5 µg/m³ 상승 시 아동 IQ 평균 -0.40점 감소 (WHO 권고 기준 5 µg/m³) | PMC11572473 |
| 만성 수면 부족 | OECD 5개국 연 $6,800억 | 미국 연 최대 $4,110억(GDP 1.56~2.28%), 일본 최대 $1,380억(1.86~2.92%) 손실 | RAND Europe |
| 미치료 정신질환 | 저소득국 75% 미치료 | 전 세계 질병 부담의 14% 차지, 우울·불안으로 결근 및 업무 집중력 저하 유발 | WHO mhGAP, WHO |

## 검증된 고효율 개입과 투자수익률

### 개입별 편익-비용비(BCR) 범위 비교

$1 투자 시 보고된 경제·인적자본 편익 (단순 배수, 상한·중간값·단일
추정치 혼재 주의)

| 개입 | BCR |
|---|---|
| 생물강화(미량영양소, 낙관 시나리오) | 최대 50:1 |
| 학교 급식 다부문 분석 (14개국, 상한) | 7~35:1 |
| 소금 요오드 강화 (단일 추정) | 30:1 |
| 우울·불안 치료 확대 (WHO·Lancet) | 4:1 |

출처: Copenhagen Consensus 2008, PMC7744483, WHO (2016).

### 최우선 저비용 개입

**소금 요오드 강화** — 연 $0.05/인 · 충분 지역 평균 IQ 최대 +13점

예방 가능한 정신지체의 최대 단일 원인을 차단한다. 토양 요오드 결핍
지역에서는 소금 유통망만으로 광범위한 인지 손실을 줄일 수 있다
(Nutrition International).

### 장기 교육·소득 효과

**조기 아동 자극 프로그램 (자메이카 모델)** — 학업 연수 +0.75년 ·
성인기 소득 증가 확인

발육부진 유아 대상 가정방문 놀이 자극의 31세 추적조사 결과, 대학
진학률이 14%p 상승하고 22세 시점 소득 증가율(25%)을 상회하는 장기
수익을 기록했다 (NBER w29292).

### 학교 단위 통합 개입

**학교 급식 프로그램** — 출석률 +9% · 미래 임금 +0.81%

보건·교육·사회보호·지역농업 4개 부문 편익을 합산하면 14개국 연간 예산
$110억 대비 인적자본 수익이 $1,800억에 달한다 (PMC7744483).

### 즉시 적용 가능

**교실형 DIY 공기정화 (Corsi-Rosenthal 박스)** — PM2.5 질량농도 70%
이상 저감

박스팬과 MERV-13 필터 조합이 실제 교실 환경에서 미세입자 개수를
56~91% 줄여, 약 3배 비싼 상용 공기청정기와 유사한 성능을 보인다
(ChemRxiv, UConn·EPA).

## 개인·소팀이 착수할 오픈소스 청사진

### 학교 주변 PM2.5 인지위험 알림 트래커

OpenAQ REST API와 openaq-python SDK로 학교 인근 대기질을 수집하고, WHO
권고(5 µg/m³) 초과 시 교실 환기·DIY 필터 가동 가이드와 누적 노출을
시각화하는 경량 대시보드를 구축한다.

### 오프라인 영유아 발육·미량영양소 점검기

WHO Anthro Survey Analyser의 신장 대비 연령(HAZ < -2 SD) 계산 로직을
모바일 친화형 오프라인 웹앱으로 이식해, 지역 보건 요원이 성장 지연과
철분·요오드 섭취 공백을 기록하게 돕는다.

### mhGAP 기반 비전문가 정신건강 스크리닝 키트

WHO mhGAP 가이드라인(2023)을 다국어 정적 체크리스트와 지역
상담·진료소 매핑 도구로 구현해, 전문의가 부족한 환경의 초기 선별
장벽을 낮춘다.

## 핵심 지표(KPI)와 실행 트레이드오프

### 측정 지표 (KPI)

- 학습조정학업연수(LAYS): 재학 연수에 국제 학업성취도 비율을 곱해 인지
  산출 추적 (World Bank).
- 영양·대기 노출 지표: 5세 미만 발육부진율(SDG 2.2.1), 교실 실내 PM2.5
  일평균 농도(목표 5 µg/m³ 이하).
- 정신건강·수면 지표: 중등도 이상 우울·불안 치료 연계율, 결근·
  프레젠티즘 개선율.

### 트레이드오프 및 장애물

- 과잉 섭취 역효과: 요오드 적정 인구에서도 요중 요오드 250 µg/g 이상
  시 IQ 저하 위험이 증가해 일률적 보충을 피해야 한다 (PMC9657725).
- 현장 측정 신뢰도: 소금 요오드 급속검출키트(RTK)는 정량 정밀도가
  낮아 정기 실험실 보정이 필요하다 (GiveWell).
- 비생물학적 격차·낙인: 생물학적 병목 제거만으로는 소득·교육 인프라
  격차나 정신질환 낙인을 해소하기 어렵다.

## 연구 방법론 한계 및 후속 검증 과제

- 요오드화 인과 추정 한계: GiveWell 검토에 따르면 다수의 국가 단위 소금
  요오드화 전후 비교 연구에는 무작위 대조군이 없어 식단 변화 등 외부
  요인이 혼입될 수 있다.
- 수면 비용 기준 시점: RAND Europe의 경제적 손실 추정치($6,800억)는
  2015–2016년 5개 OECD 국가 설문 기반이므로, 원격근무·스크린 노출
  변화가 반영된 최신 코호트 재추정이 필요하다.
- PM2.5 외삽 주의: 아동 IQ 하락 계수(-0.40점/2.5 µg/m³)는 최소 보정
  모형 기준의 메타분석 결과로, 실내외 입자 조성 및 사회경제적
  교란변수를 지역별로 재보정해야 한다.

## 검증 노트

저장소 작성 시점(2026-12-17)에 핵심 수치를 웹 출처와 대조했다.

- **확인됨**: 발육부진 150.2백만 명·23.2% (2024년, UNICEF-WHO-WB
  JME 2025 edition — WHO 페이지에서 확인).
- **확인됨**: 세계 인구 99%가 WHO 대기질 기준을 초과하는 공기를 마심
  (WHO 2022년 4월 발표, 2021년 강화 기준).
- **확인됨**: 소금 요오드 강화 BCR 약 30:1, 비용 연 $0.05/인
  (Copenhagen Consensus 2008, Horton et al.; 이후 문헌도 같은 수치 인용).
- **미검증**: 우울·불안 연 $1조 손실, 빈혈 5,000만 년 손실, PM2.5
  2.5 µg/m³당 IQ -0.40점, 수면 부족 손실액, 생물강화 50:1, 학교 급식
  7~35:1·출석률 +9%·임금 +0.81%, 자메이카 +0.75년·대학 진학률 +14%p,
  Corsi-Rosenthal 70%·56~91% 저감, 저소득국 정신질환 75% 미치료·질병
  부담 14% — 원출처를 직접 열어 확인하지 않았으므로 인용 시 원문 확인이
  필요하다.

## Sources

- WHO — Joint child malnutrition estimates (JME) (UNICEF-WHO-WB, 2024)
- Our World in Data — Malnutrition: Share of children who are stunted (2024)
- The Lancet / WHO — Advancing Early Childhood Development: from Science to Scale (2016)
- UNICEF — Nearly 19 million newborns at risk of brain damage every year due to iodine deficiency
- PMC9657725 — Association between Elevated Iodine Intake and IQ among School Children (2022)
- WHO — Anaemia Fact Sheet (2025)
- PMC12828442 — Global prevalence of iron deficiency anaemia among children aged 5–12 (2026)
- PMC11572473 — Quantifying the association between PM2.5 air pollution and IQ loss in children (2024)
- RAND Europe — Why sleep matters: the economic costs of insufficient sleep (RR1791)
- WHO — Investing in treatment for depression and anxiety leads to fourfold return (2016)
- WHO — Mental Health Gap Action Programme (mhGAP)
- WHO — mhGAP guideline for mental, neurological and substance use disorders (2023)
- Copenhagen Consensus 2008 — The Challenge of Hunger and Malnutrition
- Nutrition International — Investing in the future
- GiveWell — Salt Iodization Technical Review
- PMC7744483 — The Broader Economic Value of School Feeding Programs in LMICs (2020)
- NBER w29292 — Effect of the Jamaica Early Childhood Stimulation Intervention at Age 31
- ChemRxiv — Testing the Efficacy of the Corsi-Rosenthal Box Fan Filter in an Active Classroom (2022)
- UConn / EPA — Testing Shows the Power of DIY Air Filters (2023)
- OpenAQ — Platform Overview & GitHub Repository
- World Bank Open Data — Human Capital Index (HCI) & LAYS
