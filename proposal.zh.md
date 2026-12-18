[한국어](proposal.md) | [English](proposal.en.md) | 中文

# 人类认知资源扩充项目 1：消除生物学瓶颈

本文整理了婴幼儿营养与微量营养素缺乏、睡眠不足、细颗粒物（PM2.5）
以及未经治疗的精神疾病所造成认知损失的证据、高效干预措施，以及面向
个人和小团队的开源蓝图。

- **1.50亿人** — 5岁以下发育迟缓儿童（2024年，23.2%）
- **99%** — 暴露于超过 WHO PM2.5 标准水平的人口
- **每年1万亿美元** — 抑郁症与焦虑症造成的全球经济损失
- **30:1** — 食盐加碘的效益-成本比

## 削弱认知潜力的主要生物学瓶颈

| 瓶颈因素 | 危害规模与患病率 | 认知与发育影响 | 主要来源 |
|---|---|---|---|
| 婴幼儿发育迟缓 | 1.50亿人（23.2%） | 中低收入国家约2.49亿名5岁以下儿童面临发育迟缓风险；成年后平均收入估计损失约25% | WHO·UNICEF·WB, Lancet |
| 碘与铁缺乏 | 贫血造成5000万年损失 | 碘缺乏使每年约1900万名新生儿面临脑损伤风险；5~12岁儿童缺铁性贫血患病率为9.4% | UNICEF, WHO, PMC12828442 |
| 空气污染（PM2.5） | 全球99%人口暴露于超标水平 | PM2.5 每上升 2.5 µg/m³，儿童 IQ 平均下降 -0.40 分（WHO 建议标准为 5 µg/m³） | PMC11572473 |
| 慢性睡眠不足 | 5个 OECD 国家每年损失6800亿美元 | 美国每年损失最高达4110亿美元（占 GDP 的1.56~2.28%），日本最高达1380亿美元（1.86~2.92%） | RAND Europe |
| 未经治疗的精神疾病 | 低收入国家75%未获治疗 | 占全球疾病负担的14%；抑郁与焦虑导致缺勤和工作专注力下降 | WHO mhGAP, WHO |

## 已验证的高效干预与投资回报

### 各干预措施的效益-成本比（BCR）范围比较

每投入1美元所报告的经济与人力资本效益（简单倍数；请注意其中混有
上限值、中间值和单一估计值）

| 干预措施 | BCR |
|---|---|
| 生物强化（微量营养素，乐观情景） | 最高 50:1 |
| 学校供餐多部门分析（14个国家，上限值） | 7~35:1 |
| 食盐加碘（单一估计） | 30:1 |
| 扩大抑郁与焦虑治疗（WHO·Lancet） | 4:1 |

来源：Copenhagen Consensus 2008, PMC7744483, WHO (2016)。

### 最高优先级的低成本干预

**食盐加碘** — 每人每年0.05美元 · 碘充足地区平均 IQ 最高提升 +13 分

它阻断了可预防智力障碍的最大单一原因。在土壤缺碘地区，仅靠食盐
分销网络就能减少广泛的认知损失（Nutrition International）。

### 长期教育与收入效应

**早期儿童刺激项目（牙买加模式）** — 受教育年限 +0.75 年 ·
已确认成年收入增加

针对发育迟缓婴幼儿的家访游戏刺激在31岁时的追踪调查结果显示，大学
入学率上升14个百分点，长期回报超过了22岁时测得的收入增长率（25%）
（NBER w29292）。

### 学校层面的综合干预

**学校供餐项目** — 出勤率 +9% · 未来工资 +0.81%

将卫生、教育、社会保护和当地农业四个部门的效益相加，14个国家在
每年110亿美元预算下的人力资本回报达1800亿美元（PMC7744483）。

### 可立即应用

**教室 DIY 空气净化（Corsi-Rosenthal 箱）** — PM2.5 质量浓度降低
70%以上

箱式风扇与 MERV-13 过滤器的组合在真实教室环境中使细颗粒物数量
减少56~91%，性能与价格约为其3倍的商用空气净化器相近
（ChemRxiv, UConn·EPA）。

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

- 过量摄入的反作用：即使在碘充足人群中，当尿碘达到 250 µg/g 以上
  时，IQ 下降风险也会增加，因此应避免一刀切的补充（PMC9657725）。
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
- PM2.5 外推的注意事项：儿童 IQ 下降系数（每 2.5 µg/m³ 下降
  -0.40 分）是基于最小调整模型的荟萃分析结果，因此需要按地区重新
  校准室内外颗粒物成分和社会经济混杂变量。

## 验证说明

在撰写本仓库时（2026-12-17），已将核心数据与网络来源核对。

- **已验证**：发育迟缓儿童1.502亿人、23.2%（2024年，
  UNICEF-WHO-WB JME 2025 edition — 已在 WHO 页面确认）。
- **已验证**：全球99%人口呼吸的空气超过 WHO 空气质量标准
  （WHO 2022年4月发布，2021年收紧后的标准）。
- **已验证**：食盐加碘 BCR 约为 30:1，成本为每人每年0.05美元
  （Copenhagen Consensus 2008, Horton et al.；此后文献也引用相同
  数值）。
- **未验证**：抑郁与焦虑每年1万亿美元损失、贫血造成5000万年损失、
  PM2.5 每 2.5 µg/m³ 对应 IQ -0.40 分、睡眠不足损失金额、生物
  强化 50:1、学校供餐 7~35:1·出勤率 +9%·工资 +0.81%、牙买加
  +0.75 年·大学入学率 +14 个百分点、Corsi-Rosenthal 降低
  70%·56~91%、低收入国家精神疾病75%未获治疗·占疾病负担14% —
  未曾直接打开原始来源核实这些数据，因此引用时需要查阅原文。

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
