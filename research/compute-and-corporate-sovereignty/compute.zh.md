---
title: "超级智能的算力需求能否估算？"
subtitle: "硬件、电力与成本的核查，以及能力阈值的检验设计"
lang: zh-CN
author: |
  吴贤根（Hyeon-Geun Oh）\
  清州大学人文社会学院地籍学科，韩国清州\
  ORCID: 0009-0007-6327-2520
date: "2026年12月24日。工作论文，未经同行评审。中文译本；内容如有出入，以英文版为准。"
---

# 摘要

若没有把算力与任务表现联系起来的证据，超级智能所需的GPU数量就无法识别。但可以推断某一拟议硬件数量所隐含的吞吐量、功率与设施容量。本文核查四个数字：312万个Blackwell GPU、52座额定100 MW的设施、1,850万张RTX 5090显卡，以及6,500万块30 TB的SSD。由39万套八GPU DGX B200系统组成的机群，标称稠密FP8峰值为1.404 × 10²² FLOP/s；若假设有效吞吐量为峰值的40%，则可提供5.616 × 10²¹ FLOP/s。按制造商给出的服务器最大功率与1.20的电能使用效率（PUE），模型设施负荷为6.6924 GW。在每座站点电网上限为100 MW的条件下，不计外部IT负荷与备用，至少需要67座站点。将两种公开租赁价格外推至全年，得2,102亿–3,930亿美元。自建基准情形的初始硬件与建设成本为2,241亿美元，资本年化与电力合计每年552亿美元。这些是有条件的部分小计，不是报价。本文提出一项检验，用以区分能力的真实变化与由评分方式造成的阈值。模型不估计超级智能的最低算力或其到来日期，也不对意识作任何主张。若从有意取低的假想起点100,000个单位出发，在给定条件下，同任务算力的达标年份跨越2031–2037年；若改用对2026年最大数据中心的公开估计为起点，则移至2027–2031年。对齐的日期不能由二者中的任何一个推断。

**关键词：** 超级智能；算力规模扩展；FP8；数据中心；敏感性分析；涌现能力

# 1. 研究问题与范围

本文追问：拟议的设备数量、电力负荷与存储容量是否相互一致，以及工程预算如何能与实际的能力检验相联系。分析涉及公开的硬件规格与假想工作负载，不涉及任何具名公司或个人的行为。这些问题源于一次私人讨论；可识别身份的细节与引语均不转述。

本文不把超级智能视为智商分数或关于意识的主张，而是说明可以观测的内容：新任务上的准确率、向陌生领域的迁移、长任务中的一致性，以及任务失败时安全停止的能力。每项指标都应在工具使用权限与时间预算相当的条件下，分别同人类专家比较评估。本文未进行此类能力检验，因此不把吞吐量解释为能力的证据。

# 2. 方法：把资源需求与能力假说分开

## 2.1 训练、推理与物理瓶颈

训练以总工作量$F_{train}$（FLOP）表示，推理则以所需服务速率$R$（FLOP/s）表示。设$q$为每台服务器的峰值吞吐量，$n$为服务器数，$\eta$为峰值中转化为有用工作的比例，则$R_{eff}=nq\eta$。若$\eta$得以持续，估计训练时长为$F_{train}/R_{eff}$。实际上，模型布局、通信与重启都可能使这一外推失效。对稠密语言模型的计算最优规模扩展的实证研究，也把算力在模型规模与训练数据之间的分配视为单独的问题。[^hoffmann]

对推理而言，给定每项任务的工作量$f_i$与到达率$\lambda_i$，初步估计为$R=\sum_i\lambda_i f_i$。突发流量与响应时间目标带来额外约束。增加并行会话数，未必能提高单个会话的速度。各站点的总吞吐量，也不意味着地理上分散的集群能按比例加速单一请求。

设备内存还须分别容纳权重、激活值与键值缓存。并发带宽与同步时间则构成额外的可行性检查。对算术强度为$I$（FLOP/byte）、内存带宽为$B$（byte/s）的计算核，$\min(q,IB)$是一个简单上界，而不是对网络争用、故障或检查点开销的估计。SSD容量、加速器内存与内存带宽不可互换。

## 2.2 硬件基准与计数规则

一套八GPU DGX B200共有1,440 GB HBM。在NVIDIA的规格中，72 PFLOP/s是稀疏FP8峰值；稠密速率为其一半，即36 PFLOP/s。系统最大功率约为14.3 kW。[^dgx]该数字指整台服务器，而不是单个加速器或实测的负载平均值。

$$
n=\lceil N_{GPU}/8\rceil,\qquad P_{site,total}=n\,p_{server}\,\mathrm{PUE}.
$$

PUE是设施总功率除以IT功率。本模型只把服务器功率计入IT项，外部存储、网络设备与冗余配置不在计算之内。在设施总功率以100 MW为上限的站点，可容纳的整数系统数为$\lfloor 100{,}000\,\mathrm{kW}/(p_{server}\,\mathrm{PUE})\rfloor$。若100 MW是IT额定值而非电网上限，结果会不同。

# 3. 结果

## 3.1 B200、功率与站点数的一致性

312万个B200加速器的机群由39万套DGX系统组成。按服务器最大功率计，耗电5.577 GW；按PUE 1.20计，为6.6924 GW。一座100 MW站点最多容纳5,827套系统，因此该机群至少需要67座站点。若为52座站点，则平均每座128.7 MW。若仅限于这52座站点，PUE 1.20意味着在计入其他IT负荷或备用之前，服务器平均耗电至多约11.11 kW。原先的站点数不符合最大功率情形，但若实测平均耗电较低，答案可能改变。全年持续6.6924 GW，耗电58.63 TWh，约为IEA所估计2024年全球全部数据中心415 TWh的14.1%。[^iea]这是跨越不同时期与范围的规模比较，不是对全球市场份额的预测。

**表1. 固定有效FP8目标5.616 × 10²¹ FLOP/s时的敏感性。** 服务器功率为14.3 kW，每座站点设施总功率上限为100 MW。该目标由基准配置推得，并非对能力阈值的估计。$\eta$的数值未经实测。

| 有效比例 | PUE | B200 GPU数 | 设施功率（GW） | 站点数 |
|:---|---:|---:|---:|---:|
| 25% | 1.20 | 4,992,000 | 10.708 | 108 |
| 40% | 1.10 | 3,120,000 | 6.135 | 62 |
| 40% | 1.20 | 3,120,000 | 6.692 | 67 |
| 40% | 1.35 | 3,120,000 | 7.529 | 76 |
| 60% | 1.20 | 2,080,000 | 4.462 | 45 |

反过来，在机群规模固定时，随着$\eta$由25%变至60%，有效吞吐量由3.510 × 10²¹变至8.424 × 10²¹ FLOP/s。在基准吞吐量固定时，加速器数量则由208万变至499.2万。这些情景使有效性独立于功率变化，并不声称二者在实际运行中不相关。

## 3.2 精度、消费级GPU、存储与小型化

**FP32比较。** 对八GPU HGX B200，NVIDIA列出的标称FP32峰值为600 TFLOP/s（0.6 PFLOP/s），为稠密FP8的36 PFLOP/s的六十分之一（1/60）。[^hgx]若有用吞吐量占峰值的比例相同，并假设任务准确率与工作量等价，则需1.872亿个B200，与拟议的2亿个处于同一数量级。这些都是很强的假设。以TF32 Tensor Core性能取代常规FP32吞吐量，并非同类比较。

**RTX 5090。** 按制造商给出的每卡总图形功率575 W计，1,850万张RTX 5090仅显卡就耗电10.6375 GW。[^rtx]六座各净供电1 GW的电厂无法满足这一设计点。若有六座电厂且全部显卡耗电575 W，即使不计主机与冷却负荷，每座平均也须至少供应约1.773 GW。所称75万亿韩元的硬件总额，意味着每张卡约405万韩元，这不是观测到的单价。本文未对其与B200情形的工作负载等价性作基准测试。

**存储与小型化。** 6,500万块标称30 TB的硬盘，在计入冗余、备用容量或损耗之前，按十进制单位合计1.95 EB。边长25 cm的立方体体积为15.625 L。单凭体积，无法说明它能否取代这一计算与存储系统。检验须明确给出存储密度、带宽、功率、供电与可实现的热通量。

# 4. 采用公开记录的当期价格的成本模型

本节为假想的312万个单位的机群定价；并不假定任何运营商能同时交付这么多GPU。结果以美元计；韩元数字采用示例汇率1美元兑1,450韩元，而非实测即期汇率。

## 4.1 租赁：单次训练与持续服务

据2026年12月24日查阅，Lambda对八GPU B200实例列价每GPU小时7.69美元，即每实例小时61.52美元；CoreWeave对其按需八GPU HGX B200实例列价每小时115.04美元。[^lambda][^coreweave]硬件配置、地区与合同可能不同。本文不假设现货价格、批量折扣或如此规模的同时分配。列价本身也有波动：CoreWeave的价格原为68.80美元，2026年12月1日上调约67%。[^cwchange]按先前价格，下文365天的数字将是2,350亿美元，而非3,930亿美元，因此区间上端只是一时快照，不是稳定的市场水平。

$$
K_{rent}=n r H + K_{storage}+K_{transfer}+K_{support}.
$$

其中$n$为八GPU实例数，$r$为每实例的小时价格，$H$为计费小时数。在没有合同条款的情况下，额外的服务、存储或传输费用不计入表中；已包含的项目不得重复计算。租用算力时，电费不另行相加。

**表2. 两种公开按需价格外推至连续计费的390,000个实例。**

| 价格来源 | 美元/8 GPU小时 | 90天（十亿美元） | 365天（十亿美元） | 365天（万亿韩元） |
|:---|---:|---:|---:|---:|
| Lambda B200 | 61.52 | 51.82 | 210.18 | 304.8 |
| CoreWeave HGX B200 | 115.04 | 96.91 | 393.02 | 569.9 |

对单次训练作业，模型计费时间为$H_{train}=F_{train}/(3600nq\eta)$。一个假想的$10^{28}$ FLOP作业，在基准吞吐量下约需495小时，按列价约耗119亿–222亿美元。该预算仅为示例，并非拟议的阈值。重启、超参数探索、预处理与持续推理须另行编列预算；若把小规模运行的利用率测量套用于超大集群，可能大幅低估成本。

## 4.2 自建：资本与电力

2025年，斯特拉斯克莱德大学的一份授标公告在V.2.4节列出，供应并安装一套八GPU DGX B200的价格为281,446.96英镑（不含增值税）。[^award]按示例汇率1英镑兑1.28美元，约合360,000美元。该交易包含相关组件、软件与服务，不是当期的批量报价。本文以每台服务器300,000、360,000与500,000美元作为敏感性输入。Turner & Townsend 2026年关于先进AI专用设施建设的美国基准为每IT瓦14–16美元。[^build]本文将其应用于5,577 MW的模型IT功率，而非6,692.4 MW的电网负荷。土地、场外电网升级、某些专业服务、额外的存储或网络硬件以及发电，均不在部分小计之内。

基准电价为0.0916美元/kWh，即EIA所载2026年10月美国工业用户每kWh平均零售收入。[^eia]它既不是超大型项目的购电协议价格，也不是韩国电价。设施平均耗电取设计负荷的65%、80%或100%，PUE固定为1.20。在这一敏感性分析中，负荷比例$u$独立于吞吐量有效性$\eta$。

$$
K_0=n k_{server}+P_{IT,MW}k_{site,MW},\qquad
K_{electric}=P_{facility,kW}\,u\,(8760\,\mathrm{h})\,p_e.
$$

资本回收系数为$a(i,L)=i/[1-(1+i)^{-L}]$。本文假设服务器寿命四年、设施寿命20年、贴现率8%、残值为零。年化小计为$a(i,4)K_{server}+a(i,20)K_{site}+K_{electric}$。其中不含尚未确定的维护、人员、保险、税费、网络连接、冷却水、需量电费与并网成本。初始资本与其年化等价额不相加。

**表3. 自建敏感性。** 低、基准与高是示例组合，不是置信界限或价格预测。

| 输入或结果 | 低 | 基准 | 高 |
|:---|---:|---:|---:|
| 每台服务器（千美元） | 300 | 360 | 500 |
| 每IT MW（百万美元） | 14 | 15 | 16 |
| 平均/设计功率比 | 65% | 80% | 100% |
| 电价（美元/kWh） | 0.0600 | 0.0916 | 0.1300 |
| 初始硬件与建设（十亿美元） | 195.08 | 224.06 | 284.23 |
| 年用电量（TWh） | 38.11 | 46.90 | 58.63 |
| 年电费（十亿美元） | 2.29 | 4.30 | 7.62 |
| 资本年化与电力（十亿美元） | 45.56 | 55.21 | 75.58 |

基准情形意味着前期约325万亿韩元，年化小计每年约80万亿韩元。二者都不是总拥有成本，也不是采购可行性的证据。租赁还是自建的决定，需要在网络、机架密度、可用性与期限方面可比的报价，并明确处理故障、更换、交付周期与供应风险。

# 5. 检验能力阈值假说

水的相变这一类比，引出三种相互竞争的统计描述：能力随算力对数平滑提高；中心与斜率因任务和模型族而异的平滑S形曲线；以及允许在未知点发生斜率或水平变化的模型。中点是某一特定评估的参数，不是智能的绝对度量。关于涌现能力的实证报告，与“不连续的评分可造成涌现假象”的研究发现并存。[^wei][^schaeffer]

检验应当：（1）在相同任务上同时采用二元正确性与连续误差或部分得分；（2）在每个模型族内，分别记录训练FLOP、数据构成、推理预算与工具使用权限；（3）在评估预注册的预测指标时，分别留出整个模型族与新的任务组；（4）对任务组重抽样以刻画不确定性；（5）预先确定人类对照方案，并报告延迟、成本、失败与污染风险。若变点模型不能在留出的连续指标上反复改进预测，就不应提出普遍阈值假说。观测数据不能单独分离出算力的因果效应。

# 6. 发展情景：算力等价与对齐是两回事

## 6.1 吞吐量基准可能何时达到？

作为明确的假想基线，假设2026年底有一个系统，在指定工作负载上相当于100,000个B200。NVIDIA 2024年关于100,000个Hopper集群的公告，是过去集群规模的证据，而不是对这一2026年基线或Hopper与B200等价关系的测量。[^cluster]该基线有意取低；对当前最大站点的公开估计要高出数倍，表5检验采用其中一项估计的后果。目标是312万个B200在相同工作负载上的有效吞吐量，而非拟议的超级智能阈值。它是示例起点的31.2倍。

设$g_H$为有用的已部署硬件吞吐量的年增长因子，包括机群规模、设备性能与系统利用率。另设$g_A$为算法改进使相同任务、相同质量所需算力减少的年因子，而不是能力范围的扩展。$t$年后，硬件等价量为$100{,}000(g_H)^t$，同任务等价工作量为$100{,}000(g_Hg_A)^t$。本文报告首个达到或超过312万等价量的整数年份。同一项改进不应同时计入两个因子。

**表4. 达到算力基准的条件年份。** 各速率是情景参数，不是估计的增长率、预测区间或概率。假设电力、网络与供应约束不起作用。

| 情景 | 硬件年增长 | 算法年改进 | 仅硬件 | 同任务等价 |
|:---|---:|---:|---:|---:|
| 慢 | 25% | 10% | 2042 | 2037 |
| 基准 | 40% | 20% | 2037 | 2033 |
| 快 | 60% | 35% | 2034 | 2031 |

**对公开估计的敏感性。** 表4的起点与增长率都远低于目前的外部估计。Epoch AI把Colossus 2列为最大的数据中心，规模为147.5万个H100等价量。[^epochdc]H100的稠密峰值在FP8与FP16下均约为B200的0.44倍，由此约得649,000个B200等价量，即本文起点的6.5倍。增长方面，Epoch AI报告，自2024年8月以来，单一站点纪录每年约增至3.3倍，[^epochrec]而自2024年以来，全球AI算力的季度新增量每年约增至2.5倍。[^epochadd]一个关于领先AI超级计算机的独立数据集，同样得出2019–2025年每年2.5倍。[^pilz]算法方面，一项研究发现，2012年至2023年间，达到固定语言模型性能所需的算力约每八个月减半，即每年约2.8倍；[^ho]另一项研究由固定基准性能的价格下跌推断，每年约3倍。[^gundlach]

**表5. 同一目标，以2026年底649,000个B200等价量为起点。** 前三行沿用表4的速率。“公开趋势”两行外推已公布的趋势，不是预测；最后两行为压力测试。

| 情景 | 硬件年因子 | 算法年因子 | 仅硬件 | 同任务等价 |
|:---|---:|---:|---:|---:|
| 慢 | 1.25 | 1.10 | 2034 | 2031 |
| 基准 | 1.40 | 1.20 | 2031 | 2030 |
| 快 | 1.60 | 1.35 | 2030 | 2029 |
| 公开趋势，2.5× | 2.50 | 3.00 | 2028 | 2027 |
| 公开趋势，3.3× | 3.30 | 3.00 | 2028 | 2027 |
| 压力测试，2.5× | 2.50 | 0.85 | 2028 | 2029 |
| 压力测试，3.3× | 3.30 | 0.85 | 2028 | 2028 |

有三点须注意。第一，649,000这一数字是单一站点的峰值额定值，而目标是指定工作负载上的有效吞吐量；该比较假设二者的有效比例相同。第二，Epoch AI预计，在2027年下半年之前，没有站点会显著超过Colossus 2。[^epochrec]因此，2027年的条目依赖算法因子，而该因子是在固定的语言建模与基准任务上测得的，未必适用于其他工作负载。第三，要以这些速率持续增长，需要第3、4节所述规模的电力与资本。上述超级计算机研究指出，电力是其自身外推的主要障碍。[^pilz]

算法因子3本身也不确定。第一项研究的减半时间95%区间约为5至14个月，相当于每年5.3至1.8倍。[^ho]第二项研究在其GPQA-Diamond基准上报告每年3.2倍，90%区间为1.5至6.8，其依据是推理价格而非训练算力。该数字只采用价格领先的开放权重模型；若纳入全部开放权重模型，估计值降至0.85，区间为0.43至1.70，与没有改进相符。[^gundlach]若因子为1.5或1.8，2.5×行的同任务达标年份移至2028年，而3.3×行仍为2027年。若没有算法改进，两行均为2028年。作为压力测试，机械地套用0.85，在硬件增长2.5×时得2029年，3.3×时得2028年。这是取自推理价格的敏感性输入，不是算法倒退的证据，也不是对训练效率的估计。这些日期描述的是所选假设，不是预测区间。

超级计算机研究的外推可作粗略的交叉核对。它推算领先系统到2030年中将在16位精度下达到2 × 10²² FLOP/s。[^pilz]本文312万个B200机群的标称FP16峰值为其FP8峰值的一半，即7.02 × 10²¹ FLOP/s，按同一趋势约在2029年被超过。因此，独立数据显示，若近期增长持续，硬件基准约在本年代末达到；若增速放缓至表4的水平，则在2030年代达到。两表之间的差距本身就是结果：达标年份更多取决于假定的起点与增长，而非目标。

表4的基准算术给出**同任务等价为2033年，硬件等价为2037年**。若把假想基线减半，则分别为2034年与2039年。电网容量、冷却、站点间通信与融资，可能延迟达标，或使其在模型期内无法实现。不同的架构可能以较少资源达到相同质量。IEA对2030年全球电力的预测，并不保证任何单一运营商能够获得供电。[^iea]更新情景时，应采用计量容量而非合同容量、固定任务的每瓦性能以及独立评估。

## 6.2 对齐是单独的部署关口

在本文中，**有界部署的对齐**是一项操作性主张：在指定的任务范围内，系统接受人类纠正，按指令停止，遵守权限限制，并满足预先界定的重大失败准则。它并不保证系统的目标或行为在所有新情境中都与人类价值一致。METR的任务完成时间跨度测量的是任务能力的一个维度，不是对齐。[^metr]NIST的部署前风险指南与《国际人工智能安全报告》同样把监督与评估视为各自独立的挑战。[^nist][^safety]

发展序列有三道关口。第一，在没有外部权限的封闭环境中，测量与专家相当的表现及所用资源。第二，由独立评估者使用非公开的留出任务，检查系统对指令变化、监督者介入、停止请求与分布偏移的反应，并预注册失败类别与停止准则。第三，仅在严格受限的试点中观察结果，实行最小权限与人工批准。应持续保留监测与回滚机制，并在模型、工具或权限变化时重新评估相关关口。未能通过某一关口，并不赋予下一阶段一个预测日期。

举一个数字例子：对固定总体作$n$次独立试验而重大失败为零时，单侧95%二项上限为$1-0.05^{1/n}$。要使上限低于0.1%，需2,995次无失败试验；低于0.01%，需29,956次。这些是样本量的例子，不是建议的安全阈值。它们不能移用于相关的重复试验、受污染的评估、分布偏移，或测试未能揭示的失败。

**预测。** 从现有证据无法识别任何对齐年份。2031–2037年（表4）与2027–2031年（表5）是模型中同任务算力达标的跨度，不是已对齐超级智能的时间窗口。较早达到算力目标，会缩短可用于安全评估的时间，却并不提供这项评估。即使基准情景得以实现，若没有超越专家的能力证据与独立的安全评估，本计算也不支持部署。反之，在基础设施情景达标之前，不同的设计也可能以较少算力展示相关能力与安全性。

# 7. 局限与结论

设备与电力可以有条件地估算，但设备数量不能替代能力检验。额定峰值、站点设计负荷与有效吞吐量是不同的量。本文未进行所提出的能力实验。公开价格与建设数据是部分小计的锚点；本文未量化地理、碳排放或供应链约束。后续工作应在同一指定工作负载上测量功率、吞吐量、准确率与尾部延迟，再外推基础设施需求。

**可重复性。** 所附Python脚本仅用标准库即可重新计算五张表与主要核查项。其中不含私人消息或实证基准运行。

**人工智能使用。** 本中文译本由Claude（Anthropic）于2026年12月26日协助准备，尚未经母语者或专业译者审校。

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
