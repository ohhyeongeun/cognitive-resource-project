[한국어](README.md) | [English](README.en.md) | [简体中文](README.zh.md)

# Human Cognitive Resource Expansion Project 2: Resolving Barriers in Foundational Education and Language

A research repository that compiles and cross-checks against primary sources the global learning poverty and language and connectivity gaps, effect sizes of evidence-based education interventions, offline open-source
models (Kolibri · Kiwix), and a small-team execution blueprint. It also includes a draft offline foundational reading and numeracy bundle starting with Bambara.

## Key Figures

- **70%** — Learning poverty among 10-year-olds in low- and middle-income countries (2022 estimate; 89% in sub-Saharan Africa)
- **About 273 million** — Out-of-school children and adolescents (2024, UN SDG Report 2026)
- **40%** — Share of the population not educated in a language they understand
- **2.2 billion** — Offline population (ITU 2025)
- **2%** — Share of trained teachers in Mali who said they were confident teaching in the local language (8% in Senegal)

## Contents

- `report.md` — Verified report: crisis indicators, effect sizes by intervention, offline models, execution
  blueprint, KPIs, risks, and pre-release checklist. Each figure marked ✅·✏️·⚠️
- `VERIFICATION.md` — Cross-check table of 24 figures against primary sources, reasons for corrections, what could not be verified, and source list
- `contrib/gap-analysis.md` — Evidence on Kolibri · Kiwix language gaps (Bambara · Wolof)
- `pack/` — Draft 0.1 of the offline foundational reading and numeracy bundle "Kalan" (Bambara)

## What Changed During Verification (Summary)

- The original digital TaRL effect size of d=1.867 was removed because it was a pre/post comparison without a control group (Morocco, 6 weeks) and
  cannot be placed alongside other randomized experiment figures.
- Kolibri's "97% re-enrollment rate" was removed because no source could be found.
- Sub-Saharan learning poverty of 86% was a 2019 figure, so it was distinguished from the 2022 figure of 89%, and the number of out-of-school children
  was corrected to the latest aggregate.
- The source for "6–8 years of mother-tongue education" was corrected to UIL · ADEA (2011) and IIEP.
- Reflected that GEEAP's 'Great Buys' number 3, and that merely providing inputs such as textbooks is
  classified as a 'bad investment'.

Details are in [`VERIFICATION.md`](VERIFICATION.md).

## Running the Offline Bundle

```bash
python3 pack/tools/build.py --check   # validate items
```

Opening `pack/app/index.html` in a browser runs it without the internet. The Bambara reading
content has not yet been reviewed by a native speaker. See [`pack/README.md`](pack/README.md) for details.

## License

Apache-2.0
