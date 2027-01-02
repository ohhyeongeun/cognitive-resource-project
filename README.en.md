[한국어](README.md) | English | [中文](README.zh.md)

[Developer quick start: run tests by project](CONTRIBUTING.md)

# Human Cognitive Resource Expansion Project 1: Removing Biological Bottlenecks

A research repository summarizing the evidence on cognitive losses from
early-childhood nutrition and micronutrient deficiencies, insufficient
sleep, fine particulate matter (PM2.5), and untreated mental illness,
along with high-efficiency interventions and open-source blueprints for
individuals and small teams.

## Key figures

- **150 million** — stunted children under age 5 (2024, 23.2%)
- **99%** — share of the population exposed above the WHO PM2.5 guideline
- **$1 trillion per year** — global economic loss from depressive and
  anxiety disorders
- **30:1** — benefit–cost ratio of salt iodization

## Contents

- `proposal.md` — full proposal: table of bottleneck factors,
  benefit–cost ratios by intervention, highest-priority low-cost
  interventions, three open-source blueprints, KPIs and trade-offs,
  sources
- `CognitiveModel.lean` — Lean 4 formalization: benefit–cost ratio (BCR)
  comparisons and intervention dominance, monotonicity of budget
  allocation

## Open-source blueprints

1. PM2.5 cognitive-risk alert tracker around schools (OpenAQ)
2. Offline early-childhood growth and micronutrient checker (WHO Anthro)
3. mhGAP-based mental-health screening kit for non-specialists

## Verification

Compiled and verified in a Lean 4 + Mathlib environment (no `sorry`).

```bash
lake env lean CognitiveModel.lean
```

Key figures were checked against the original publications. The
verification notes in `proposal.md` record, figure by figure, whether it was
confirmed, corrected or not found, and what the original says; figures whose
originals have not been opened yet are listed too.

## License

Apache-2.0
