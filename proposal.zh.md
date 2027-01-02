[한국어](proposal.md) | [English](proposal.en.md) | 中文

# 人类认知资源扩充项目 1：消除生物学瓶颈

本文整理了婴幼儿营养与微量营养素缺乏、睡眠不足、细颗粒物（PM2.5）
以及未经治疗的精神疾病所造成认知损失的证据、高效干预措施，以及面向
个人和小团队的开源蓝图。

- **1.50亿人** — 5岁以下发育迟缓儿童（2024年，23.2%）
- **99%** — 暴露于超过 WHO PM2.5 标准水平的人口
- **每年1万亿美元** — 抑郁症与焦虑症造成的全球经济损失
- **12~30:1** — 食盐加碘的效益-成本比（贴现率6%与3%）

## 削弱认知潜力的主要生物学瓶颈

| 瓶颈因素 | 危害规模与患病率 | 认知与发育影响 | 主要来源 |
|---|---|---|---|
| 婴幼儿发育迟缓 | 1.50亿人（23.2%） | 中低收入国家约2.49亿名5岁以下儿童面临发育迟缓风险；成年后平均收入估计损失约25% | WHO·UNICEF·WB, Lancet |
| 碘与铁缺乏 | 贫血造成5000万年损失 | 碘缺乏使每年约1900万名新生儿面临脑损伤风险；5~12岁儿童缺铁性贫血患病率为9.4% | UNICEF, WHO, PMC12828442 |
| 空气污染（PM2.5） | 全球99%人口暴露于超标水平 | PM2.5 每上升 1 µg/m³，儿童全量表智商（FSIQ）低0.27分（95% CI 0.17~0.37）。共6项研究，异质性高（I² > 88%） | PMC11572473 |
| 铅暴露 | 2019年全球5岁以下儿童损失7.65亿 IQ 分（95% CI 4.43亿~10.98亿），其中95.3%在中低收入国家 | 根据血铅-IQ函数推算的模型值 | [Larsen 2023](https://doi.org/10.1016/S2542-5196%2823%2900166-3)（仅核对摘要） |
| 视力未矫正 | 中国农村试验中，需要眼镜的儿童仅15%佩戴 | 在教室免费发放眼镜后，数学成绩提高0.11 SD（95% CI 0.01~0.21） | [Ma 2014](https://doi.org/10.1136/bmj.g5740) |
| 慢性睡眠不足 | 5个 OECD 国家每年损失6800亿美元 | 美国每年损失最高达4110亿美元（占 GDP 的1.56~2.28%），日本最高达1380亿美元（1.86~2.92%） | RAND Europe |
| 未经治疗的精神疾病 | 低收入国家75%未获治疗 | 占全球疾病负担的14%；抑郁与焦虑导致缺勤和工作专注力下降 | WHO mhGAP, WHO |

## 已报告的高效干预与投资回报

### 各干预措施的效益-成本比（BCR）范围比较

每投入1美元所报告的效益。**各研究的贴现率、效益范围和假设不同，因此
不能用本表给干预措施排名。** 由于范围相互重叠，也不应把
`CognitiveModel.lean` 中"全部分配给 BCR 较高者"的定理直接用于这些数值。

| 干预措施 | BCR | 范围差异的原因 |
|---|---|---|
| 生物强化（微量营养素） | 4~50:1 | 悲观与乐观情景 |
| 学校供餐（14个国家） | 7~35:1，总体约17 | 国家间差异。仅含卫生与教育效益；若采用较低工资假设则为3:1 |
| 食盐加碘 | 12~30:1 | 贴现率6%与3% |
| 扩大抑郁症治疗 | 2.5~5.3:1 | 仅经济效益与计入健康价值 |
| 扩大焦虑症治疗 | 3.0~4.0:1 | 仅经济效益与计入健康价值 |

来源：[Horton 等 2008](https://files.givewell.org/files/Nutrition/Horton%20Alderman%20Rivera.pdf)、
[Verguet 2020](https://doi.org/10.3389/fpubh.2020.587046)、
[Chisholm 2016](https://doi.org/10.1016/S2215-0366%2816%2930024-4)。

### 代表性低成本干预

**食盐加碘** — 每人每年0.05美元 · 效果因缺碘程度而有很大差异

它阻断了可预防智力障碍的最大单一原因。在土壤缺碘地区，仅靠食盐
分销网络就能减少广泛的认知损失（Nutrition International）。常被引用的
约13分，是中国**严重缺碘地区**与碘充足地区之间的观察性差异（12.45分）；
同一荟萃分析中，孕期补碘的效果为8.7分（Qian 2005, PMID 15734706，仅核对
摘要）。对轻度至中度缺碘儿童，GiveWell 估计约为4分。

### 长期教育与收入效应

**早期儿童刺激项目（牙买加模式）** — 受教育年限 +0.77 年 ·
31岁收入 +37%

接受家访游戏刺激的发育迟缓婴幼儿在31岁时，时薪高43%，收入高37%，超过
22岁时测得的收入增幅（25%）。大学入学率高14个百分点，但经多重检验校正后
p = 0.10。这是一项小型试验，原有127名儿童中仅追踪到95名，因此效应大小
未必适用于其他地区
（[Gertler 2021](https://doi.org/10.1596/1813-9450-9787)）。

### 学校层面的综合干预

**学校供餐项目** — **假设**出勤率 +9%、未来工资 +0.81% 的模型

14个国家每年预算为110亿美元，人力资本回报估计为1800亿美元。该金额是卫生
（240亿美元）与教育（1560亿美元）两个部门之和。社会保护（70亿美元）和
当地农业（230亿美元）的效益另计，不含在 BCR 中。9%和0.81%是取自先前研究
的输入值，并非该研究测得的结果
（[Verguet 2020](https://doi.org/10.3389/fpubh.2020.587046)）。

### 可立即应用

**教室 DIY 空气净化（Corsi-Rosenthal 箱）** — PM2.5 质量浓度降低
70%以上

箱式风扇与 MERV-13 过滤器的组合在真实教室环境中使细颗粒物数量
减少56~91%（ChemRxiv 摘要，预印本）。该研究没有测量认知表现，因此不能
作为提高 IQ 或成绩的证据。

### 切断铅暴露源

**孟加拉国姜黄铅执法** — 市场样品铅检出率由47%降至0%

在媒体公开、商户教育、快速检测与执法相结合的干预之后，检出率由2019年的
47%降至2021年的0%。加工厂工人的血铅中位降幅为30%，但仅测量了15人，且
没有对照组
（[Forsyth 2023](https://doi.org/10.1016/j.envres.2023.116328)，仅核对摘要）。

## 个人与小团队可着手的开源蓝图

### 学校周边 PM2.5 认知风险预警追踪器

利用 OpenAQ REST API 和 openaq-python SDK 收集学校附近的空气质量，
构建轻量级仪表板：当超过 WHO 建议值（5 µg/m³）时，提供教室通风与
DIY 过滤器运行指南，并可视化累积暴露量。

### 离线婴幼儿发育与微量营养素检查器

将 WHO Anthro Survey Analyser 的身高别年龄（HAZ < -2 SD）计算逻辑
移植为移动友好的离线网络应用，帮助社区卫生工作者记录生长迟缓以及
铁和碘摄入的缺口。

### 基于 mhGAP 的非专业人员精神健康筛查工具包

将 WHO mhGAP 指南（2023）实现为多语言静态清单和当地咨询与诊所
映射工具，降低专业医生稀缺环境下初筛的门槛。

## 核心指标（KPI）与实施中的权衡取舍

### 测量指标（KPI）

- 学习调整学业年限（LAYS）：以在学年数乘以国际学业成就比率，追踪
  认知产出（World Bank）。
- 营养与空气暴露指标：5岁以下儿童发育迟缓率（SDG 2.2.1）、教室
  室内 PM2.5 日均浓度（目标为 5 µg/m³ 以下）。
- 精神健康与睡眠指标：中度及以上抑郁与焦虑的治疗转介率、缺勤与
  出勤主义的改善率。

### 权衡取舍与障碍

- 过量摄入的可能危害：在碘充足的葡萄牙儿童群体中，尿碘达到 250 µg/g
  以上者，IQ 低于平均水平的比值比为1.55（95% CI 1.11~2.17）。这是观察性
  研究，不能断定因果，但在统一补碘前应先确认是否缺碘（PMC9657725）。
- 现场测量的可靠性：食盐碘快速检测试剂盒（RTK）的定量精度较低，
  需要定期进行实验室校准（GiveWell）。
- 非生物学差距与污名：仅消除生物学瓶颈，难以解决收入与教育基础
  设施差距，或围绕精神疾病的污名。

## 研究方法论局限与后续验证课题

- 加碘因果估计的局限：根据 GiveWell 的审查，许多国家层面的食盐
  加碘前后比较研究没有随机对照组，因此饮食变化等外部因素可能混入
  结果。
- 睡眠成本的基准时点：RAND Europe 的经济损失估计值（6800亿美元）
  基于2015–2016年5个 OECD 国家的调查，因此需要用反映远程办公与
  屏幕暴露变化的最新队列重新估计。
- PM2.5 外推的注意事项：每 1 µg/m³ 低0.27分，是6项观察性研究（4,860名
  儿童）的合并值。研究间异质性高（I² > 88%），平均浓度为30.4 µg/m³，
  因此不能直接用于低浓度地区或预测个人 IQ。

## 验证说明

2027-01-02，已将2026-12-17版本中的数据再次与来源核对。各项来源、核对
深度与判定见 [`evidence/claims.csv`](evidence/claims.csv)。

- **更正（重要）**：旧版"PM2.5 每 2.5 µg/m³ 对应 IQ -0.40 分"并非荟萃分析
  结果，而是其中一项研究（Harris 2015）的操作智商数值，其置信区间
  （-1.8~1.0）包含0。合并值换算为 2.5 µg/m³ 约为 -0.68 分。
- **更正**：学校供餐的1800亿美元是两个部门之和，而非四个部门。
- **更正**：碘的 +13 分是严重缺碘地区的比较值，并不适用于所有地区。
- **补充**：为 BCR 补充了下限与计算条件。
- **沿用先前核对（本次未重新打开）**：发育迟缓1.502亿人、23.2%；99%超标
  暴露。
- **已确认**：加碘成本每人0.05美元；抑郁与焦虑每年1万亿美元（原文的全球
  外推值为1.15万亿美元）；贫血5000万年；睡眠不足6800亿美元（五国合计上限）；
  精神疾病14%与75%（WHO 现行表述）；缺铁性贫血9.4%。
- **未验证**：2.49亿名儿童有发育迟缓风险、成年收入损失25%、1900万名
  新生儿因缺碘面临风险。引用前需查阅原文。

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
