# 인류 인지자원 확충 프로젝트 1: 생물학적 병목 제거

영유아 영양·미량영양소 결핍, 수면 부족, 초미세먼지(PM2.5), 미치료
정신질환의 인지 손실 근거와 고효율 개입, 개인·소팀용 오픈소스 청사진을
정리했다.

- **1.50억 명** — 5세 미만 발육부진 아동 (2024년, 23.2%)
- **99%** — WHO PM2.5 기준 초과 노출 인구
- **연 $1조** — 우울·불안 장애 글로벌 경제 손실
- **12~30:1** — 소금 요오드 강화 편익-비용비 (할인율 6%·3%)

## 인지 잠재력을 깎는 주요 생물학적 병목

| 병목 요인 | 피해 규모 및 유병률 | 인지·발달 영향 | 주요 출처 |
|---|---|---|---|
| 영유아 발육부진 | 1.50억 명 (23.2%) | 중저소득국 5세 미만 약 2.49억 명 발달 지연 위험, 성인 평균 소득 약 25% 손실 추정 | WHO·UNICEF·WB, Lancet |
| 요오드·철분 결핍 | 빈혈 5,000만 년 손실 | 요오드 결핍으로 매년 신생아 약 1,900만 명 뇌손상 위험; 5~12세 철결핍성 빈혈 9.4% | UNICEF, WHO, PMC12828442 |
| 대기오염 (PM2.5) | 세계 인구 99% 초과 노출 | PM2.5 1 µg/m³ 상승당 아동 전체지능(FSIQ) -0.27점(95% CI -0.37~-0.17)의 연관. 6개 연구, 이질성 큼(I² > 88%) | PMC11572473 |
| 납 노출 | 5세 미만 아동이 2019년 한 해 IQ 7억 6,500만 점 손실(95% CI 4.43억~10.98억), 95.3%가 중저소득국 | 혈중 납-IQ 함수로 추정한 모형값 | [Larsen 2023](https://doi.org/10.1016/S2542-5196%2823%2900166-3) (초록만 확인) |
| 시력 미교정 | 중국 농촌 시험에서 안경이 필요한 아동 중 착용자 15% | 교실에서 안경을 무료로 주자 수학 점수 +0.11 SD(95% CI 0.01~0.21) | [Ma 2014](https://doi.org/10.1136/bmj.g5740) |
| 만성 수면 부족 | OECD 5개국 연 $6,800억 | 미국 연 최대 $4,110억(GDP 1.56~2.28%), 일본 최대 $1,380억(1.86~2.92%) 손실 | RAND Europe |
| 미치료 정신질환 | 저소득국 75% 미치료 | 전 세계 질병 부담의 14% 차지, 우울·불안으로 결근 및 업무 집중력 저하 유발 | WHO mhGAP, WHO |

## 보고된 고효율 개입과 투자수익률

### 개입별 편익-비용비(BCR) 범위 비교

$1 투자 시 보고된 편익이다. **연구마다 할인율, 편익의 범위, 가정이 달라
이 표로 개입의 순위를 매길 수 없다.** 범위가 서로 겹치므로
`CognitiveModel.lean`의 "BCR이 높은 쪽에 전액 배분" 정리를 이 값에 그대로
적용해서도 안 된다.

| 개입 | BCR | 범위가 갈리는 이유 |
|---|---|---|
| 생물강화(미량영양소) | 4~50:1 | 비관·낙관 시나리오 |
| 학교 급식 (14개국) | 7~35:1, 평균 약 17 | 국가별 차이. 보건·교육 편익만 포함하며, 임금 가정을 낮추면 3:1 |
| 소금 요오드 강화 | 12~30:1 | 할인율 6%·3% |
| 우울증 치료 확대 | 2.5~5.3:1 | 경제 편익만·건강 가치 포함 |
| 불안장애 치료 확대 | 3.0~4.0:1 | 경제 편익만·건강 가치 포함 |

출처: [Horton 외 2008](https://files.givewell.org/files/Nutrition/Horton%20Alderman%20Rivera.pdf),
[Verguet 2020](https://doi.org/10.3389/fpubh.2020.587046),
[Chisholm 2016](https://doi.org/10.1016/S2215-0366%2816%2930024-4).

### 대표적 저비용 개입

**소금 요오드 강화** — 연 $0.05/인 · 효과는 결핍 정도에 따라
크게 다름

예방 가능한 지적장애의 최대 단일 원인을 차단한다. 토양 요오드 결핍
지역에서는 소금 유통망만으로 광범위한 인지 손실을 줄일 수 있다
(Nutrition International). 흔히 인용되는 약 13점은 중국의 **심각한 결핍
지역**과 충분 지역을 비교한 관찰값(12.45점)이며, 같은 메타분석에서 임신기
보충의 효과는 8.7점이었다(Qian 2005, PMID 15734706, 초록만 확인).
경증~중등도 결핍 아동에 대해 GiveWell은 약 4점으로 추정한다.

### 장기 교육·소득 효과

**조기 아동 자극 프로그램 (자메이카 모델)** — 학업 연수 +0.77년 ·
31세 소득 +37%

발육부진 유아 대상 가정방문 놀이 자극을 31세까지 추적한 결과 시간당
임금은 43%, 소득은 37% 높아 22세 시점의 소득 증가율(25%)을 웃돌았다.
대학 진학률은 14%p 높았지만 다중검정을 보정하면 p = 0.10이다. 원표본
127명 중 95명만 추적한 소규모 시험이므로 효과 크기를 그대로 다른 지역에
적용하기 어렵다
([Gertler 2021](https://doi.org/10.1596/1813-9450-9787)).

### 학교 단위 통합 개입

**학교 급식 프로그램** — 출석률 +9%·미래 임금 +0.81%를 **가정한** 모형

14개국 연간 예산 $110억 대비 인적자본 수익은 $1,800억으로 추정된다. 이
금액은 보건($240억)과 교육($1,560억) 두 부문의 합이다. 사회보호($70억)와
지역농업($230억) 편익은 별도이며 BCR에 들어가지 않는다. 9%와 0.81%는 이
연구가 측정한 결과가 아니라 선행연구에서 가져온 입력값이다
([Verguet 2020](https://doi.org/10.3389/fpubh.2020.587046)).

### 즉시 적용 가능

**교실형 DIY 공기정화 (Corsi-Rosenthal 박스)** — PM2.5 질량농도 70%
이상 저감

박스팬과 MERV-13 필터 조합이 실제 교실 환경에서 미세입자 개수를
56~91% 줄였다(ChemRxiv 초록, 동료심사 전 원고). 이 연구는 인지 성과를
재지 않았으므로 IQ나 성적 향상의 근거로 쓸 수 없다.

### 납 노출원 차단

**방글라데시 강황 납 단속** — 시장 시료의 납 검출률 47% → 0%

언론 공개, 상인 교육, 신속 검사와 단속을 묶은 개입 뒤 2019년 47%이던
검출률이 2021년 0%가 되었다. 가공소 노동자의 혈중 납은 중앙값 기준 30%
줄었으나 15명만 측정했고 대조군이 없다
([Forsyth 2023](https://doi.org/10.1016/j.envres.2023.116328), 초록만 확인).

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

- 과잉 섭취 가능성: 요오드가 적정한 포르투갈 아동 집단에서 요중 요오드
  250 µg/g 이상인 아동은 평균 미만 IQ일 오즈가 1.55배(95% CI 1.11~2.17)
  였다. 관찰연구라 인과는 단정할 수 없지만, 일률적 보충보다 결핍 여부를
  먼저 확인해야 한다 (PMC9657725).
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
- PM2.5 외삽 주의: -0.27점/1 µg/m³는 관찰연구 6건(4,860명)의 통합값이다.
  연구 간 이질성이 크고(I² > 88%) 평균 농도가 30.4 µg/m³였으므로, 저농도
  지역이나 개인의 IQ 예측에 그대로 적용하면 안 된다.

## 검증 노트

2026-12-17 작성본의 수치를 2027-01-02에 다시 원문과 대조했다. 항목별
출처, 확인 깊이, 판정은 [`evidence/claims.csv`](evidence/claims.csv)에 있다.

- **정정(중요)**: 이전 판의 "PM2.5 2.5 µg/m³당 IQ -0.40점"은 메타분석
  결과가 아니었다. 포함 연구 하나(Harris 2015)의 동작성 지능 값이고
  신뢰구간(-1.8~1.0)이 0을 포함한다. 통합값을 2.5 µg/m³로 환산하면 약
  -0.68점이다.
- **정정**: 학교 급식 $1,800억은 4개 부문이 아닌 2개 부문의 합이다.
- **정정**: 요오드 +13점은 모든 지역이 아닌 심각한 결핍 지역의 비교값이다.
- **보완**: BCR에 하한과 산정 조건을 함께 적었다.
- **이전 확인 유지(이번에 다시 열지 않음)**: 발육부진 1.502억 명·23.2%,
  99% 초과 노출.
- **확인됨**: 요오드 비용 $0.05/인, 우울·불안 연 $1조(원문의 세계 외삽값 $1.15조), 빈혈 5,000만 년,
  수면 부족 $6,800억(5개국 합계의 상한), 정신질환 14%·75%(WHO 현행 문구),
  철결핍성 빈혈 9.4%.
- **미검증**: 발달 지연 위험 2.49억 명, 성인 소득 25% 손실, 요오드 결핍
  신생아 1,900만 명. 인용 전에 원문 확인이 필요하다.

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
- PMC4172821 — Effect of providing free glasses on children's educational outcomes in China (2014)
- Larsen & Sánchez-Triana — Global health burden and cost of lead exposure in children and adults (2023)
- Forsyth et al. — Food safety policy enforcement ... lead chromate adulteration in turmeric across Bangladesh (2023)
- Qian et al. — The effects of iodine on intelligence in children: a meta-analysis of studies conducted in China (2005)
- NBER w29292 — Effect of the Jamaica Early Childhood Stimulation Intervention at Age 31
- ChemRxiv — Testing the Efficacy of the Corsi-Rosenthal Box Fan Filter in an Active Classroom (2022)
- UConn / EPA — Testing Shows the Power of DIY Air Filters (2023)
- OpenAQ — Platform Overview & GitHub Repository
- World Bank Open Data — Human Capital Index (HCI) & LAYS
