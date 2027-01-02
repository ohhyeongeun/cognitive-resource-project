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
| 婴幼儿发育迟缓 | 1.50亿人（23.2%，2024年） | 中低收入国家2.494亿名5岁以下儿童（43%）暴露于发育迟缓或极端贫困，因而面临发育受损风险（2010年估计）；这些儿童成年后估计将损失约四分之一的平均年收入 | WHO·UNICEF·WB, Lancet Glob Health, Lancet |
| 碘与铁缺乏 | 全部病因的贫血每年造成5000万年健康寿命损失（2019年） | 碘缺乏使每年约1900万名新生儿面临脑损伤风险；5~12岁儿童缺铁性贫血患病率为9.4%（95% CI 6.5~12.7） | UNICEF, WHO, PMC12828442 |
| 空气污染（PM2.5） | 全球99%人口暴露于超标水平 | PM2.5 每上升 **1 µg/m³**，儿童总智商（FSIQ）下降 0.27 分（95% CI -0.37~-0.17）（WHO 建议标准为 5 µg/m³） | PMC11572473 |
| 慢性睡眠不足 | 5个 OECD 国家每年损失5000亿美元以上 | 美国每年损失最高达4110亿美元（占 GDP 的2.28%），日本最高达1380亿美元（2.92%） | RAND Europe |
| 未经治疗的精神疾病 | 许多低收入国家75%未获治疗 | 精神、神经与物质使用障碍占全球疾病负担的14% | WHO mhGAP |

## 高效干预与投资回报

### 各干预措施的效益-成本比（BCR）范围比较

每投入1美元所报告的经济与人力资本效益（简单倍数；请注意其中混有
上限值、中间值和单一估计值）。生物强化与加碘的比值是按每 DALY
1000 美元折算而来，与直接货币化效益的学校供餐、精神健康估计不属
同一口径。

| 干预措施 | BCR |
|---|---|
| 生物强化（微量营养素，乐观情景） | 最高 50:1（悲观情景为 4:1） |
| 学校供餐多部门分析（14个国家，上限值） | 7~35:1 |
| 食盐加碘（单一估计） | 30:1 |
| 扩大抑郁与焦虑治疗（WHO·Lancet） | 仅计经济效益 2.3~3.0:1，计入健康价值 3.3~5.7:1 |

来源：Copenhagen Consensus 2008, PMC7744483, WHO (2016)。

### 最高优先级的低成本干预

**食盐加碘** — 每人每年0.05美元 · 碘缺乏与碘充足儿童相差 6.9~10.2 分 IQ

它阻断了可预防智力障碍的最大单一原因。在土壤缺碘地区，仅靠食盐
分销网络就能减少广泛的认知损失。该差距来自一项针对5岁及以下儿童的
荟萃分析，将四种研究设计的效应量（0.46~0.68）折算为 IQ 分
（PMC3705354）。作者指出，所纳入研究多数非随机分组且样本较小。

### 长期教育与收入效应

**早期儿童刺激项目（牙买加模式）** — 受教育年限 +0.77 年 ·
31岁时工资高出 43%

针对发育迟缓婴幼儿的家访游戏刺激在31岁时的追踪调查结果显示，受教育
年限增加0.77年（对照组均值10.69年），有大学经历的比例上升14个百分点，
日工资高43%，月收入高37%（NBER w29292）。但原始样本为127名发育迟缓
儿童，31岁时追踪到95人（75%），工资估计仅用到75人。正文将受教育年限
表述为“四分之三年”，而表2给出的是0.77年。

### 学校层面的综合干预

**学校供餐项目** — 14个国家110亿美元预算对应1800亿美元人力资本回报

在合并卫生、教育、社会保护和当地农业四个部门的分析中，14个国家覆盖
1.9亿名儿童、每年110亿美元的预算对应的人力资本回报估计为1800亿美元
（卫生与营养240亿 + 教育1560亿）（PMC7744483）。其中出勤率 +9% 与未来
工资 +0.81% 并非实测结果，而是作者取自既往综述的模型**输入假设**。
作者指出，若工资假设取低值，BCR 可降至 3:1。

### 可立即应用

**教室 DIY 空气净化（Corsi-Rosenthal 箱）** — 上课期间颗粒物浓度
平均下降 61%

一项将箱式风扇与 MERV-13 过滤器置于正在上课的大学教室的研究显示，
在59次课堂中，超细、细和粗颗粒物到下课时平均减少61%，噪声为
46~55 分贝，测量仅限于一间大学教室（ACS ES&T Air, 2026,
doi:10.1021/acsestair.6c00143）。另有一篇2022年的 ChemRxiv 预印本报告
细颗粒物数量减少56~91%、PM2.5 质量浓度下降70%以上，该预印本发布时
未经同行评议，其页面也没有链接到正式发表版本。两者是否为同一研究的
前后版本，未能确认。已核对的摘要与公开页面中没有与商用空气净化器的
性价比比较（两篇论文的全文未能打开）。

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

- 过量摄入的反作用：即使在碘充足人群（葡萄牙北部1965名学龄儿童）中，
  尿碘/肌酐比达到 250 µg/g 以上的儿童出现低于平均 IQ 的比值比为
  1.55（95% CI 1.11~2.17），因此应避免一刀切的补充（PMC9657725）。
  该研究为单一时点的横断面研究，不能作因果解读。
- 现场测量的可靠性：食盐碘快速检测试剂盒（RTK）的定量精度较低，
  需要定期进行实验室校准（GiveWell）。
- 非生物学差距与污名：仅消除生物学瓶颈，难以解决收入与教育基础
  设施差距，或围绕精神疾病的污名。

## 研究方法论局限与后续验证课题

- 加碘因果估计的局限：根据 GiveWell 的审查，许多国家层面的食盐
  加碘前后比较研究没有随机对照组，因此饮食变化等外部因素可能混入
  结果。
- 睡眠成本的基准时点：RAND Europe 的估计发布于2016年11月，覆盖5个
  OECD 国家，因此需要用反映远程办公与屏幕暴露变化的最新队列重新
  估计。
- PM2.5 系数的不确定性：合并系数为每 µg/m³ 下降 0.27 分，基于6项
  研究、4860名儿童，异质性很高（I² > 88%，Cochran Q p < 0.05）。
  作者将仅由1人筛选文献和纳入研究数量少列为局限。其中一个最大的
  负系数（-0.40）来自 Harris 等（2015）的**最小调整**模型；在同一
  论文的完全调整模型中，PM2.5 与认知指标的不利关联消失或方向逆转
  （作者归因于对母亲种族和地区收入的调整）。该论文另有勘误
  （PMC4590752, doi:10.1289/EHP5476）。需按地区重新校准颗粒物成分
  与社会经济混杂变量。

## 验证说明

撰写本仓库时（2026-12-17）已将核心数据与网络来源核对。2027-01-02 又将当时
标为“未验证”的条目与原始文献逐条核对，下表“结果”一栏说明原文的表述。

| 数据 | 结果 | 原文内容 |
|---|---|---|
| 发育迟缓儿童1.502亿人、23.2%（2024年） | 已确认 | UNICEF-WHO-WB JME 2025 edition |
| 全球99%人口呼吸的空气超过 WHO 标准 | 已确认 | WHO 2022年4月发布 |
| 食盐加碘 30:1、每人每年0.05美元 | 已确认 | Horton、Alderman、Rivera（2008）表1~3。以3%折现率、每 DALY 1000 美元为前提；按6%折现率为 12:1 |
| 贫血每年造成5000万年健康寿命损失 | 已更正 | WHO 贫血实况报道。该数字为2019年，涵盖**全部病因的贫血**（膳食铁缺乏、地中海贫血与镰状细胞特征、疟疾），并非仅指碘与铁缺乏 |
| 5~12岁儿童缺铁性贫血9.4% | 已确认 | PMC12828442。55项研究、210万名儿童，95% CI 6.5~12.7，I² = 99.6%。按 WHO 诊断标准的亚组为7.3% |
| 抑郁与焦虑每年1万亿美元损失 | 已确认 | WHO 2016年新闻稿 |
| 扩大抑郁与焦虑治疗 4:1 | 已更正 | 原论文（Chisholm 等，2016，Lancet Psychiatry）报告仅计经济效益为 2.3~3.0:1，计入健康价值为 3.3~5.7:1。“四倍”是 WHO 新闻稿的概括 |
| PM2.5 与儿童 IQ | **错误** | 原文（PMC11572473）的合并估计为**每 1 µg/m³ 使 FSIQ 下降 0.27 分**（95% CI -0.37~-0.17）。-0.40 是单项研究（Harris 2015）的系数，且出自最小调整模型。“每 2.5 µg/m³ 下降 0.40 分”在单位和对象上都抄错，正文已更正 |
| 睡眠不足每年损失6800亿美元 | **未能查到** | RAND 的新闻稿、摘要和评论中均未出现这一合计数。RAND 将五国合计表述为“超过五千亿美元”，并给出美国最高4110亿美元（占 GDP 的2.28%）、日本最高1380亿美元（2.92%）。正文已改用 RAND 自身的表述 |
| 生物强化 50:1 | 已确认 | Horton 等（2008）2.1.5节。将 Meenakshi 等（2007）的每 DALY 10 美元（乐观）与120美元（悲观）按每 DALY 1000 美元折算而来，悲观情景为 4:1 |
| 学校供餐 7~35:1、110亿美元对1800亿美元 | 已确认 | PMC7744483。但若工资假设取低值，BCR 可降至 3:1 |
| 学校供餐出勤率 +9%、工资 +0.81% | 已更正 | 在同一论文表2中，这两个数值并非实测结果，而是作者取自既往综述的**输入假设** |
| 牙买加受教育年限 +0.75 年 | 已更正 | NBER w29292 表2给出的是0.77年，正文将其表述为“四分之三年”。大学经历 +14 个百分点已确认。样本为127名发育迟缓儿童，31岁时追踪到95人 |
| Corsi-Rosenthal 70%、56~91% | 已更正 | 两个数值均出自2022年 ChemRxiv 预印本，发布时未经同行评议，其页面也未链接正式发表版本。正文另外引用了一项经同行评议的独立研究（ACS ES&T Air, 2026：59次大学课堂平均下降61%）。两者是否为同一研究的前后版本，未能确认 |
| 与商用空气净化器相比“便宜约3倍” | **未能查到** | 已核对的摘要、机构页面和新闻稿中均无性价比比较，该句已删除。两篇论文的全文未能打开，因此不能排除全文中存在此类比较 |
| 低收入国家精神疾病75%未获治疗、占疾病负担14% | 已确认 | WHO mhGAP 页面同时给出这两个数字，但限定为“许多低收入国家75%” |
| 碘过量与 IQ | 已确认 | PMC9657725。葡萄牙北部1965名儿童，尿碘/肌酐比达250 µg/g 以上者出现低于平均 IQ 的比值比为1.55（95% CI 1.11~2.17）。横断面研究 |
| 加碘“碘充足地区平均 IQ 最高提升13分” | **未能查到** | 未找到出处，已删除，并改用5岁及以下儿童荟萃分析（PMC3705354）中缺乏与充足相差6.9~10.2分 IQ 的结果 |

| 中低收入国家2.49亿名5岁以下儿童面临发育迟缓风险 | 已更正 | Lu、Black、Richter（2016，Lancet Glob Health, doi:10.1016/S2214-109X(16)30266-2）。准确地说这是**2010年**的估计：141个国家中有2.494亿名5岁以下儿童（95% CI 2.093亿~2.926亿，患病率43%）暴露于发育迟缓**或**极端贫困。该数字并非直接测量发育迟缓，而是以这两项风险因素作为替代指标。来源是 Lancet Global Health 论文，而非来源列表中的 Lancet ECD 系列 |
| 发育迟缓导致成年后收入损失约25% | 已更正 | Richter 等（2017，Lancet, doi:10.1016/S0140-6736(16)31698-1）写道，这些儿童"可能损失约四分之一的平均成年年收入"。但该数值针对的是因发育迟缓**与**贫困而面临发育受损风险的儿童，而非仅发育迟缓。同一脉络的2007年 Lancet 论文（doi:10.1016/S0140-6736%2807%2960032-4）对同一群体给出的是19.8%（仅发育迟缓22.2%，仅贫困5.9%，两者兼有30.1%）|
| 碘缺乏每年使约1900万名新生儿面临脑损伤风险 | 已确认 | UNICEF 新闻稿（2018年3月1日）及 UNICEF 与 GAIN 的报告《Brighter futures: Protecting early brain development through salt iodization》。相当于全球出生人数的14% |

至此，验证说明中的所有数据均已与原文核对。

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
