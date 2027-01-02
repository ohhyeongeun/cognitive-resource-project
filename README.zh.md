[한국어](README.md) | [English](README.en.md) | 中文

[开发者快速入门：按项目运行测试](CONTRIBUTING.md)

# 人类认知资源扩充项目 1：消除生物学瓶颈

本研究仓库整理了婴幼儿营养与微量营养素缺乏、睡眠不足、细颗粒物
（PM2.5）以及未经治疗的精神疾病所造成认知损失的证据、高效干预措施，
以及面向个人和小团队的开源蓝图。

## 核心数据

- **1.50亿人** — 5岁以下发育迟缓儿童（2024年，23.2%）
- **99%** — 暴露于超过 WHO PM2.5 标准水平的人口
- **每年1万亿美元** — 抑郁症与焦虑症造成的全球经济损失
- **12~30:1** — 食盐加碘的效益-成本比（贴现率6%与3%）

## 内容构成

- `proposal.zh.md` — 完整提案：瓶颈因素表、各干预措施的效益-成本比、
  最高优先级的低成本干预、三项开源蓝图、KPI 与权衡取舍、来源
- `CognitiveModel.lean` — Lean 4 形式化：效益-成本比（BCR）比较与
  干预优势（dominance）、预算分配的单调性

## 开源蓝图

1. 学校周边 PM2.5 认知风险预警追踪器（OpenAQ）
2. 离线婴幼儿发育与微量营养素检查器（WHO Anthro）
3. 基于 mhGAP 的非专业人员精神健康筛查工具包

## 验证

在 Lean 4 + Mathlib 环境中编译验证（无 sorry）。

```bash
lake env lean CognitiveModel.lean
```

核心数据已与来源核对，未能验证的数据已在 `proposal.zh.md` 的验证说明和
[`evidence/claims.csv`](evidence/claims.csv) 中标明。

```bash
python evidence/check.py
```

## 许可证

Apache-2.0
