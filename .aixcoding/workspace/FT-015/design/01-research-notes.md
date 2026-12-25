# FT-015 Code Research 摘要（Phase 1 checkpoint）

做什么：记录 FT-015 技术设计前的代码探索结论。
为什么：方案要贴着现状做，能复用不重造。
定了什么：改动面只在前端演示数据层，后端零改动；已定。

## 场景一：「项目」Tab 现状

来源：`web-ui/src/pages/NotebookPage.tsx`（457 行）。

- Tab 结构：`projects / queue / stash / following` 四个，`useState` 管理，支持 `?tab=` 参数（L27）。
- 「项目」Tab 现状：按状态分两段陈列——`inProgress` 与 `completed` 两个数组各渲染一个 section（L69-71、L190-209）。
- 空态已有：两段都空时显示「还没有项目——先去图案库逛逛，挑一个想织的吧。」（L210-214）。
- `ProjectCard` 组件（L363-432）：显示图案名称、状态徽标（`statusLabels`/`statusColors`）、进度条（仅 in-progress）、备注、最近更新日期。
- 视图切换入口：现状无任何切换控件，需新增。

## 场景二：项目数据源

来源：`web-ui/src/data/project-list.json`（5 条）。

- 状态只有 `in-progress`、`completed` 两种；`statusLabels` 另含 `queued` 但数据未用。
- u1 有 4 条（proj1 in-progress 65% / proj2 completed / proj3 in-progress 30% / proj4 completed），u2 有 1 条。
- 字段：id、userId、patternId、patternName、status、startDate、progress、notes、photos、isPublished、lastUpdated。
- 结论：看板「未开始/搁置」两栏会空——**演示数据需补两条样例**（对应 feature-prep 的 P1，架构师裁定：补）。

## 场景三：后端领域模型

来源：`server/src/main/java/com/knithub/server/domain/Project.java`、`project/ProjectController.java`。

- 均为空占位类，TODO 标注 FT-02 阶段 7~8 落地。
- 规划状态：`todo / in_progress / on_hold / done`（snake_case），四栏自由互切、无状态机。
- 结论：FT-015 不动后端；前端四栏命名对齐后端规划，FT-02 交付后换数据源即无缝衔接。

## 场景四：视图记忆（localStorage）

来源：`web-ui/src` 全量 grep。

- 现状无任何 `localStorage`/`sessionStorage` 使用，FT-015 是首个使用方，无既有封装可复用。
- 登录态为内存态 + HttpOnly Cookie（`AuthContext.tsx`），刷新即失——与视图记忆互不影响。
- 结论：视图记忆用 localStorage 直写，无需引库、无需新封装层。

## 场景五：自动化测试约定

来源：`test-automation/`。

- UI 测试：behave + Playwright，`.feature` 放 `features/ui/`，POM 放 `pages/`（已有 `notebook_page.py`）。
- 选择器约定：CSS 选择器直溯源码（如 `main div.py-10 h1`），**不使用 data-testid**；每条 Scenario 带 `@AC-N` 标签与 source 注释。
- 结论：FT-015 的 UI 测试沿用该约定；看板控件需要可被 CSS 选择的稳定结构。

## 场景六：前端工程约定

来源：`web-ui/AGENTS.md`、`package.json`。

- React 19 + Vite 8 + Tailwind v4 + TypeScript 5.7，pnpm 管理，oxfmt 格式化。
- 样式走 Tailwind 工具类 + CSS 变量（`--card`/`--border`/`--primary`/`--muted-foreground`），标题字体 Lora serif。
- 无状态管理库、无前端测试框架；组件默认导出。

## 剩余待探索项

无——六个场景已覆盖 US-01（看板与切换）与 US-02（视图记忆）的全部技术触点。