# FT-011 三要素分析（拆分准备）

> 一句话总结：FT-011 给个人页「项目」Tab 加只读看板视图，三要素与边界继承 FT-010 已确认结论，拆分输入齐备。

做什么：合成 Who / What / Why 与 Feature 边界，作为拆分输入。为什么现在：用户故事拆分的前置。已定：全部边界决策；未定：优先级（PO 排期时定，不定的影响是总体计划排序）。

## Who / What / Why

| 要素 | 结论 |
|---|---|
| Who | 已登录的织友用户；在个人页看自己的项目，本期只看不改 |
| What | 「项目」Tab 加「列表 / 看板」切换器；看板按状态四栏（待开始 / 进行中 / 暂停 / 已完成）陈列项目，卡片显示名称 / 进度 / 更新时间，点卡片进详情 |
| Why | 项目一多，现有两段列表要逐个点开；看板总览让人一屏看完状态分布与进度 |

## Feature 边界

一句话：只读、只看自己的项目、只覆盖个人页「项目」Tab。拖拽改状态、搜索筛选、分页、打卡式健康度（依赖 FT-03）、项目 API（FT-02 交付）都不在本期。完整边界见 [business-requirements.md「边界与约束」](../discovery/business-requirements.md)。

## 附：相关文档

- 业务需求：[business-requirements.md](../discovery/business-requirements.md)
- 访谈记录：[interview-notes.md](../discovery/interview-notes.md)