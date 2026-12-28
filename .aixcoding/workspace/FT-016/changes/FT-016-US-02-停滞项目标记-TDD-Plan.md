# FT-016-US-02 停滞项目标记 — TDD 实施计划

> 一句话总结：把 US-02 的 4 条验收标准拆成 3 个可测行为任务，测试先行逐任务落地。
> 为什么现在做：US-01 看板已实现并验证；停滞阈值已确认 14 天，卡点解除，可以拆解。
> 已定／未定：已定——停滞阈值 14 天、判定规则遵循 tech-design.md；未定——是否补演示样本（不阻塞本 US）。

开发进度：[develop-log.json](./FT-016-US-02-停滞项目标记-develop-log.json)

## User Story 概述

作为织友，我想在看板里看到久未更新的进行中项目被标记出来，以便一眼看出哪些项目被搁置了。

验收标准（AC）：

- AC-1：一个进行中项目超过阈值天数未更新，当看板显示时，该项目卡片带「停滞」标记。
- AC-2：一个进行中项目在阈值天数内有更新，则不带停滞标记。
- AC-3：项目处于想开始、暂停中、已完成任一状态，无论多久未更新都不带停滞标记。
- AC-4：用户处于列表视图时，不显示停滞标记，标记只出现在看板。

范围边界：停滞判定与标记只影响看板视图，列表视图零改动。演示样本补充（想开始/暂停中项目、刷新进行中样本的 lastUpdated）是未定事项，不属本 US。

## 停滞标记规则（判定依据）

- 阈值：`STALL_THRESHOLD_DAYS = 14`（推荐值，用户 2026-12-28 确认）。
- 仅「进行中」参与判定，其他状态一律不标（AC-3）。
- 距当前时间满天数 ≥ 阈值（含恰好等于阈值）即标「停滞」；阈值内有更新不标。
- lastUpdated 缺失或无法解析时不标，避免误标。
- 纯函数 `isStalled(project, now?)` 只在看板卡片渲染时调用，列表视图不调用。

## 进度概要

| 任务 | 名称 | 状态 |
|------|------|------|
| 1 | 停滞判定纯函数 isStalled | 重构回归通过，等待人工确认 |
| 2 | 看板卡片停滞徽章 | 重构回归通过，等待人工确认 |
| 3 | 列表视图不显示停滞标记 | 重构回归通过，等待人工确认 |

## 任务分解

### 任务 1: 停滞判定纯函数 isStalled

#### 行为描述
对应 AC-1、AC-2、AC-3。`ProjectBoard.tsx` 导出阈值常量与判定纯函数：仅进行中参与判定；距当前满天数 ≥ 14（含恰好 14 天）返回 true，否则 false；lastUpdated 缺失或无法解析返回 false。

#### 测试用例（Red 目标）
- [x] **T1.1** `STALL_THRESHOLD_DAYS` 被导出且等于 14（技术前置，设计约束）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T1.2** 进行中且 lastUpdated 距今 15 天 → 判定停滞（对应 AC-1）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T1.3** 进行中且 lastUpdated 恰好距今 14 天 → 判定停滞（边界，含阈值）（对应 AC-1）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T1.4** 进行中且 lastUpdated 距今 13 天 → 不判定停滞（对应 AC-2）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T1.5** 进行中且 lastUpdated 缺失或无法解析 → 不判定停滞（技术前置，避免误标）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T1.6** 想开始/暂停中/已完成且 lastUpdated 久远 → 均不判定停滞（对应 AC-3）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`

#### 被测对象
- `web-ui/src/components/ProjectBoard.tsx`：新增导出 `STALL_THRESHOLD_DAYS` 常量与 `isStalled(project: BoardProject, now?: Date): boolean` 纯函数（tech-design.md「停滞判定规则」）

#### 交付物
- 测试：`web-ui/src/components/ProjectBoard.test.tsx`（新增）
- 实现：`web-ui/src/components/ProjectBoard.tsx`（新增常量与纯函数）

### 任务 2: 看板卡片停滞徽章

#### 行为描述
对应 AC-1、AC-2、AC-3。`ProjectBoard` 渲染看板卡片时调用 `isStalled`：停滞的进行中项目卡片带「停滞」徽章；阈值内有更新或其他状态不带徽章。

#### 测试用例（Red 目标）
- [x] **T2.1** 进行中且超过阈值未更新的项目，卡片显示「停滞」徽章（对应 AC-1）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T2.2** 进行中且阈值内有更新的项目，卡片无徽章（对应 AC-2）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T2.3** 想开始/暂停中/已完成且 lastUpdated 久远的项目，卡片无徽章（对应 AC-3）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`
- [x] **T2.4** 进行中且 lastUpdated 缺失的项目，卡片无徽章（技术前置，避免误标）
  `cd web-ui && pnpm vitest run src/components/ProjectBoard.test.tsx`

#### 被测对象
- `ProjectBoard` 组件的 `BoardCard` 渲染：内部调用 `isStalled`，停滞时渲染「停滞」徽章

#### 交付物
- 测试：`web-ui/src/components/ProjectBoard.test.tsx`（T2.x 用例）
- 实现：`web-ui/src/components/ProjectBoard.tsx`（BoardCard 徽章分支）

### 任务 3: 列表视图不显示停滞标记

#### 行为描述
对应 AC-4。列表视图不调用 `isStalled`，页面不出现「停滞」字样；切到看板后停滞项目卡片出现徽章，切回列表徽章消失。本任务以回归守护为主：AC-4 行为由任务 2 的看板渲染与原有列表零改动天然满足，预期测试直接通过，不新增生产代码。

#### 测试用例（Red 目标）
- [x] **T3.1** 列表视图下（演示数据含久未更新的进行中项目），页面不出现「停滞」字样（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T3.2** 切到看板后，「进行中」栏久未更新的项目卡片带「停滞」徽章（对应 AC-1，页面级）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`
- [x] **T3.3** 切回列表后，「停滞」徽章消失（对应 AC-4）
  `cd web-ui && pnpm vitest run src/pages/NotebookPage.view.test.tsx`

#### 被测对象
- `NotebookPage` 视图二选一渲染：列表分支不引入停滞判定；看板分支经 `ProjectBoard` 渲染徽章

#### 交付物
- 测试：`web-ui/src/pages/NotebookPage.view.test.tsx`（新增 T3.x describe）
- 实现：无预期生产代码改动（列表分支保持零改动；若测试暴露泄漏再修）

## AC 覆盖对照表

| AC | 覆盖的测试用例 |
|----|---------------|
| AC-1 | T1.2, T1.3, T2.1, T3.2 |
| AC-2 | T1.4, T2.2 |
| AC-3 | T1.6, T2.3 |
| AC-4 | T3.1, T3.3 |

4/4 条 AC 全部覆盖。T1.1、T1.5、T2.4 为技术前置（设计约束 / 避免误标），不直接对应 AC。

## 实施顺序建议

- 依赖链：任务 1 → 任务 2 → 任务 3（线性）
- 任务 1 立起判定纯函数，是任务 2 徽章渲染的基础
- 任务 3 是视图隔离的回归守护，依赖任务 2 的徽章存在

## 风险与挑战

- 演示数据 lastUpdated 均为 2024 年，按当前时间两个进行中项目都会判定停滞——这是真实数据的结果，不是误标；是否刷新演示样本属未定事项第 2 条，若后续补样本，T3.2 的页面级断言需同步调整。
- 「恰好 14 天」边界按满 24 小时整（向下取整）计算；纯函数测试显式传入 now，避免时间依赖。

## 变更模块总览

| 文件 | 动作 | 所属任务 |
|------|------|----------|
| web-ui/src/components/ProjectBoard.tsx | 修改（阈值常量 + isStalled + 徽章） | 1, 2 |
| web-ui/src/components/ProjectBoard.test.tsx | 新增 | 1, 2 |
| web-ui/src/pages/NotebookPage.view.test.tsx | 修改（新增 T3.x 回归守护） | 3 |