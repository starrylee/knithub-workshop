# FT-015 US-01 看板视图与双向切换 — TDD 实施计划

做什么：把 US-01 拆成可测行为任务，每个任务对应一组 AC 行为与 Red 目标测试用例。
为什么现在做：开发即将开始，测试先行，本 Plan 是实现阶段的输入与指引。
定了什么：四栏、只读、卡片内容已定；单测框架定为 vitest + Testing Library（前端首次引入测试框架）。

> 基于 User Story / 技术设计 / AC 生成的可测行为任务清单。
> 开发进度见同目录 [develop-log.json](./FT-015-US-01-看板视图与双向切换-develop-log.json)。

## User Story 概述

作为织友，我想要在「项目」Tab 里切换到四栏看板，以便一屏看清各状态的项目分布。

验收标准（US 卡片原文）：

- AC-1：在「项目」Tab 点击切换到「看板」，显示未开始/进行中/搁置/已完成四栏。
- AC-2：每个项目按自身状态归入且只归入一栏，栏头显示该栏项目数量，四栏数量之和等于项目总数。
- AC-3：看板卡片显示图案名称、状态、进度百分比、最近更新日期，且无编辑或改状态入口。
- AC-4：点击切换回「列表」，恢复列表陈列，项目数据不变。
- AC-5：没有项目或某栏为空时显示引导提示，不出现空白页。

范围说明：视图记忆（localStorage）属 US-02，不在本 Plan；本故事视图状态仅由组件内状态承载。看板只读，拖拽与编辑不在本期。

## 测试基础设施决定

前端无测试框架（Code Research 场景六已确认）。引入 vitest + @testing-library/react + jsdom 作为 devDependencies，跑单元/组件测试。端到端测试（.feature/behave）归 /harness-test，本链路不生成。

## 进度概要

| 任务 | 名称 | 状态 |
|------|------|------|
| 1 | 测试基础设施与演示数据四态覆盖 | ✅ 已完成 |
| 2 | 看板四栏归类与栏头计数 | ✅ 已完成 |
| 3 | 只读卡片内容 | ✅ 已完成 |
| 4 | 列表/看板双向切换 | ✅ 已完成 |
| 5 | 空态引导 | ✅ 已完成 |

## 任务分解

### 任务 1: 测试基础设施与演示数据四态覆盖（技术前置）

#### 行为描述

前端具备可运行的单元测试；演示数据覆盖四态（todo / in_progress / on_hold / done），为看板四栏演示与归类校验提供数据。技术前置，支撑 AC-2 的演示数据与 DoD-10。

#### 测试用例（Red 目标）

- [x] **T1.1** 全部项目状态都属于四值集合 {todo, in_progress, on_hold, done}，无旧 kebab-case 值残留（对应 AC-2，技术前置）
  `cd web-ui && pnpm vitest run src/data/project-list.test.ts`
- [x] **T1.2** u1 在四种状态下各至少有一条项目（对应 AC-2，技术前置）
  `cd web-ui && pnpm vitest run src/data/project-list.test.ts`
- [x] **T1.3** 新增样例 proj6/proj7 字段与现有条目一致：id、userId、patternId、patternName、status、progress、lastUpdated 齐全（对应 AC-2，技术前置）
  `cd web-ui && pnpm vitest run src/data/project-list.test.ts`

#### 被测对象

- `web-ui/src/data/project-list.json`（演示数据契约）
- `web-ui/vitest.config.ts`（测试基础设施，新增）

#### 交付物

- 测试：`web-ui/src/data/project-list.test.ts`
- 实现：`web-ui/src/data/project-list.json`（状态改名 + 补 proj6/proj7）、`web-ui/vitest.config.ts`、`web-ui/package.json`（test 脚本 + devDeps）

### 任务 2: 看板四栏归类与栏头计数

#### 行为描述

AC-1（四栏）+ AC-2（归类与计数）：给定一组项目，ProjectBoard 渲染未开始/进行中/搁置/已完成固定四栏；每个项目按自身状态归入且只归入一栏；栏头显示该栏数量，四栏数量之和等于项目总数。

#### 测试用例（Red 目标）

- [x] **T2.1** 渲染 ProjectBoard 显示四个栏头，依次为未开始、进行中、搁置、已完成（对应 AC-1）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T2.2** 状态为 todo 的项目只出现在「未开始」栏，不出现在其他三栏（对应 AC-2）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T2.3** 栏头数量等于该栏实际渲染的卡片数（对应 AC-2）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T2.4** 四栏栏头数量之和等于输入项目总数（对应 AC-2）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T2.5** 给定四态混合数据，每个项目在全板有且仅出现一次（对应 AC-2）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`

#### 被测对象

- `ProjectBoard` 组件（`web-ui/src/components/ProjectBoard.tsx`，新增，默认导出）——来自技术设计「前端路由与组件树」

#### 交付物

- 测试：`web-ui/src/components/ProjectBoard.test.tsx`
- 实现：`web-ui/src/components/ProjectBoard.tsx`

### 任务 3: 只读卡片内容

#### 行为描述

AC-3：给定看板卡片，显示图案名称、状态、进度百分比、最近更新日期，且无编辑或改状态入口。

#### 测试用例（Red 目标）

- [x] **T3.1** 卡片显示图案名称（对应 AC-3）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T3.2** 卡片显示状态文本（对应 AC-3）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T3.3** 卡片显示进度百分比（对应 AC-3）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T3.4** 卡片显示最近更新日期（对应 AC-3）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T3.5** 卡片内不存在按钮、链接、表单控件（只读，无编辑或改状态入口）（对应 AC-3）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`

#### 被测对象

- `ProjectBoard` 卡片渲染（同任务 2）

#### 交付物

- 测试：扩展 `web-ui/src/components/ProjectBoard.test.tsx`
- 实现：`web-ui/src/components/ProjectBoard.tsx`（补齐卡片字段）

### 任务 4: 列表/看板双向切换

#### 行为描述

AC-1（切换入口）+ AC-4（切回列表）：「项目」Tab 提供列表/看板切换控件；点击「看板」显示四栏；点击「列表」恢复列表陈列，项目数据不变。

#### 测试用例（Red 目标）

- [x] **T4.1** 进入「项目」Tab 默认显示列表视图（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.test.tsx`
- [x] **T4.2** 点击「看板」切换到看板，显示四栏（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.test.tsx`
- [x] **T4.3** 再点击「列表」恢复列表陈列（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.test.tsx`
- [x] **T4.4** 切换一轮后列表渲染内容与切换前一致，数据未被改动（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.test.tsx`
- [x] **T4.5** 切换控件只在「项目」Tab 出现，「队列」等其他 Tab 不出现（对应 AC-1）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.test.tsx`

#### 被测对象

- `NotebookPage` 视图状态与切换控件（`web-ui/src/pages/NotebookPage.tsx`，修改）

#### 交付物

- 测试：`web-ui/src/pages/NotebookPage.test.tsx`
- 实现：`web-ui/src/pages/NotebookPage.tsx`（视图状态、切换控件、按视图渲染）

### 任务 5: 空态引导

#### 行为描述

AC-5：没有任何项目时看板视图显示引导文案，不出现空白页；某栏为空时该栏显示「本栏暂无项目」。

#### 测试用例（Red 目标）

- [x] **T5.1** 无任何项目时，看板视图显示「还没有项目——先去图案库逛逛，挑一个想织的吧。」而非空白（对应 AC-5）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.test.tsx`
- [x] **T5.2** 有项目但某栏为空时，该栏显示「本栏暂无项目」（对应 AC-5）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T5.3** 有项目的栏不受空态引导影响，正常渲染卡片（对应 AC-5）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`

#### 被测对象

- `ProjectBoard` 空栏引导 + `NotebookPage` 全局空态

#### 交付物

- 测试：扩展 `ProjectBoard.test.tsx`（T5.2/T5.3）、`NotebookPage.test.tsx`（T5.1）
- 实现：`ProjectBoard.tsx`、`NotebookPage.tsx`

## AC 覆盖对照表

| AC | 覆盖的测试用例 |
|----|---------------|
| AC-1 | T2.1, T4.1, T4.2, T4.5 |
| AC-2 | T1.1–T1.3（前置）, T2.2–T2.5 |
| AC-3 | T3.1–T3.5 |
| AC-4 | T4.1, T4.3, T4.4 |
| AC-5 | T5.1–T5.3 |

5/5 条 AC 全部覆盖。

## 实施顺序建议

- 依赖链：任务 1 → 2 → 3 → 4 → 5（数据与组件先行，页面集成随后，空态收尾）。
- 风险前置：无高风险项——触点均为纯前端，后端零改动（ADR-1）。

## 风险与挑战

- 前端首次引入测试框架，vitest/RTL/React 19 组合可能遇到 act 环境或 peer 依赖问题；遇到在修复阶段解决，连续 3 次失败则阻塞上报。
- `toLocaleDateString("zh-CN")` 输出依赖运行时 ICU，测试用同一计算值断言，避免环境差异。
- oxfmt 格式化需覆盖新文件，收尾跑 `pnpm format` 并确认无意外 diff。

## 变更模块总览

| 文件 | 动作 | 所属任务 |
|------|------|----------|
| `web-ui/package.json` | 修改（test 脚本 + devDeps） | 1 |
| `web-ui/vitest.config.ts` | 新增 | 1 |
| `web-ui/src/data/project-list.json` | 修改 | 1 |
| `web-ui/src/data/project-list.test.ts` | 新增 | 1 |
| `web-ui/src/components/ProjectBoard.tsx` | 新增 | 2/3/5 |
| `web-ui/src/components/ProjectBoard.test.tsx` | 新增 | 2/3/5 |
| `web-ui/src/pages/NotebookPage.tsx` | 修改 | 4/5 |
| `web-ui/src/pages/NotebookPage.test.tsx` | 新增 | 4/5 |

## 附：相关文档

- US 卡片：`../user_stories/FT-015-US-01.md`
- 技术设计：`../design/tech-design.md`
- 架构决策：`../design/architecture-decisions.md`
- 进度日志：`./FT-015-US-01-看板视图与双向切换-develop-log.json`