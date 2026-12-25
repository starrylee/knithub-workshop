# FT-013 架构决策：六条 ADR，纯前端改动，看板独立组件

做什么：定下切换器、看板、视图记忆的实现方式与取舍。为什么现在做：技术设计先把选型固定，开发阶段照此实现。已定：六条决策全部给出；未定：特性优先级（PO 排期时定，不影响本文件）。

## ADR-1 改动范围只动前端，数据源沿用本地 JSON

- 问题：看板数据从哪来？
- 方案：继续用 `web-ui/src/data/project-list.json`（import 后按 userId 过滤），后端零改动。
- 理由：业务已定「后端项目接口（FT-02）交付后再切换」；`ProjectController.java`、`Project.java` 目前都是 stub，没有可接的接口。
- 后果：待开始 / 暂停两栏本期恒为 0，业务已认可；FT-02 交付后需另立故事切数据源并统一状态词汇。

## ADR-2 看板做成独立组件文件，页面只管状态

- 问题：看板实现放 NotebookPage.tsx 内部还是新组件文件？
- 方案：新建 `src/components/ProjectBoard.tsx`（四栏 + 卡片）与 `src/components/ProjectViewToggle.tsx`（切换器）；NotebookPage 只加视图状态与条件渲染。
- 理由：NotebookPage.tsx 已 457 行；看板有自己的内部结构（栏 / 卡片 / 空状态 / 横向滚动），独立文件便于单测式审阅与后续 FT-02 改数据源时只动一处。「页面专属子组件写页面文件内」的既有先例（ProjectCard）是几十行的小组件，看板是数百行体量，不适用。
- 后果：NotebookPage 增加约 15 行状态与条件渲染；列表的 ProjectCard 原位不动。

## ADR-3 视图记忆用 localStorage，键 knithub:project-view

- 问题：视图选择怎么存、键名是什么？
- 方案：localStorage，键 `knithub:project-view`，值 `list` / `board`。`useState` 惰性初始化读一次；切换时写入。读失败或值非法回落 `list`；写失败静默忽略。
- 理由：业务已定「浏览器本地存储，默认列表」；全前端无 localStorage 先例，命名约定本次定义，`knithub:` 前缀做命名空间防冲突；惰性初始化避免无谓写入和首屏闪动。
- 后果：项目内第一处 localStorage 使用；不跨设备同步（本期不做）；隐私模式等受限环境退化为默认列表，不报错。

## ADR-4 四栏映射只认前端现有状态词汇

- 问题：四栏怎么和数据里的 status 匹配？
- 方案：进行中栏匹配 `in-progress`，已完成栏匹配 `completed`；待开始 / 暂停栏本期无匹配状态（恒 0）。栏头颜色：进行中 `#C9973A`、已完成 `#4E7251`（复用现有 statusColors），待开始 `#7A6655`、暂停 `#9E8878`（两色均已在现有代码出现）。
- 理由：现有数据只有两种状态值；后端四状态（todo / in_progress / on_hold / done）还在注释规划阶段，词汇与前端不同（下划线 vs 连字符），现在强行匹配等于 FT-02 时返工。
- 后果：四栏结构固定；FT-02 切数据源时只改匹配规则；出现映射外状态值属数据契约违约，测试阶段按契约造数。

## ADR-5 看板卡片新建，不复用 ProjectCard

- 问题：看板卡片能否复用现有 ProjectCard？
- 方案：在 ProjectBoard.tsx 内新建轻量卡片，字段：项目名、状态徽章、进度（仅进行中，复用 `.progress-bar` / `.progress-fill` 样式）、最近更新日期。
- 理由：ProjectCard 是带图片、笔记、尺码针号的宽卡，不适配窄栏；两边字段集不同，复用要堆条件分支，还会把列表与看板行为耦在一起。
- 后果：两处卡片实现并存；列表 ProjectCard 保持原样，看板改动不影响列表现状。

## ADR-6 视图选择不进 URL

- 问题：视图选择要不要像 `?tab=` 一样进 URL？
- 方案：不进 URL，只用组件状态 + localStorage 两个来源。
- 理由：业务已定记忆走本地存储；进 URL 会引入第三个来源（URL / 存储 / 状态），凭空多出冲突裁决规则；看板只读、无详情页，不是可分享对象。
- 后果：视图无法通过链接分享（本期不需要）；将来要分享再升级成 URL 参数。

## 还没定的

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|---|---|---|---|---|
| 1 | 本特性优先级 | PO | 排期时 | 总体计划排序，不影响本文件决策 |

## 附：相关文档

- 技术方案：[tech-design.md](./tech-design.md)
- 调研摘要：[01-research-notes.md](./01-research-notes.md)