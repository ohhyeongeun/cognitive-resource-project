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
- **12–30:1** — benefit–cost ratio of salt iodization (6% and 3%
  discount rates)

## Major biological bottlenecks eroding cognitive potential

| Bottleneck factor | Scale of harm and prevalence | Cognitive and developmental impact | Main sources |
|---|---|---|---|
| Early-childhood stunting | 150 million (23.2%) | About 249 million children under age 5 in low- and middle-income countries at risk of developmental delay; estimated average adult income loss of about 25% | WHO·UNICEF·WB, Lancet |
| Iodine and iron deficiency | Anaemia: 50 million years lost | Iodine deficiency puts about 19 million newborns at risk of brain damage every year; iron-deficiency anaemia in 9.4% of children aged 5–12 | UNICEF, WHO, PMC12828442 |
| Air pollution (PM2.5) | 99% of the world population exposed above the guideline | Each 1 µg/m³ of PM2.5 is associated with a 0.27-point lower child full-scale IQ (95% CI 0.17–0.37). Six studies, high heterogeneity (I² > 88%) | PMC11572473 |
| Lead exposure | Children under 5 lost 765 million IQ points in 2019 (95% CI 443–1,098 million), 95.3% of them in low- and middle-income countries | Modelled from a blood lead–IQ function | [Larsen 2023](https://doi.org/10.1016/S2542-5196%2823%2900166-3) (abstract only) |
| Uncorrected vision | In a rural China trial, 15% of children who needed glasses wore them | Free glasses handed out in class raised mathematics scores by 0.11 SD (95% CI 0.01–0.21) | [Ma 2014](https://doi.org/10.1136/bmj.g5740) |
| Chronic sleep deprivation | $680 billion per year across 5 OECD countries | Losses of up to $411 billion per year in the United States (1.56–2.28% of GDP) and up to $138 billion in Japan (1.86–2.92%) | RAND Europe |
| Untreated mental illness | 75% untreated in low-income countries | Accounts for 14% of the global burden of disease; depression and anxiety cause absenteeism and reduced concentration at work | WHO mhGAP, WHO |

## Reported high-efficiency interventions and returns on investment

### Comparison of benefit–cost ratio (BCR) ranges by intervention

Reported benefits per $1 invested. **The studies use different discount
rates, benefit scopes and assumptions, so this table cannot rank the
interventions.** The ranges overlap, so the "allocate everything to the
higher BCR" theorem in `CognitiveModel.lean` should not be applied to these
values as they stand.

| Intervention | BCR | What drives the range |
|---|---|---|
| Biofortification (micronutrients) | 4–50:1 | Pessimistic and optimistic scenarios |
| School feeding (14 countries) | 7–35:1, about 17 overall | Differences between countries. Health and education benefits only; 3:1 with lower wage assumptions |
| Salt iodization | 12–30:1 | 6% and 3% discount rates |
| Scaling up depression treatment | 2.5–5.3:1 | Economic benefits only, and with the value of health |
| Scaling up anxiety treatment | 3.0–4.0:1 | Economic benefits only, and with the value of health |

Sources: [Horton et al. 2008](https://files.givewell.org/files/Nutrition/Horton%20Alderman%20Rivera.pdf),
[Verguet 2020](https://doi.org/10.3389/fpubh.2020.587046),
[Chisholm 2016](https://doi.org/10.1016/S2215-0366%2816%2930024-4).

### A leading low-cost intervention

**Salt iodization** — $0.05 per person per year · the effect depends
strongly on how deficient the area is

It blocks the single largest preventable cause of intellectual
disability. In regions with iodine-deficient soil, the salt distribution
network alone can reduce widespread cognitive loss
(Nutrition International). The often-quoted 13 points is an observational
gap (12.45) between **severely deficient** and sufficient areas of China; in
the same meta-analysis, supplementation during pregnancy recovered 8.7
points (Qian 2005, PMID 15734706, abstract only). For children with mild to
moderate deficiency, GiveWell's estimate is about 4 points.

### Long-term education and income effects

**Early childhood stimulation program (Jamaica model)** — +0.77 years of
schooling · +37% earnings at age 31

Stunted infants who received home-visit play stimulation had 43% higher
hourly wages and 37% higher earnings at age 31, more than the 25% earnings
gain measured at age 22. College enrolment was 14 percentage points higher,
but p = 0.10 after correction for multiple testing. This was a small trial
that followed 95 of its original 127 children, so the effect sizes may not
carry over to other settings
([Gertler 2021](https://doi.org/10.1596/1813-9450-9787)).

### Integrated school-level intervention

**School feeding programs** — a model that **assumes** attendance +9% and
future wages +0.81%

Human-capital returns are estimated at $180 billion against annual budgets
of $11 billion across 14 countries. That sum covers two sectors, health
($24 billion) and education ($156 billion). Social protection ($7 billion)
and local agriculture ($23 billion) are separate and not in the BCR. The 9%
and 0.81% are inputs taken from earlier studies, not results measured here
([Verguet 2020](https://doi.org/10.3389/fpubh.2020.587046)).

### Ready to apply immediately

**Classroom DIY air purification (Corsi-Rosenthal box)** — reduction of
70% or more in PM2.5 mass concentration

The combination of a box fan and MERV-13 filters reduced fine-particle
counts by 56–91% in a real classroom environment (ChemRxiv abstract, a
preprint). The study did not measure cognition, so it is not evidence of
higher IQ or test scores.

### Cutting off sources of lead

**Turmeric enforcement in Bangladesh** — market samples with detectable
lead fell from 47% to 0%

After a package of media coverage, trader education, rapid testing and
enforcement, detection fell from 47% in 2019 to 0% in 2021. Blood lead in
mill workers fell by a median of 30%, but only 15 people were measured and
there was no control group
([Forsyth 2023](https://doi.org/10.1016/j.envres.2023.116328), abstract only).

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

- Possible harm from excess intake: in an iodine-sufficient population of
  Portuguese children, those with urinary iodine of 250 µg/g or above had
  1.55 times the odds of a below-average IQ (95% CI 1.11–2.17). This is
  observational and does not establish cause, but deficiency should be
  checked before uniform supplementation (PMC9657725).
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
- Caution on PM2.5 extrapolation: -0.27 points per 1 µg/m³ pools six
  observational studies (4,860 children). Heterogeneity was high
  (I² > 88%) and mean exposure was 30.4 µg/m³, so it should not be applied
  directly to low-exposure areas or to an individual child's IQ.

## Verification notes

The figures in the 2026-12-17 version were checked again against their
sources on 2027-01-02. [`evidence/claims.csv`](evidence/claims.csv) lists
the source, depth of reading and verdict for each.

- **Corrected (major)**: "IQ -0.40 points per 2.5 µg/m³ of PM2.5" in the
  earlier version was not the meta-analysis result. It was the performance
  IQ value from one included study (Harris 2015), whose interval (-1.8 to
  1.0) includes zero. The pooled value rescaled to 2.5 µg/m³ is about -0.68.
- **Corrected**: the $180 billion for school feeding sums two sectors, not
  four.
- **Corrected**: +13 IQ points for iodine applies to severely deficient
  areas, not to all areas.
- **Added**: lower bounds and calculation conditions for the BCRs.
- **Earlier check kept (not reopened this time)**: stunting, 150.2 million
  and 23.2%; 99% exposed above the guideline.
- **Confirmed**: iodization at $0.05 per person; $1 trillion a year for
  depression and anxiety (the paper's global extrapolation is $1.15
  trillion); 50 million years for anaemia; $680 billion for insufficient
  sleep (upper bound across five countries); 14% and 75% for mental illness
  (current WHO wording); 9.4% for iron-deficiency anaemia.
- **Unverified**: 249 million at risk of developmental delay, the 25% adult
  income loss, and 19 million newborns at risk from iodine deficiency.
  Check the original texts before citing them.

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
