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
| Early-childhood stunting | 150 million (23.2%, 2024) | 249.4 million children under 5 in low- and middle-income countries (43%) exposed to stunting or extreme poverty and so at risk of poor development (2010 estimate); those children are estimated to forgo about a quarter of average adult income | WHO·UNICEF·WB, Lancet Glob Health, Lancet |
| Iodine and iron deficiency | 50 million years of healthy life lost to anaemia from all causes (2019) | Iodine deficiency puts about 19 million newborns at risk of brain damage every year; iron-deficiency anaemia in 9.4% of children aged 5–12 (95% CI 6.5–12.7) | UNICEF, WHO, PMC12828442 |
| Air pollution (PM2.5) | 99% of the world population exposed above the guideline | Each **1 µg/m³** increase in PM2.5 is associated with a 0.27-point decrease in children's Full-Scale IQ (95% CI -0.37 to -0.17) (WHO recommended guideline: 5 µg/m³) | PMC11572473 |
| Chronic sleep deprivation | More than $500 billion per year across 5 OECD countries | Losses of up to $411 billion per year in the United States (2.28% of GDP) and up to $138 billion in Japan (2.92%) | RAND Europe |
| Untreated mental illness | 75% untreated in many low-income countries | Mental, neurological and substance use disorders account for 14% of the global burden of disease | WHO mhGAP |

## High-efficiency interventions and returns on investment

### Comparison of benefit–cost ratio (BCR) ranges by intervention

Reported economic and human-capital benefits per $1 invested (simple
multiples; note that upper bounds, midpoints, and single point estimates
are mixed together). The biofortification and iodization ratios value one
DALY at $1,000, so they are not on the same footing as the school-feeding
and mental-health estimates, which monetize benefits directly.

| Intervention | BCR |
|---|---|
| Biofortification (micronutrients, optimistic scenario) | Up to 50:1 (4:1 in the pessimistic scenario) |
| Multisectoral analysis of school feeding (14 countries, upper bound) | 7–35:1 |
| Salt iodization (single estimate) | 30:1 |
| Scaling up treatment for depression and anxiety (WHO·Lancet) | 2.3–3.0:1 on economic benefits alone; 3.3–5.7:1 including the value of health |

Sources: Copenhagen Consensus 2008, PMC7744483, WHO (2016).

### Highest-priority low-cost intervention

**Salt iodization** — $0.05 per person per year · a gap of 6.9 to 10.2 IQ
points between iodine-deficient and iodine-replete children

It blocks the single largest preventable cause of intellectual
disability. In regions with iodine-deficient soil, the salt distribution
network alone can reduce widespread cognitive loss. The gap comes from a
meta-analysis of children aged 5 and under, converting effect sizes of
0.46 to 0.68 across four study designs into IQ points (PMC3705354). Its
authors note that most included studies were not randomized and had small
samples.

### Long-term education and income effects

**Early childhood stimulation program (Jamaica model)** — +0.77 years of
schooling · 43% higher wages at age 31

In a follow-up at age 31 of home-visit play stimulation for stunted
infants, years of schooling rose by 0.77 (control mean 10.69), any college
education by 14 percentage points, daily wages by 43% and monthly earnings
by 37% (NBER w29292). The original sample was 127 stunted children and 95
(75%) were traced at age 31, leaving 75 in the wage estimate. The text
describes the schooling effect as "three-fourths of a year" while Table 2
reports 0.77.

### Integrated school-level intervention

**School feeding programs** — $180 billion in human-capital returns
against an $11 billion budget across 14 countries

An analysis spanning health, education, social protection and local
agriculture estimates human-capital returns of $180 billion ($24 billion
from health and nutrition, $156 billion from education) against an annual
budget of $11 billion covering 190 million children in 14 countries
(PMC7744483). The +9% attendance and +0.81% future wages are not measured
results but **model input assumptions** the authors drew from earlier
reviews, and they note the BCR falls to as low as 3:1 under lower wage
assumptions.

### Ready to apply immediately

**Classroom DIY air purification (Corsi-Rosenthal box)** — particle
concentrations down 61% on average during class

In a study that placed box fans with MERV-13 filters in occupied
university classrooms, ultrafine, fine and coarse particles fell by 61% on
average by the end of class across 59 sessions, with noise of 46–55 dB;
the measurements cover a single university classroom (ACS ES&T Air, 2026,
doi:10.1021/acsestair.6c00143). Separately, a 2022 preprint reported
fine-particle counts down 56–91% and PM2.5 mass down over 70%; it had not
been peer reviewed when posted and its preprint page links no published
version (ChemRxiv). Whether the two are earlier and later versions of one
study could not be established. The abstracts and public pages that were
checked carry no cost comparison against commercial air purifiers; the
full texts of both papers were not opened.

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

- Adverse effects of excess intake: even in an iodine-sufficient
  population (1,965 school-age children in northern Portugal), children
  with a urinary iodine-to-creatinine ratio of 250 µg/g or above had 1.55
  times the odds of a below-average IQ (95% CI 1.11–2.17), so uniform
  supplementation should be avoided (PMC9657725). This is a single
  cross-sectional study and cannot be read causally.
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
- Reference period for sleep costs: the RAND Europe estimate was
  published in November 2016 and covers five OECD countries, so
  re-estimation with a recent cohort reflecting changes in remote work and
  screen exposure is needed.
- Uncertainty in the PM2.5 coefficient: the pooled -0.27 points per
  µg/m³ rests on six studies and 4,860 children with high heterogeneity
  (I² > 88%, Cochran's Q p < 0.05). The authors list single-reviewer
  screening and the small number of studies as limitations. Notably, one
  of the largest negative coefficients (-0.40) comes from the **minimally
  adjusted** model in Harris et al. (2015); in that paper's fully adjusted
  models the adverse PM2.5 associations disappeared or reversed, which the
  authors attribute to adjustment for maternal race and census-tract
  income. That paper also carries an erratum (PMC4590752,
  doi:10.1289/EHP5476). Particle composition and socioeconomic confounders
  must be recalibrated by region.

## Verification notes

The key figures were checked against web sources when this repository was
written (2026-12-17). On 2027-01-02 the items left marked "unverified" then
were checked against the original publications. The "result" column says
what the original says.

| Figure | Result | What the original says |
|---|---|---|
| Stunting in 150.2 million children, 23.2% (2024) | Confirmed | UNICEF-WHO-WB JME, 2025 edition |
| 99% of the world population above WHO air-quality guidelines | Confirmed | WHO announcement, April 2022 |
| Salt iodization 30:1 at $0.05 per person per year | Confirmed | Horton, Alderman and Rivera (2008), Tables 1–3. It assumes a 3% discount rate and $1,000 per DALY; at 6% the ratio is 12:1 |
| 50 million years of healthy life lost to anaemia | Corrected | WHO anaemia fact sheet. The figure is for 2019 and covers **anaemia from all causes** (dietary iron deficiency, thalassaemia and sickle cell trait, malaria), not iodine and iron deficiency alone |
| Iron-deficiency anaemia in 9.4% of children aged 5–12 | Confirmed | PMC12828442. 55 studies, 2.1 million children, 95% CI 6.5–12.7, I² = 99.6%. The WHO-criteria subgroup is 7.3% |
| $1 trillion a year from depression and anxiety | Confirmed | WHO press release, 2016 |
| 4:1 return on treating depression and anxiety | Corrected | The underlying paper (Chisholm et al. 2016, Lancet Psychiatry) reports 2.3–3.0:1 on economic benefits alone and 3.3–5.7:1 including the value of health. The "fourfold" figure is the WHO press release's summary |
| PM2.5 and children's IQ | **Error** | The pooled estimate in PMC11572473 is **-0.27 FSIQ points per 1 µg/m³** (95% CI -0.37 to -0.17). The -0.40 figure is a single study's coefficient (Harris 2015), and a minimally adjusted one at that. "-0.40 points per 2.5 µg/m³" got both the unit and the scope wrong, so the text has been fixed |
| $680 billion a year from insufficient sleep | **Not found** | This total does not appear in RAND's press release, summary or commentary. RAND puts the five-country total at "more than half a trillion dollars" and reports up to $411 billion for the US (2.28% of GDP) and up to $138 billion for Japan (2.92%). The text now follows RAND's own wording |
| Biofortification 50:1 | Confirmed | Horton et al. (2008), section 2.1.5. It converts $10 per DALY (optimistic) and $120 per DALY (pessimistic) from Meenakshi et al. (2007) at $1,000 per DALY; the pessimistic ratio is 4:1 |
| School feeding 7–35:1, $180 billion against $11 billion | Confirmed | PMC7744483, though the BCR falls to as low as 3:1 under lower wage assumptions |
| School feeding attendance +9%, wages +0.81% | Corrected | In Table 2 of the same paper both are **input assumptions** the authors took from earlier reviews, not measured results |
| Jamaica +0.75 years of schooling | Corrected | Table 2 of NBER w29292 gives 0.77 years, which the text describes as "three-fourths of a year". The +14 percentage points for college is confirmed. The sample is 127 stunted children with 95 traced at age 31 |
| Corsi-Rosenthal 70% and 56–91% | Corrected | Both come from a 2022 ChemRxiv preprint that had not been peer reviewed when posted, and whose preprint page links no published version. The text now also carries a separate peer-reviewed study (ACS ES&T Air, 2026: an average 61% reduction across 59 university class sessions). Whether the two are versions of one study could not be established |
| "About three times cheaper" than commercial purifiers | **Not found** | The abstracts, institutional pages and press release that were checked carry no cost comparison, so the sentence has been removed. The full texts of both papers were not opened, so a comparison inside them is not ruled out |
| 75% untreated in low-income countries, 14% of the burden of disease | Confirmed | The WHO mhGAP page gives both figures together, with the qualifier "75% in many low-income countries" |
| Excess iodine and IQ | Confirmed | PMC9657725. 1,965 children in northern Portugal; a urinary iodine-to-creatinine ratio of 250 µg/g or above carried 1.55 times the odds of a below-average IQ (95% CI 1.11–2.17). Cross-sectional |
| Iodization "average IQ up to +13 points in sufficient areas" | **Not found** | No source was found, so it has been replaced with the 6.9–10.2 IQ-point deficient-versus-replete gap from a meta-analysis of children aged 5 and under (PMC3705354) |

| 249 million children under 5 at risk of developmental delay | Corrected | Lu, Black and Richter (2016, Lancet Glob Health, doi:10.1016/S2214-109X(16)30266-2). The figure is a **2010** estimate: 249.4 million children under 5 across 141 countries (95% CI 209.3–292.6 million, prevalence 43%) exposed to stunting **or** extreme poverty. It does not measure developmental delay directly; the two risk factors stand in as proxies. The source is the Lancet Global Health paper, not the Lancet ECD series listed in the sources |
| About 25% adult income loss from stunting | Corrected | Richter et al. (2017, Lancet, doi:10.1016/S0140-6736(16)31698-1) says such children "are likely to forgo about a quarter of average adult income per year". It covers children at risk from stunting **and** poverty, not stunting alone. The 2007 Lancet paper in the same line of work (doi:10.1016/S0140-6736%2807%2960032-4) puts the figure at 19.8% for the same group (22.2% stunted only, 5.9% poor only, 30.1% both) |
| 19 million newborns a year at risk of brain damage from iodine deficiency | Confirmed | UNICEF press release (1 March 2018) and the UNICEF/GAIN report *Brighter futures: Protecting early brain development through salt iodization*. It equals 14% of births worldwide |

Every figure in these verification notes has now been checked against its
original.

## Sources

- WHO — Joint child malnutrition estimates (JME) (UNICEF-WHO-WB, 2024)
- Our World in Data — Malnutrition: Share of children who are stunted (2024)
- The Lancet / WHO — Advancing Early Childhood Development: from Science to Scale (2016)
- Lu, Black, Richter — Risk of poor development in young children in low-income and middle-income countries, Lancet Global Health (2016), doi:10.1016/S2214-109X(16)30266-2
- Richter et al. — Investing in the foundation of sustainable development, Lancet (2017), doi:10.1016/S0140-6736(16)31698-1
- Grantham-McGregor et al. — Developmental potential in the first 5 years for children in developing countries, Lancet (2007), doi:10.1016/S0140-6736(07)60032-4
- UNICEF / GAIN — Brighter futures: Protecting early brain development through salt iodization (2018)
- UNICEF — Nearly 19 million newborns at risk of brain damage every year due to iodine deficiency
- PMC9657725 — Association between Elevated Iodine Intake and IQ among School Children (2022)
- WHO — Anaemia Fact Sheet (2025)
- PMC12828442 — Global prevalence of iron deficiency anaemia among children aged 5–12 (2026)
- PMC11572473 — Quantifying the association between PM2.5 air pollution and IQ loss in children (2024), doi:10.1186/s12940-024-01122-x
- PMC4590752 — Harris et al., Prenatal and Childhood Traffic-Related Pollution Exposure and Childhood Cognition in the Project Viva Cohort (2015), doi:10.1289/ehp.1408803; erratum doi:10.1289/EHP5476
- PMC3705354 — Bougma et al., Iodine and Mental Development of Children 5 Years Old and Under (2013), doi:10.3390/nu5041384
- Chisholm et al., Scaling-up treatment of depression and anxiety: a global return on investment analysis, Lancet Psychiatry (2016), doi:10.1016/S2215-0366(16)30024-4
- ACS ES&T Air — Performance and Practical Considerations of Deploying Do-It-Yourself (DIY) Air Purifiers in Occupied Classrooms (2026), doi:10.1021/acsestair.6c00143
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
