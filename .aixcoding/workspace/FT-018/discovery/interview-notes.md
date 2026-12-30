# FT-018 访谈笔记：自动补齐业务分析

> 一句话总结：你直接要求拆分故事，业务需求缺失，按编排规则先自动补齐。结论均有代码证据，两项待你拍板。

Feature ID: FT-018

## 本次分析如何触发

你的指令是「请帮我对 FT-018 拆分用户故事」。当时业务需求文档缺失，按编排规则先自动补齐业务分析，再执行拆分。没有进行面对面访谈，以下决策均为基于代码库证据的 AI 推荐，如与你的意图不符请直接指出。

## 代码库证据

| 事实 | 来源 |
|------|------|
| 空状态现仅一行文字「还没有项目——先去图案库逛逛」，无可点击入口 | web-ui/src/pages/NotebookPage.tsx |
| 看板每栏「暂无项目」提示已由 FT-016 交付 | web-ui/src/components/ProjectBoard.tsx |
| 项目接口未实现，随 FT-02 交付 | server/src/main/java/com/knithub/server/project/ProjectController.java |
| 已有「图案详情 → 开始新项目 → 页内横幅」流程，横幅依赖图案参数触发 | web-ui/src/pages/PatternDetailPage.tsx、NotebookPage.tsx |
| 演示账号 woolenwhimsy 名下 4 个项目、threadcountess 1 个；真实账号 zhinv 兜底渲染后无项目 | web-ui/src/data/project-list.json、NotebookPage.tsx |
| 页面已有「是否本人」判定，可用于区分入口展示 | web-ui/src/pages/NotebookPage.tsx |

## 决策与理由

结论清单以 business-requirements.md 的「做什么」为准，此处只记理由。

| 决策 | 理由 |
|------|------|
| 入口推荐前往图案库 | 已有「挑图案 → 开始新项目」流程可复用；页内横幅方式与项目接口未实现的现状冲突 |
| 引导只在自己主页出现 | 浏览别人页面时给「新建项目」入口没有意义，本人判定已存在 |
| 列表与看板都显示引导 | FT-016 已引入双视图，只改列表会漏掉看板视图的用户 |
| 不做真正的项目创建 | 项目接口属 FT-02 且未交付，本特性定位是「知道下一步做什么」 |

## 假设与待澄清

- 假设本特性纯前端、不与 FT-02 联动；若你想联动，请直接指出。
- 两项待拍板汇总在 business-requirements.md 的「还没定的」表，含谁定、何时定、不定的影响。