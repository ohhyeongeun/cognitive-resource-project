---
title: "Can We Estimate the Compute Requirements of Superintelligence?"
subtitle: "An Audit of Hardware, Electricity, and Costs, with a Test Design for Capability Thresholds"
lang: en-US
author: |
  Hyeon-Geun Oh\
  Department of Land Management, College of Humanities and Social Sciences,\
  Cheongju University, Cheongju, Republic of Korea\
  ORCID: 0009-0007-6327-2520
date: "December 24, 2026. Working paper, not peer reviewed."
---

# Abstract

A GPU count for superintelligence is not identifiable without evidence linking compute to task performance. It is possible, however, to infer the throughput, power, and facility capacity implied by a proposed hardware count. This paper audits four figures: 3.12 million Blackwell GPUs, 52 facilities rated at 100 MW, 18.5 million RTX 5090 cards, and 65 million 30 TB SSDs. A fleet of 390,000 eight-GPU DGX B200 systems has a nominal dense FP8 peak of 1.404 × 10²² FLOP/s; at an assumed effective throughput of 40% of peak, it delivers 5.616 × 10²¹ FLOP/s. At the manufacturer’s maximum server power and a power usage effectiveness (PUE) of 1.20, modeled facility load is 6.6924 GW. With a site-wide grid limit of 100 MW, at least 67 sites are needed before external IT loads and reserves. A full-year extrapolation of two published rental prices gives USD 210.2–393.0 billion. The self-build base case is USD 224.1 billion in initial hardware and construction costs and USD 55.2 billion per year for annualized capital and electricity. These are conditional subtotals, not quotes. We propose a test for distinguishing genuine changes in capability from thresholds induced by scoring. The model does not estimate the minimum compute for superintelligence or its arrival date, and makes no claim about consciousness. From a deliberately low hypothetical start of 100,000 units, conditional same-task compute crossings span 2031–2037; restarting from a published estimate of the largest 2026 data center moves them to 2027–2031. The date of alignment cannot be inferred from either.

**Keywords:** superintelligence, compute scaling, FP8, data centers, sensitivity analysis, emergent abilities

# 1. Research questions and scope

We ask whether the proposed equipment counts, electrical load, and storage capacity are mutually consistent, and how an engineering budget could be linked to an actual capability test. The analysis concerns public hardware specifications and hypothetical workloads, not the conduct of any named company or individual. A private discussion motivated the questions; identifying details and quotations are not reproduced.

Rather than treating superintelligence as an IQ score or a claim about consciousness, we specify what could be observed: accuracy on new tasks, transfer to unfamiliar domains, consistency over long tasks, and the ability to stop safely when a task fails. Each measure should be evaluated separately against human experts under comparable tool access and time budgets. No such capability test has been conducted here, so throughput is not interpreted as evidence of capability.

# 2. Method: separate resource requirements from the capability hypothesis

## 2.1 Training, inference, and physical bottlenecks

Training is represented by total work $F_{train}$ in FLOP, while inference is represented by a required service rate $R$ in FLOP/s. Let $q$ denote per-server peak throughput, $n$ the number of servers, and $\eta$ the fraction of peak delivered as useful work. Then $R_{eff}=nq\eta$. If $\eta$ is sustained, estimated training duration is $F_{train}/R_{eff}$. In practice, model placement, communication, and restarts can invalidate that extrapolation. Empirical compute-optimal scaling studies of dense language models also treat the allocation of compute between model size and training data as a separate problem.[^hoffmann]

For inference, given per-task work $f_i$ and arrival rate $\lambda_i$, a first estimate is $R=\sum_i\lambda_i f_i$. Burst traffic and response-time targets impose additional constraints. Increasing the number of parallel sessions need not increase the speed of an individual session. Aggregate throughput across sites does not imply that a geographically distributed cluster will accelerate a single request proportionally.

Device memory must separately accommodate weights, activations, and the key-value cache. Concurrent bandwidth and synchronization time impose additional feasibility checks. For a kernel of arithmetic intensity $I$ (FLOP/byte), with memory bandwidth $B$ (byte/s), $\min(q,IB)$ is a simple upper bound, not an estimate of network contention, failure, or checkpointing. SSD capacity, accelerator memory, and memory bandwidth are not interchangeable.

## 2.2 Hardware reference and counting rule

An eight-GPU DGX B200 has 1,440 GB of aggregate HBM. In NVIDIA’s specification, 72 PFLOP/s is the sparse FP8 peak; the dense rate is half that, or 36 PFLOP/s. Maximum system power is approximately 14.3 kW.[^dgx] That number refers to a complete server, not one accelerator or a measured workload average.

$$
n=\lceil N_{GPU}/8\rceil,\qquad P_{site,total}=n\,p_{server}\,\mathrm{PUE}.
$$

PUE is total facility power divided by IT power. This model puts only server power in the IT term and leaves external storage, network equipment, and provision for redundancy outside the calculation. At a site capped at 100 MW of total facility power, the integer number of systems it can hold is $\lfloor 100{,}000\,\mathrm{kW}/(p_{server}\,\mathrm{PUE})\rfloor$. A 100 MW IT rating, as distinct from a grid limit, changes the result.

# 3. Results

## 3.1 Consistency of B200, power, and site counts

A fleet of 3.12 million B200 accelerators comprises 390,000 DGX systems. It draws 5.577 GW at maximum server power, or 6.6924 GW with PUE 1.20. A 100 MW site accommodates at most 5,827 systems, so the fleet requires at least 67 sites. With 52 sites, the average would be 128.7 MW per site. If limited to those 52 sites, PUE 1.20 implies average server consumption of at most roughly 11.11 kW before other IT loads or reserves. The original site count does not fit the maximum-power case, but lower measured average draws could change the answer. Sustaining 6.6924 GW for a full year consumes 58.63 TWh, about 14.1% of the IEA’s 415 TWh estimate for all data centers globally in 2024.[^iea] This is a scale comparison across different periods and scopes, not a projection of global market share.

**Table 1. Sensitivity at a fixed effective FP8 target of 5.616 × 10²¹ FLOP/s.** Server power is 14.3 kW and each site has a 100 MW total facility limit. The target is derived from the reference configuration, not an estimate of a capability threshold. The values of $\eta$ are not measured.

| Effective fraction | PUE | B200 GPUs | Facility power (GW) | Sites |
|:--|--:|--:|--:|--:|
| 25% | 1.20 | 4,992,000 | 10.708 | 108 |
| 40% | 1.10 | 3,120,000 | 6.135 | 62 |
| 40% | 1.20 | 3,120,000 | 6.692 | 67 |
| 40% | 1.35 | 3,120,000 | 7.529 | 76 |
| 60% | 1.20 | 2,080,000 | 4.462 | 45 |

Conversely, at fixed fleet size, effective throughput ranges from 3.510 × 10²¹ to 8.424 × 10²¹ FLOP/s as $\eta$ varies from 25% to 60%. At fixed reference throughput, the accelerator count instead ranges from 2.08 to 4.992 million. These scenarios vary effectiveness independently of power rather than claiming that the two are uncorrelated in real operation.

## 3.2 Precision, consumer GPUs, storage, and miniaturization

**FP32 comparison.** For the eight-GPU HGX B200, NVIDIA lists a nominal FP32 peak of 600 TFLOP/s (0.6 PFLOP/s), a factor of 60 below dense FP8 at 36 PFLOP/s.[^hgx] Holding useful throughput as a fraction of peak equal, and assuming equivalent task accuracy and work, this gives 187.2 million B200s, the same order of magnitude as the proposed 200 million. Those are strong assumptions. Replacing conventional FP32 throughput with TF32 Tensor Core performance is not a like-for-like comparison.

**RTX 5090.** At the manufacturer’s total graphics power of 575 W per card, 18.5 million RTX 5090s draw 10.6375 GW for cards alone.[^rtx] Six plants supplying a net 1 GW each would not meet that design point. With six plants and all cards drawing 575 W, each needs to deliver at least about 1.773 GW on average even before host and cooling loads. An asserted hardware total of KRW 75 trillion implies roughly KRW 4.05 million per card, not an observed unit price. Workload equivalence to the B200 case was not benchmarked.

**Storage and miniaturization.** Sixty-five million drives at 30 TB nominal yield 1.95 EB in decimal units before redundancy, spare capacity, or losses. A cube 25 cm on a side has a volume of 15.625 L. Volume alone says nothing about whether it could replace this computing and storage system. A test would require explicit storage density, bandwidth, power, power delivery, and achievable heat flux.

# 4. Cost model using publicly documented contemporary prices

This section prices the hypothetical 3.12 million-unit fleet; no operator is assumed able to deliver that many GPUs concurrently. Results are denominated in USD; KRW figures use an illustrative 1,450 KRW/USD exchange rate, not a measured spot rate.

## 4.1 Renting: one training run versus sustained service

As accessed on December 24, 2026, Lambda lists USD 7.69 per GPU-hour for an eight-GPU B200 instance, or USD 61.52 per instance-hour; CoreWeave lists USD 115.04 per hour for its on-demand eight-GPU HGX B200 instance.[^lambda][^coreweave] Hardware configurations, regions, and contracts may differ. Spot pricing, volume discounts, and simultaneous allocation at this scale are not assumed. List prices are also volatile: the CoreWeave rate was USD 68.80 until it was raised by about 67% on December 1, 2026.[^cwchange] At the earlier rate, the 365-day figure below would be USD 235.0 billion rather than USD 393.0 billion, so the upper end of the range is a snapshot and not a stable market level.

$$
K_{rent}=n r H + K_{storage}+K_{transfer}+K_{support}.
$$

Here $n$ is the number of eight-GPU instances, $r$ the hourly rate for each, and $H$ billed hours. Additional service, storage, or transfer charges are excluded from the table absent contract terms; included items must not be counted twice. Electricity is not added separately to rented compute.

**Table 2. Two published on-demand prices extrapolated to 390,000 instances billed continuously.**

| Price source | USD/8-GPU hour | 90 days (USD bn) | 365 days (USD bn) | 365 days (KRW tn) |
|:--|--:|--:|--:|--:|
| Lambda B200 | 61.52 | 51.82 | 210.18 | 304.8 |
| CoreWeave HGX B200 | 115.04 | 96.91 | 393.02 | 569.9 |

For one training job, modeled billed time is $H_{train}=F_{train}/(3600nq\eta)$. A hypothetical $10^{28}$ FLOP job at the reference throughput takes about 495 hours and costs roughly USD 11.9–22.2 billion at the listed rates. This budget is illustrative, not a proposed threshold. Restarts, hyperparameter exploration, preprocessing and ongoing inference must be budgeted separately; applying a small-run utilization measurement to a very large cluster may substantially understate cost.

## 4.2 Self-build: capital and electricity

In 2025 a University of Strathclyde award notice lists GBP 281,446.96 excluding VAT in section V.2.4 for supplying and installing one eight-GPU DGX B200.[^award] At an illustrative 1.28 USD/GBP it is roughly USD 360,000. That transaction includes associated components, software, and services; it is not a contemporary bulk quote. We use USD 300,000, 360,000, and 500,000 per server as sensitivity inputs. Turner & Townsend’s 2026 US benchmark for advanced AI-specific facility construction is USD 14–16 per IT watt.[^build] We apply it to 5,577 MW of modeled IT power, not 6,692.4 MW of grid load. Land, off-site grid upgrades, certain professional services, additional storage or network hardware, and generation are outside the partial subtotal.

The reference energy price is USD 0.0916/kWh, the US industrial average retail revenue per kWh in October 2026 from the EIA.[^eia] This is not a mega-project power purchase agreement or a Korean rate. The average facility draw is 65%, 80%, or 100% of design load, with PUE 1.20 held fixed. The load fraction $u$ is independent of throughput effectiveness $\eta$ in this sensitivity exercise.

$$
K_0=n k_{server}+P_{IT,MW}k_{site,MW},\qquad
K_{electric}=P_{facility,kW}\,u\,(8760\,\mathrm{h})\,p_e.
$$

The capital-recovery factor is $a(i,L)=i/[1-(1+i)^{-L}]$. We assume a four-year server life, a 20-year facility life, an 8% discount rate, and zero residual value. The annualized subtotal is $a(i,4)K_{server}+a(i,20)K_{site}+K_{electric}$. It excludes unresolved maintenance, staffing, insurance, taxes, connectivity, cooling water, demand charges and interconnection costs. Initial capital and its annualized equivalent are not added together.

**Table 3. Self-build sensitivities.** Low, base, and high are illustrative combinations, not confidence bounds or price projections.

| Input or outcome | Low | Base | High |
|:--|--:|--:|--:|
| USD thousand per server | 300 | 360 | 500 |
| USD million per IT MW | 14 | 15 | 16 |
| Average-to-design power | 65% | 80% | 100% |
| Electricity (USD/kWh) | 0.0600 | 0.0916 | 0.1300 |
| Initial hardware and construction (USD bn) | 195.08 | 224.06 | 284.23 |
| Annual electricity (TWh) | 38.11 | 46.90 | 58.63 |
| Annual electricity cost (USD bn) | 2.29 | 4.30 | 7.62 |
| Annualized capital and electricity (USD bn) | 45.56 | 55.21 | 75.58 |

The reference case implies about KRW 325 trillion upfront and KRW 80 trillion per year for the annualized subtotal. Neither is a total cost of ownership or evidence of procurement feasibility. The rent-versus-build decision would require comparable quotes for network, rack density, availability and term, plus an explicit treatment of failures, replacement, delivery lead times, and supply risk.

# 5. Testing the capability-threshold hypothesis

The water phase-change analogy motivates three competing statistical descriptions: smooth improvement with log compute, a smooth sigmoid with a task- and family-specific center and slope, and a model allowing a change in slope or level at an unknown point. A midpoint is a parameter of a specified evaluation, not an absolute measure of intelligence. Empirical reports of emergent abilities coexist with findings that discontinuous scoring can create the appearance of emergence.[^wei][^schaeffer]

A test should (1) use binary correctness and continuous error or partial credit on the same tasks; (2) record training FLOP, data composition, inference budget and tool access separately within each model family; (3) hold out entire model families and new task groups separately when assessing preregistered prediction metrics; (4) characterize uncertainty by resampling task groups; and (5) set the human comparison protocol in advance and report latency, cost, failures, and contamination risk. If change-point models do not repeatedly improve prediction on held-out continuous measures, the universal-threshold hypothesis should be withheld. Observational data do not isolate the causal effect of compute alone.

# 6. Development scenarios: compute equivalence and alignment are separate

## 6.1 When might the throughput reference be reached?

For an explicitly hypothetical baseline, assume a system equivalent to 100,000 B200s on a specified workload at the end of 2026. NVIDIA's 2024 announcement of a 100,000-Hopper cluster is evidence about past cluster scale, not a measurement of this 2026 baseline or Hopper-to-B200 equivalence.[^cluster] The baseline is deliberately low; published estimates of the largest current site are several times higher, and Table 5 tests what follows from using one of them. The target is the same-workload effective throughput of 3.12 million B200s, not a proposed threshold for superintelligence. It is 31.2 times the illustrative starting point.

Let $g_H$ denote the annual growth factor of useful deployed hardware throughput, including fleet size, device performance and systems utilization. Let $g_A$ separately denote the annual factor by which algorithmic improvements reduce compute for the same task at the same quality, not an expansion in the range of abilities. After $t$ years, the hardware equivalent is $100{,}000(g_H)^t$, and same-task equivalent work is $100{,}000(g_Hg_A)^t$. We report the first integer year at or above 3.12 million equivalents. Improvements should not enter both factors.

**Table 4. Conditional years of reaching the compute reference.** Rates are scenario parameters, not estimated growth rates, prediction intervals, or probabilities. Power, networking and supply constraints are assumed not to bind.

| Scenario | Annual hardware growth | Annual algorithmic improvement | Hardware only | Same-task equivalent |
|:--|--:|--:|--:|--:|
| Slow | 25% | 10% | 2042 | 2037 |
| Reference | 40% | 20% | 2037 | 2033 |
| Fast | 60% | 35% | 2034 | 2031 |

**Sensitivity to published estimates.** Table 4 sits well below current outside estimates in both its starting point and its growth rates. Epoch AI lists the largest data center, Colossus 2, at 1.475 million H100-equivalents.[^epochdc] The dense peak of an H100 is about 0.44 that of a B200 in both FP8 and FP16, which gives roughly 649,000 B200-equivalents, or 6.5 times our starting point. On growth, Epoch AI reports that the single-site record has risen about 3.3 times per year since August 2024,[^epochrec] and that quarterly additions of global AI computing capacity have grown about 2.5 times per year since 2024.[^epochadd] An independent dataset of leading AI supercomputers likewise finds 2.5 times per year for 2019–2025.[^pilz] For algorithms, one study finds that the compute needed to reach a fixed language-model performance halved about every eight months between 2012 and 2023, or roughly 2.8 times per year;[^ho] another infers about 3 times per year from the falling price of fixed benchmark performance.[^gundlach]

**Table 5. The same target from a 649,000 B200-equivalent start at the end of 2026.** The first three rows reuse the rates in Table 4. The next two extrapolate published trends and are not forecasts; the last two are stress tests.

| Scenario | Annual hardware factor | Annual algorithmic factor | Hardware only | Same-task equivalent |
|:--|--:|--:|--:|--:|
| Slow | 1.25 | 1.10 | 2034 | 2031 |
| Reference | 1.40 | 1.20 | 2031 | 2030 |
| Fast | 1.60 | 1.35 | 2030 | 2029 |
| Published trend, 2.5× | 2.50 | 3.00 | 2028 | 2027 |
| Published trend, 3.3× | 3.30 | 3.00 | 2028 | 2027 |
| Stress test, 2.5× | 2.50 | 0.85 | 2028 | 2029 |
| Stress test, 3.3× | 3.30 | 0.85 | 2028 | 2028 |

Three cautions apply. First, the 649,000 figure is a peak rating at one site, whereas the target is effective throughput on a specified workload; the comparison assumes the same effective fraction for both. Second, Epoch AI expects no site to exceed Colossus 2 meaningfully until the second half of 2027.[^epochrec] The 2027 entries therefore rest on the algorithmic factor, which was measured on fixed language-modeling and benchmark tasks and may not carry over to other workloads. Third, continued growth at these rates requires power and capital on the scale of Sections 3 and 4. The supercomputer study names power as the main obstacle to its own extrapolation.[^pilz]

The algorithmic factor of 3 is itself uncertain. The first study’s 95% interval for the halving time is about 5 to 14 months, equivalent to 5.3 to 1.8 times per year.[^ho] The second reports 3.2 times per year on its GPQA-Diamond benchmark with a 90% interval of 1.5 to 6.8, based on inference prices and not training compute. That figure uses only price-leading open-weight models; when all open-weight models are included, the estimate falls to 0.85 with an interval of 0.43 to 1.70, which is consistent with no gain.[^gundlach] At a factor of 1.5 or 1.8, the same-task crossing in the 2.5× row moves to 2028, while the 3.3× row stays at 2027. With no algorithmic gain, both rows give 2028. As a stress test, applying 0.85 mechanically gives 2029 at 2.5× hardware growth and 2028 at 3.3×. This is a sensitivity input drawn from inference prices, not evidence of algorithmic regression or an estimate of training efficiency. The dates describe selected assumptions, not a forecast interval.

The supercomputer study’s extrapolation offers a rough cross-check. It puts the leading system at 2 × 10²² FLOP/s in 16-bit precision by mid-2030.[^pilz] The nominal FP16 peak of our 3.12 million B200 fleet is half its FP8 peak, or 7.02 × 10²¹ FLOP/s, which the same trend would pass around 2029. Independent data thus place the hardware reference near the end of this decade if recent growth persists, and in the 2030s if it slows to the rates in Table 4. The spread between the tables is itself the result: the crossing year depends more on the assumed start and growth than on the target.

The reference arithmetic in Table 4 gives **2033 for same-task equivalence and 2037 for hardware equivalence**. Halving the hypothetical baseline gives 2034 and 2039, respectively. Grid capacity, cooling, inter-site communication and financing can delay convergence or prevent it within the modeled horizon. A different architecture could reach the same quality with fewer resources. The IEA's 2030 global electricity projection does not guarantee availability to any single operator.[^iea] Update the scenarios with metered rather than contracted capacity, fixed-task performance per watt, and independent evaluations.

## 6.2 Alignment is a separate deployment gate

For this paper, **alignment for bounded deployment** is an operational claim: within a specified task scope, the system accepts human correction, stops on instruction, observes permission limits, and meets predefined major-failure criteria. It is not a guarantee that its goals or behavior agree with human values in all novel situations. METR's task-completion time horizon measures a dimension of task capability, not alignment.[^metr] NIST's predeployment risk guidance and the International AI Safety Report likewise treat oversight and evaluation as separate challenges.[^nist][^safety]

The development sequence has three gates. First, measure expert-comparable performance and resources in a contained environment without external permissions. Second, independent evaluators use private held-out tasks to check responses to changes in instructions, supervisor intervention, stop requests and distribution shift, with preregistered failure categories and stop criteria. Third, observe outcomes only in a tightly constrained pilot with least privilege and human approval. Keep monitoring and rollback in place, and re-evaluate the relevant gates when the model, tools, or permissions change. Failure to meet a gate does not entitle the next phase to a forecast date.

For a numerical illustration, zero major failures over $n$ independent trials from a fixed population gives a one-sided 95% binomial upper bound of $1-0.05^{1/n}$. An upper bound below 0.1% requires 2,995 failure-free trials; below 0.01% requires 29,956. These are sample-size examples, not recommended safety thresholds. They cannot be transferred to correlated repetitions, contaminated evaluations, distribution shifts, or failures not revealed by testing.

**Forecast.** No alignment year is identifiable from the available evidence. The intervals 2031–2037 (Table 4) and 2027–2031 (Table 5) are spans of modeled same-task compute crossings, not windows for aligned superintelligence. An earlier compute crossing shortens the time available for safety evaluation; it does not supply the evaluation. Even if a reference scenario is met, deployment is not supported by this calculation absent both stronger-than-expert capability evidence and independent safety evaluation. Conversely, a different design could demonstrate the relevant capability and safety on less compute before the infrastructure scenario crosses.

# 7. Limitations and conclusion

Equipment and power can be estimated conditionally, but a device count is not a substitute for a capacity test. Rated peak, site design load and effective throughput are different quantities. We have not run the proposed capability experiment. Published prices and construction data serve as anchors for a partial subtotal; we do not quantify geographic, carbon, or supply-chain constraints. Follow-up work should measure power, throughput, accuracy and tail latency on the same specified workload before extrapolating infrastructure requirements.

**Reproducibility.** The accompanying Python script recalculates the five tables and headline checks using only the standard library. It does not include private messages or empirical benchmark runs.

[^hoffmann]: Jordan Hoffmann et al., [“An Empirical Analysis of Compute-Optimal Large Language Model Training,”](https://papers.nips.cc/paper_files/paper/2022/hash/c1e2faff6f588870935f114ebe04a3e5-Abstract-Conference.html) NeurIPS 35 (2022). The preprint is titled *Training Compute-Optimal Large Language Models*.
[^dgx]: NVIDIA, [“DGX B200 Specifications,”](https://www.nvidia.com/en-us/data-center/dgx-b200/) performance table and sparse/dense footnotes.
[^iea]: International Energy Agency, [*Energy and AI*, “Energy Demand from AI,”](https://www.iea.org/reports/energy-and-ai/energy-demand-from-ai) 2025, fig. 2.10.
[^hgx]: NVIDIA, [“HGX Specifications,”](https://www.nvidia.com/en-us/data-center/hgx/) HGX B200 eight-GPU row and precision notation.
[^rtx]: NVIDIA, [“GeForce RTX 5090: Specifications,”](https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/) total graphics power.
[^wei]: Jason Wei et al., [“Emergent Abilities of Large Language Models,”](https://arxiv.org/abs/2206.07682) 2022, abstract and evaluation framing.
[^schaeffer]: Rylan Schaeffer, Brando Miranda, and Sanmi Koyejo, [“Are Emergent Abilities of Large Language Models a Mirage?,”](https://papers.nips.cc/paper_files/paper/2023/hash/adc98a266f45005c403b8311ca7e8bd7-Abstract-Conference.html) NeurIPS 36 (2023).
[^lambda]: Lambda, [“GPU Instances,”](https://lambda.com/instances) HGX B200 per-GPU rate for the eight-GPU configuration, accessed December 24, 2026.
[^coreweave]: CoreWeave, [“Cloud Pricing,”](https://www.coreweave.com/pricing) HGX B200 eight-GPU on-demand instance, accessed December 24, 2026.
[^award]: University of Strathclyde, [“Supply, Delivery and Installation of Nvidia High Performance Computing Hardware Platform,”](https://www.publiccontractsscotland.gov.uk/search/show/search_view.aspx?ID=JUL535955) July 31, 2025, secs. II.2.4 and V.2.4. Sections II.1.7 and V.2.4 differ by GBP 2; we use the award value in V.2.4.
[^build]: Turner & Townsend, [*Data Centre Construction Cost Index 2026*, “AI Data Centres,”](https://reports.turnerandtownsend.com/data-centre-construction-cost-index-2026/ai-data-centres) and [US methodology](https://reports.turnerandtownsend.com/data-centre-construction-cost-index-2026-us/methodology), scope and exclusions.
[^eia]: U.S. Energy Information Administration, [*Electric Power Monthly*, “Sales, Revenue, and Average Price of Electricity to Ultimate Customers,”](https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_es1a) October 2026, industrial row; released December 22, 2026.

[^cluster]: NVIDIA, [“NVIDIA Ethernet Networking Accelerates World’s Largest AI Supercomputer, Built by xAI,”](https://nvidianews.nvidia.com/news/spectrum-x-ethernet-networking-xai-colossus/) October 28, 2024. A supplier announcement, not a measurement of this model's baseline or growth rates.
[^cwchange]: UsagePricing, [“CoreWeave Raises GPU List Prices,”](https://www.usagepricing.com/blueprint/activity/coreweave-2026-12-01-gpu-list-price-increase) comparing captures of the CoreWeave pricing page from November 9 and December 1, 2026.
[^epochdc]: Epoch AI, [“AI Data Centers,”](https://epoch.ai/data/ai-data-centers) Colossus 2 entry, 1,475 thousand H100-equivalents, accessed December 24, 2026. An outside estimate from imagery, permits, and disclosures, not metered capacity.
[^epochrec]: Epoch AI, [“The Record for Computing Capacity in a Single Data Center Has Doubled Every 7 Months,”](https://epoch.ai/data-insights/largest-data-center-compute) June 11, 2026. The source notes uncertainty in individual capacities and dates.
[^epochadd]: Epoch AI, [“New Global AI Computing Capacity Is Doubling Every 9 Months,”](https://epoch.ai/data-insights/ai-computing-capacity-additions-doubling) October 29, 2026.
[^pilz]: Konstantin F. Pilz et al., [“Trends in AI Supercomputers,”](https://arxiv.org/abs/2504.16026) arXiv:2504.16026v2 (2025). The dataset covers an estimated 10–20% of systems within its definition.
[^ho]: Anson Ho et al., [“Algorithmic Progress in Language Models,”](https://arxiv.org/abs/2403.05812) arXiv:2403.05812 (2024). The estimates cover pre-training progress measured by perplexity on three text benchmarks.
[^gundlach]: Hans Gundlach et al., [“The Price of Progress: Price Performance and the Future of AI,”](https://arxiv.org/abs/2511.23455v2) arXiv:2511.23455v2 (March 23, 2026), sec. 2.4 and table 2. Prices cover April 2024 to November 2025.
[^metr]: METR, [“Task-Completion Time Horizons of Frontier AI Models,”](https://metr.org/time-horizons/) measurement definition and scope, accessed December 24, 2026.
[^nist]: National Institute of Standards and Technology, [*AI Risk Management Framework: Generative AI Profile*,](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf) NIST AI 600-1, 2024, predeployment testing and risk management.
[^safety]: International AI Safety Report, [*International AI Safety Report 2026*,](https://internationalaisafetyreport.org/publication/international-ai-safety-report-2026) evaluation, oversight and loss of control. This report is not evidence for any alignment date or cutoff in the present paper.
