# FT-018-US-01 空状态引导与新建项目入口 — TDD 实施计划

> 一句话总结：把 US-01 的 5 条验收标准拆成 3 个可测行为任务，测试先行逐任务落地。
> 为什么现在做：技术方案已定（纯前端：新增 ProjectEmptyGuide 组件，项目 Tab 两视图接入），US 卡片与 AC 齐备，可以拆解开发。
> 已定／未定：已定——触发口径（本人且名下无项目）、组件拆分、看板渲染策略（tech-design.md）；未定——入口去向按推荐写法（图案库 /patterns）实现，待你开发前拍板，改了只返工入口断言。

开发进度：[develop-log.json](./FT-018-US-01-空状态引导与新建项目入口-develop-log.json)

## User Story 概述

作为织友，我想在名下没有项目时，打开「项目」Tab 就看到明确的空状态引导和「新建项目」入口，以便知道下一步去挑一个想织的图案，并马上开始。

验收标准（AC）：

- AC-1：已登录名下没有项目，打开自己主页的「项目」Tab（列表视图），页面显示空状态引导块，说清当前没有项目并给出下一步建议，替换现有单行文字。
- AC-2：空状态引导已显示时，引导块内含「新建项目」入口，点击后前往图案库（入口去向待拍板，当前按推荐写法 /patterns）。
- AC-3：名下没有项目的用户切换到看板视图，看板同样显示空状态引导，内容与列表视图一致，不报错。
- AC-4：用户名下有项目，列表与看板视图的项目内容不变，不显示引导块。
- AC-5：用户正在浏览别人的主页，不显示「新建项目」入口。

范围边界：纯前端引导，不依赖后端项目接口；项目创建本身属 FT-02，不在本 US。

## 进度概要

| 任务 | 名称 | 状态 |
|------|------|------|
| 1 | ProjectEmptyGuide 空状态引导块（文案＋新建项目入口） | 重构回归通过，等待人工确认 |
| 2 | NotebookPage 列表视图接入：本人无项目见引导，他人页不见 | 重构回归通过，等待人工确认 |
| 3 | NotebookPage 看板视图接入：看板无项目时显示同一引导 | 重构回归通过，等待人工确认 |

## 任务分解

### 任务 1: ProjectEmptyGuide 空状态引导块（文案＋新建项目入口）

#### 行为描述
对应 AC-1、AC-2。新增组件 `ProjectEmptyGuide`（无 props、无内部状态）：容器显示标题「还没有项目」与正文建议「挑一个想织的图案，开始你的第一个编织项目吧。」，内含「新建项目」入口链接，点击前往图案库 `/patterns`。样式沿用站点卡片风格（圆角、var(--card) 背景、居中排版）。

#### 测试用例（Red 目标）
- [x] **T1.1** 引导块渲染标题「还没有项目」与正文建议文案（对应 AC-1）
  `cd web-ui && pnpm vitest run src/components/ProjectEmptyGuide.test.tsx`
- [x] **T1.2** 引导块内含「新建项目」入口，点击后到达 /patterns 页面（对应 AC-2）
  `cd web-ui && pnpm vitest run src/components/ProjectEmptyGuide.test.tsx`
- [x] **T1.3** 容器与入口带约定 testid：project-empty-guide / empty-guide-new-project（技术前置，供 UI 自动化与单测定位）
  `cd web-ui && pnpm vitest run src/components/ProjectEmptyGuide.test.tsx`

#### 被测对象
- `web-ui/src/components/ProjectEmptyGuide.tsx`：新增默认导出组件 `ProjectEmptyGuide`（tech-design.md「引导块内容与入口」）

#### 交付物
- 测试：`web-ui/src/components/ProjectEmptyGuide.test.tsx`（新增）
- 实现：`web-ui/src/components/ProjectEmptyGuide.tsx`（新增）

### 任务 2: NotebookPage 列表视图接入：本人无项目见引导，他人页不见

#### 行为描述
对应 AC-1、AC-4、AC-5。`NotebookPage` 项目 Tab 增加触发判定 `showEmptyGuide = isOwner && userProjects.length === 0`：为真时列表视图渲染引导块，替换旧单行文字「还没有项目——先去图案库逛逛，挑一个想织的吧。」；为假时维持现有逻辑（含旧文字行），旧文字行代码不动。浏览他人主页（isOwner 为假）一律不显示引导块与入口。

#### 测试用例（Red 目标）
- [x] **T2.1** 已登录名下无项目（真实账号兜底场景 zhinv），列表视图显示引导块，旧单行文字不再出现（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.empty.test.tsx`
- [x] **T2.2** 已登录名下无项目，浏览他人主页（该主页同样无项目），不显示引导块，旧空状态文字保留（对应 AC-5）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.empty.test.tsx`
- [x] **T2.3** 未登录浏览他人主页（该主页无项目），不显示引导块，旧文字保留（对应 AC-5）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.empty.test.tsx`
- [x] **T2.4** 名下有项目的用户（woolenwhimsy），列表视图内容不变，不显示引导块（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.empty.test.tsx`

#### 被测对象
- `web-ui/src/pages/NotebookPage.tsx`：项目 Tab 列表分支接入引导，新增 `showEmptyGuide` 触发判定（tech-design.md「触发判定」「渲染分支」）

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.empty.test.tsx`（新增，mock useAuth 控制登录态，独立文件隔离，不动 FT-016 既有测试文件）
- 实现：`web-ui/src/pages/NotebookPage.tsx`（修改）

### 任务 3: NotebookPage 看板视图接入：看板无项目时显示同一引导

#### 行为描述
对应 AC-3、AC-4。看板视图分支接入同一判定：`showEmptyGuide` 为真渲染引导块、不渲染四栏 ProjectBoard；为假照常渲染 `<ProjectBoard projects={userProjects} />`。视图切换按钮在引导显示时照常渲染，切换后两视图看到同一引导。

#### 测试用例（Red 目标）
- [x] **T3.1** 已登录名下无项目，切到看板视图显示引导块，不渲染四栏看板，页面不报错（对应 AC-3）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.empty.test.tsx`
- [x] **T3.2** 看板视图的引导内容与列表视图一致（对应 AC-3）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.empty.test.tsx`
- [x] **T3.3** 名下有项目的用户切到看板，四栏看板照常渲染，不显示引导块（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.empty.test.tsx`

#### 被测对象
- `web-ui/src/pages/NotebookPage.tsx`：项目 Tab 看板分支接入引导（tech-design.md「渲染分支」）

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.empty.test.tsx`（扩展 T3.x 用例）
- 实现：`web-ui/src/pages/NotebookPage.tsx`（修改看板分支）

## AC 覆盖对照表

| AC | 覆盖的测试用例 |
|----|---------------|
| AC-1 | T1.1, T2.1 |
| AC-2 | T1.2 |
| AC-3 | T3.1, T3.2 |
| AC-4 | T2.4, T3.3 |
| AC-5 | T2.2, T2.3 |

5/5 条 AC 全部覆盖。T1.3 为技术前置（testid 约定），不直接对应 AC。AC-4 的 FT-016 既有 UI 用例回归（project-board、stalled-project-marking）在最终全量回归中执行，不属本拆解新增用例。

## 实施顺序建议

- 依赖链：任务 1 → 任务 2 → 任务 3（线性）
- 任务 1 立起引导组件，是任务 2、3 页面接入的基础
- 任务 3 复用任务 2 的触发判定，只改看板分支

## 风险与挑战

- 页面级测试需控制登录态：AuthContext 不支持注入 currentUser，测试文件用 vi.mock 替换 useAuth；为不影响 FT-016 既有测试，页面级用例独立放 `NotebookPage.empty.test.tsx`。
- 「无项目」测试路径用真实账号兜底场景（zhinv 不在 mock user-list.json，个人页兜底渲染、项目自然为空），与验收演示路径一致；mock 用户 yarnalchemy（u3，名下无项目）用于「他人主页」对照。
- 入口去向未拍板：当前按推荐写法 `/patterns` 实现，若改为页内横幅，T1.2、T1.3 断言需返工，其余任务不受影响。

## 变更模块总览

| 文件 | 动作 | 所属任务 |
|------|------|----------|
| web-ui/src/components/ProjectEmptyGuide.tsx | 新增 | 1 |
| web-ui/src/components/ProjectEmptyGuide.test.tsx | 新增 | 1 |
| web-ui/src/pages/NotebookPage.tsx | 修改（触发判定 + 两视图分支接入） | 2, 3 |
| web-ui/src/pages/NotebookPage.empty.test.tsx | 新增 | 2, 3 |

> 说明：tech-design.md「新增文件与改动点」表只列了组件与测试两文件；页面级 AC（1/3/4/5）需要页面级测试承载，故本拆解增加 `NotebookPage.empty.test.tsx`，实现文件范围与设计一致。
