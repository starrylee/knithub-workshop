# FT-016-US-01 列表/看板双视图切换与四栏看板 — TDD 实施计划

> 一句话总结：把 US-01 的 5 条验收标准拆成 6 个可测行为任务，测试先行逐任务落地。
> 为什么现在做：技术设计已完成（tech-design.md），视图记忆方案与组件拆分已定，可直接拆解。
> 已定／未定：组件结构与 localStorage 键已定；本 US 不含停滞标记（属 US-02，阈值未定，不阻塞本 US）。

开发进度：[develop-log.json](./FT-016-US-01-列表看板双视图切换与四栏看板-develop-log.json)

## User Story 概述

作为织友，我想在「项目」Tab 里切换列表视图和四栏看板，以便一屏看清所有项目的状态分布。

验收标准（AC）：

- AC-1：「项目」Tab 已打开，选择「看板」，页面显示想开始、进行中、暂停中、已完成四栏，项目按状态放入对应栏。
- AC-2：看板显示时，每栏栏头显示状态名和该栏项目数量。
- AC-3：某栏没有项目，该栏显示空状态提示，数量显示为 0，不报错。
- AC-4：切回「列表」，列表视图恢复，内容与切换前一致。
- AC-5：切换到看板后离开页面再回来，页面仍使用看板视图。

范围边界：只做视图切换与只读看板。停滞标记（isStalled / STALL_THRESHOLD_DAYS）属 US-02，本 US 不实现；状态切换随 FT-02 交付，看板卡片只读。

## 进度概要

| 任务 | 名称 | 状态 |
|------|------|------|
| 1 | 测试基础设施与列表视图基线 | 重构回归通过，等待人工确认 |
| 2 | 视图切换按钮与四栏看板 | 重构回归通过，等待人工确认 |
| 3 | 栏头状态名与数量 | 重构回归通过，等待人工确认 |
| 4 | 空栏空状态提示 | 重构回归通过，等待人工确认 |
| 5 | 切回列表恢复原内容 | 重构回归通过，等待人工确认 |
| 6 | 视图选择持久化 | 重构回归通过，等待人工确认 |

## 任务分解

### 任务 1: 测试基础设施与列表视图基线

#### 行为描述
技术前置：web-ui 目前没有任何测试框架。先搭好 Vitest + Testing Library 单元跑测试环境，并固化「列表视图」的现有行为基线，作为任务 5（AC-4 切换后内容一致）的比对参照。

#### 测试用例（Red 目标）
- [x] **T1.1** 执行 `pnpm test` 能运行 NotebookPage 冒烟测试：在 MemoryRouter 下渲染 `/users/woolenwhimsy` 不报错（技术前置）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T1.2** 列表视图基线：默认「项目」Tab 下，「进行中的项目」分组含 2 个进行中项目、「已完成」分组含 2 个已完成项目（对应 AC-4，作为切换前后比对基线）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`

#### 被测对象
- web-ui 测试基础设施：`vitest.config.ts`（独立配置，不复用带 Figma 插件的 vite.config.ts）、`package.json` 的 test 脚本与 devDependencies
- 现有组件 `web-ui/src/pages/NotebookPage.tsx`（只测不改）

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.view.test.tsx`（基线部分）
- 实现：`web-ui/vitest.config.ts`、`web-ui/package.json`（新增 vitest / jsdom / @testing-library/react / @testing-library/dom 与 test 脚本）

### 任务 2: 视图切换按钮与四栏看板

#### 行为描述
对应 AC-1。「项目」Tab 内提供「列表 / 看板」两个切换按钮，默认列表；点「看板」后显示想开始、进行中、暂停中、已完成四栏，项目按状态进栏，且同一时刻只显示一种视图。

#### 测试用例（Red 目标）
- [x] **T2.1** 「项目」Tab 显示「列表」「看板」两个切换按钮，默认选中「列表」（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T2.2** 点「看板」后，页面按顺序出现「想开始、进行中、暂停中、已完成」四栏（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T2.3** 进行中项目（Autumn Ridgeline Sweater、Linen Stitch Cowl）出现在「进行中」栏（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T2.4** 已完成项目（Harbor Heel Socks、Snowfield Stranded Hat）出现在「已完成」栏（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T2.5** 切到看板后，列表分组标题「进行中的项目」「已完成」不再显示（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`

#### 被测对象
- 新增组件 `web-ui/src/components/ProjectBoard.tsx`：导出 `ProjectBoard` 组件与 `PROJECT_COLUMNS`（四栏配置：todo/in-progress/on-hold/completed，栏头依次为想开始/进行中/暂停中/已完成，来自 tech-design.md「四栏配置与状态映射」）
- `web-ui/src/pages/NotebookPage.tsx`：项目 Tab 内容区加视图状态（`type ProjectView = "list" | "board"`）与切换按钮，按视图二选一渲染

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.view.test.tsx`（T2.x 用例）
- 实现：`web-ui/src/components/ProjectBoard.tsx`（新增）、`web-ui/src/pages/NotebookPage.tsx`（修改）

### 任务 3: 栏头状态名与数量

#### 行为描述
对应 AC-2。看板每栏栏头显示状态名和该栏项目数量，数量与该状态的实际项目数一致。

#### 测试用例（Red 目标）
- [x] **T3.1** 每栏栏头显示状态名「想开始 / 进行中 / 暂停中 / 已完成」（对应 AC-2）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T3.2** 「进行中」栏头数量为 2，与该状态项目数一致（对应 AC-2）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T3.3** 「已完成」栏头数量为 2（对应 AC-2）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T3.4** 「想开始」「暂停中」栏头数量为 0（对应 AC-2）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`

#### 被测对象
- `ProjectBoard` 栏头渲染（状态名 + 数量徽标），数量按 `PROJECT_COLUMNS` 的 slug 对 `userProjects` 过滤计数

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.view.test.tsx`（T3.x 用例）
- 实现：`web-ui/src/components/ProjectBoard.tsx`（修改）

### 任务 4: 空栏空状态提示

#### 行为描述
对应 AC-3。演示数据只有进行中、已完成两栏有项目，「想开始」「暂停中」恒为空（tech-design.md 已确认属预期）。空栏要显示空状态提示、数量为 0，页面不报错。

#### 测试用例（Red 目标）
- [x] **T4.1** 没有项目的栏显示空状态提示文案（对应 AC-3）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T4.2** 空栏数量显示为 0（对应 AC-3）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T4.3** 存在空栏时页面渲染完整不报错，有项目的栏正常显示（对应 AC-3）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`

#### 被测对象
- `ProjectBoard` 空栏分支：栏内项目数为 0 时渲染空状态提示

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.view.test.tsx`（T4.x 用例）
- 实现：`web-ui/src/components/ProjectBoard.tsx`（修改）

### 任务 5: 切回列表恢复原内容

#### 行为描述
对应 AC-4。用户从列表切到看板、再切回列表后，列表视图恢复，内容与切换前一致；其余 Tab 不受影响。

#### 测试用例（Red 目标）
- [x] **T5.1** 切到看板再切回「列表」后，四栏消失（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T5.2** 切回「列表」后，分组标题与项目卡片和切换前一致（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T5.3** 视图切换后切到「队列」Tab，队列内容正常显示（技术前置，守护 tech-design DoD-10「其余 Tab 不受影响」）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`

#### 被测对象
- `NotebookPage` 视图二选一渲染：切回 list 时完整走原列表渲染分支（原 JSX 不重构、不删减）

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.view.test.tsx`（T5.x 用例）
- 实现：`web-ui/src/pages/NotebookPage.tsx`（修改）

### 任务 6: 视图选择持久化

#### 行为描述
对应 AC-5。视图选择写入 localStorage（键 `knithub.notebook.view`，取值 `list` / `board`），首次渲染惰性读取；离开页面再回来仍是上次选择的视图。读写失败（如隐私模式）回落列表视图，不报错（tech-design DoD-6）。

#### 测试用例（Red 目标）
- [x] **T6.1** 切到看板后，localStorage 键 `knithub.notebook.view` 写入 `board`（对应 AC-5）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T6.2** 切到看板后卸载组件再重新挂载（模拟离开页面再回来），仍显示看板视图（对应 AC-5）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T6.3** 切回列表后 localStorage 更新为 `list`，重新挂载显示列表视图（对应 AC-5）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T6.4** localStorage 读取抛异常时，回落列表视图且页面不报错（对应 AC-5 边界，tech-design DoD-6）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`

#### 被测对象
- `NotebookPage` 视图状态初始化与切换写入：惰性读 `localStorage.getItem("knithub.notebook.view")`，切换时 `setItem`，读写均包 try/catch，异常回落 `list`

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.view.test.tsx`（T6.x 用例）
- 实现：`web-ui/src/pages/NotebookPage.tsx`（修改）

## AC 覆盖对照表

| AC | 覆盖的测试用例 |
|----|---------------|
| AC-1 | T2.1, T2.2, T2.3, T2.4, T2.5 |
| AC-2 | T3.1, T3.2, T3.3, T3.4 |
| AC-3 | T4.1, T4.2, T4.3 |
| AC-4 | T1.2, T5.1, T5.2 |
| AC-5 | T6.1, T6.2, T6.3, T6.4 |

5/5 条 AC 全部覆盖。T1.1、T5.3 为技术前置（测试基础设施 / 回归守护），不对应 AC。

## 实施顺序建议

- 依赖链：任务 1 → 任务 2 → 任务 3 → 任务 4 → 任务 5 → 任务 6（线性）
- 任务 1 是纯技术前置，必须先做，否则后续测试无法运行
- 任务 2 先立起看板骨架，任务 3/4 在其上补栏头与空态，任务 5/6 补切换恢复与持久化

## 风险与挑战

- web-ui 首次引入单元测试框架：vitest 需独立配置（vite.config.ts 含 Figma 专用插件，不复用），依赖安装走 npm registry（已验证可达）。
- 演示数据没有「想开始 / 暂停中」状态的项目，空栏测试恰好复用真实数据验证 AC-3，无需造数。
- localStorage 在 jsdom 中默认可用，T6.4 需 mock `localStorage.getItem` 抛异常验证回落。

## 变更模块总览

| 文件 | 动作 | 所属任务 |
|------|------|----------|
| web-ui/package.json | 修改（test 脚本 + 测试 devDeps） | 1 |
| web-ui/vitest.config.ts | 新增 | 1 |
| web-ui/src/pages/NotebookPage.view.test.tsx | 新增 | 1~6 |
| web-ui/src/components/ProjectBoard.tsx | 新增 | 2~4 |
| web-ui/src/pages/NotebookPage.tsx | 修改（视图切换 + 持久化） | 2, 5, 6 |
