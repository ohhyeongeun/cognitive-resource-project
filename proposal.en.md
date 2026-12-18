[한국어](proposal.md) | English

# Human Cognitive Resource Expansion Project 1: Removing Biological Bottlenecks

This document summarizes the evidence on cognitive losses from
early-childhood nutrition and micronutrient deficiencies, insufficient
sleep, fine particulate matter (PM2.5), and untreated mental illness,
along with high-efficiency interventions and open-source blueprints for
individuals and small teams.

- **150 million** — stunted children under age 5 (2024, 23.2%)
- **99%** — share of the population exposed above the WHO PM2.5 guideline
- **$1 trillion per year** — global economic loss from depressive and
  anxiety disorders
- **30:1** — benefit–cost ratio of salt iodization

## Major biological bottlenecks eroding cognitive potential

| Bottleneck factor | Scale of harm and prevalence | Cognitive and developmental impact | Main sources |
|---|---|---|---|
| Early-childhood stunting | 150 million (23.2%) | About 249 million children under age 5 in low- and middle-income countries at risk of developmental delay; estimated average adult income loss of about 25% | WHO·UNICEF·WB, Lancet |
| Iodine and iron deficiency | Anaemia: 50 million years lost | Iodine deficiency puts about 19 million newborns at risk of brain damage every year; iron-deficiency anaemia in 9.4% of children aged 5–12 | UNICEF, WHO, PMC12828442 |
| Air pollution (PM2.5) | 99% of the world population exposed above the guideline | A 2.5 µg/m³ increase in PM2.5 is associated with an average decrease of 0.40 points in child IQ (WHO recommended guideline: 5 µg/m³) | PMC11572473 |
| Chronic sleep deprivation | $680 billion per year across 5 OECD countries | Losses of up to $411 billion per year in the United States (1.56–2.28% of GDP) and up to $138 billion in Japan (1.86–2.92%) | RAND Europe |
| Untreated mental illness | 75% untreated in low-income countries | Accounts for 14% of the global burden of disease; depression and anxiety cause absenteeism and reduced concentration at work | WHO mhGAP, WHO |

## Verified high-efficiency interventions and returns on investment

### Comparison of benefit–cost ratio (BCR) ranges by intervention

Reported economic and human-capital benefits per $1 invested (simple
multiples; note that upper bounds, midpoints, and single point estimates
are mixed together)

| Intervention | BCR |
|---|---|
| Biofortification (micronutrients, optimistic scenario) | Up to 50:1 |
| Multisectoral analysis of school feeding (14 countries, upper bound) | 7–35:1 |
| Salt iodization (single estimate) | 30:1 |
| Scaling up treatment for depression and anxiety (WHO·Lancet) | 4:1 |

Sources: Copenhagen Consensus 2008, PMC7744483, WHO (2016).

### Highest-priority low-cost intervention

**Salt iodization** — $0.05 per person per year · average IQ up to
+13 points in iodine-sufficient areas

It blocks the single largest preventable cause of intellectual
disability. In regions with iodine-deficient soil, the salt distribution
network alone can reduce widespread cognitive loss
(Nutrition International).

### Long-term education and income effects

**Early childhood stimulation program (Jamaica model)** — +0.75 years of
schooling · confirmed increase in adult income

In a follow-up at age 31 of home-visit play stimulation for stunted
infants, college enrollment rose by 14 percentage points, and long-term
returns exceeded the rate of income increase measured at age 22 (25%)
(NBER w29292).

### Integrated school-level intervention

**School feeding programs** — attendance +9% · future wages +0.81%

Summing benefits across four sectors — health, education, social
protection, and local agriculture — human-capital returns reach
$180 billion against an annual budget of $11 billion across 14 countries
(PMC7744483).

### Ready to apply immediately

**Classroom DIY air purification (Corsi-Rosenthal box)** — reduction of
70% or more in PM2.5 mass concentration

The combination of a box fan and MERV-13 filters reduced fine-particle
counts by 56–91% in a real classroom environment, showing performance
similar to commercial air purifiers costing about three times as much
(ChemRxiv, UConn·EPA).

## Open-source blueprints for individuals and small teams to start

### PM2.5 cognitive-risk alert tracker around schools

Collect air quality near schools using the OpenAQ REST API and the
openaq-python SDK, and build a lightweight dashboard that, when the WHO
recommendation (5 µg/m³) is exceeded, provides guidance on classroom
ventilation and DIY filter operation and visualizes cumulative exposure.

### Offline early-childhood growth and micronutrient checker

Port the height-for-age (HAZ < -2 SD) calculation logic of the WHO
Anthro Survey Analyser into a mobile-friendly offline web app, helping
community health workers record growth delay and gaps in iron and iodine
intake.

### mhGAP-based mental-health screening kit for non-specialists

Implement the WHO mhGAP guideline (2023) as multilingual static
checklists and a tool for mapping local counseling services and clinics,
lowering the barrier to initial screening in settings where specialists
are scarce.

## Key performance indicators (KPIs) and implementation trade-offs

### Measurement indicators (KPIs)

- Learning-adjusted years of schooling (LAYS): track cognitive output by
  multiplying years of enrollment by the ratio of international academic
  achievement (World Bank).
- Nutrition and air-exposure indicators: stunting rate among children
  under age 5 (SDG 2.2.1), daily average indoor PM2.5 concentration in
  classrooms (target: 5 µg/m³ or below).
- Mental-health and sleep indicators: treatment linkage rate for
  moderate-or-above depression and anxiety, improvement rate in
  absenteeism and presenteeism.

### Trade-offs and obstacles

- Adverse effects of excess intake: even in iodine-sufficient
  populations, the risk of IQ decline increases when urinary iodine is
  250 µg/g or above, so uniform supplementation should be avoided
  (PMC9657725).
- Reliability of field measurement: rapid test kits (RTKs) for salt
  iodine have low quantitative precision and require regular laboratory
  calibration (GiveWell).
- Non-biological gaps and stigma: removing biological bottlenecks alone
  cannot readily resolve income and education-infrastructure gaps or the
  stigma surrounding mental illness.

## Limitations of the research methodology and follow-up verification tasks

- Limits of causal estimates for iodization: according to a GiveWell
  review, many country-level before-and-after studies of salt iodization
  have no randomized control group, so external factors such as dietary
  change may be confounded.
- Reference period for sleep costs: the RAND Europe estimate of economic
  loss ($680 billion) is based on a 2015–2016 survey of five OECD
  countries, so re-estimation with a recent cohort reflecting changes in
  remote work and screen exposure is needed.
- Caution on PM2.5 extrapolation: the child IQ decline coefficient
  (-0.40 points per 2.5 µg/m³) is a meta-analysis result based on a
  minimally adjusted model, so indoor and outdoor particle composition
  and socioeconomic confounders must be recalibrated by region.

## Verification notes

At the time this repository was written (2026-12-17), the key figures
were checked against web sources.

- **Verified**: stunting in 150.2 million children, 23.2% (2024,
  UNICEF-WHO-WB JME 2025 edition — confirmed on the WHO page).
- **Verified**: 99% of the world population breathes air exceeding WHO
  air-quality guidelines (WHO announcement, April 2022; tightened 2021
  guidelines).
- **Verified**: salt iodization BCR of about 30:1, cost of $0.05 per
  person per year (Copenhagen Consensus 2008, Horton et al.; later
  literature cites the same figures).
- **Unverified**: $1 trillion annual loss from depression and anxiety,
  50 million years lost to anaemia, IQ -0.40 points per 2.5 µg/m³ of
  PM2.5, sleep-deprivation losses, biofortification 50:1, school feeding
  7–35:1 · attendance +9% · wages +0.81%, Jamaica +0.75 years · college
  enrollment +14 percentage points, Corsi-Rosenthal reductions of 70% ·
  56–91%, 75% of mental illness untreated in low-income countries · 14%
  of the burden of disease — the original sources were not opened
  directly to verify these, so the original texts must be checked when
  citing them.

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
