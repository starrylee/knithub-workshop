# FT-018 技术方案：项目 Tab 空状态引导与新建项目入口

> 一句话总结：纯前端改动——新增空状态引导组件，项目 Tab 在「本人 + 名下无项目」时用它替换列表视图的旧文字行、并接管看板视图。
> 为什么现在做：新用户面对一行小字不知道下一步点哪；引导不依赖后端项目接口，可先落地。
> 已定：触发口径、组件拆分、看板渲染策略。未定：入口去向、演示方式（由你拍板，见「还没定的」）。

Feature ID: FT-018
覆盖故事：[FT-018-US-01](../user_stories/FT-018-US-01.md)

## 总体概述

背景、范围边界、非功能需求与使用场景流程图见 [02-total-overview.md](02-total-overview.md)。一句话：只做前端，有项目用户零影响，项目创建仍属 FT-02。

## Code Research 摘要

调研明细见 [01-research-notes.md](01-research-notes.md)。要点：

- 旧空状态文字在 web-ui/src/pages/NotebookPage.tsx 列表视图分支（「还没有项目——先去图案库逛逛」），仅一行、无入口。
- 看板在 web-ui/src/components/ProjectBoard.tsx，每栏空时显示「暂无项目」，FT-018 不改它。
- 本人判定 `isOwner` 与项目过滤 `userProjects` 均已在 NotebookPage 中存在，可直接复用。
- 图案库路由 `/patterns` 已存在；「图案详情 → 开始新项目」流程已存在，入口接上即可。
- 真实账号 zhinv 走个人页兜底渲染，项目自然为空，是空状态的现成演示路径。

## 架构决策

五条决策见 [architecture-decisions.md](architecture-decisions.md)：触发口径（ADR-1）、看板渲染策略（ADR-2）、入口实现（ADR-3）、组件落点（ADR-4）、与横幅共存（ADR-5）。

## 页面与组件设计

### 组件树

```
NotebookPage（改）
└─ 项目 Tab 内容区
   ├─ 视图切换（列表/看板按钮，不变）
   ├─ 列表视图
   │  ├─ 有项目：现有分组与 ProjectCard（不变）
   │  ├─ 本人且无项目：ProjectEmptyGuide（新增，替换旧文字行）
   │  └─ 非本人且无项目：旧文字行（不变）
   └─ 看板视图
      ├─ 有项目：ProjectBoard（不变）
      ├─ 本人且无项目：ProjectEmptyGuide（新增，不渲染四栏空看板）
      └─ 非本人且无项目：ProjectBoard（不变）
```

### 新增文件与改动点

| 文件 | 改动 | 内容 |
|------|------|------|
| web-ui/src/components/ProjectEmptyGuide.tsx | 新增 | 空状态引导块：文案 + 「新建项目」入口 |
| web-ui/src/components/ProjectEmptyGuide.test.tsx | 新增 | 组件单测：文案、入口链接与去向 |
| web-ui/src/pages/NotebookPage.tsx | 修改 | 项目 Tab 列表/看板两个分支接入引导，新增触发判定 |

ProjectEmptyGuide.tsx 导出默认组件 `ProjectEmptyGuide`，无 props、无内部状态。

### 触发判定（NotebookPage 内）

```tsx
const showEmptyGuide = isOwner && userProjects.length === 0;
```

- `isOwner`：复用现有判定（登录用户名 === 页面用户名），未登录时为 false。
- `userProjects`：复用现有过滤结果，口径为「名下全部项目」。
- 判定放在项目 Tab 内容区渲染前；其余 Tab 不参与。

### 引导块内容与入口（ProjectEmptyGuide）

| 元素 | 内容 | 说明 |
|------|------|------|
| 标题 | 还没有项目 | 说清现状 |
| 正文 | 挑一个想织的图案，开始你的第一个编织项目吧。 | 建议下一步 |
| 入口 | 「新建项目」，`<Link to="/patterns">` | 一次点击到图案库；带 `data-testid="empty-guide-new-project"` |
| 容器 | `data-testid="project-empty-guide"` | 供 UI 自动化与单测定位 |

样式沿用站点卡片风格（圆角、var(--card) 背景、居中排版），文案与 testid 以本表为准，测试按此断言。

### 渲染分支（NotebookPage 项目 Tab）

- 列表视图：`showEmptyGuide` 为真渲染引导块；否则维持现有逻辑（含旧文字行条件），旧文字行代码不动。
- 看板视图：`showEmptyGuide` 为真渲染引导块，不渲染 ProjectBoard；否则照常渲染 `<ProjectBoard projects={userProjects} />`。
- 视图切换按钮在引导显示时照常渲染，切换后两视图看到同一引导（满足 AC-3「内容与列表视图一致」）。
- `?new=` 横幅与引导可共存，不做互斥（ADR-5）。

## API 设计

无新增、无修改。理由：项目接口属 FT-02（ProjectController 为空壳），本特性纯前端引导。FT-02 交付后把数据源从 import json 换成后端接口，触发判定基于同一份项目数据，引导组件不变。

## 数据模型变更

- 后端：无 Entity/DTO/Enum 变更。
- 前端：无新增类型；不改 project-list.json 与 user-list.json。

## 验收条件 DoD

| # | 验收条件 | 优先级 | 验证方式 |
|---|----------|:------:|----------|
| 1 | 已登录且名下无项目，打开项目 Tab（列表视图）显示引导块，旧单行文字不再出现 | P0 | UI 自动化 + 单元测试 |
| 2 | 引导块内含「新建项目」入口，点击后到达图案库页（/patterns） | P0 | UI 自动化 |
| 3 | 名下无项目的用户切到看板视图，显示同一引导块，页面不报错 | P0 | UI 自动化 + 单元测试 |
| 4 | 名下有项目的用户，列表与看板内容不变，不显示引导块 | P0 | 单元测试 + FT-016 既有 UI 用例回归 |
| 5 | 浏览他人主页（含未登录）时不显示「新建项目」入口，旧空状态文字保持不变 | P0 | 单元测试 |
| 6 | 前端单元测试、类型检查与生产构建全部通过 | P0 | 命令行构建 |

DoD 与 AC 对应：AC-1→#1、AC-2→#2、AC-3→#3、AC-4→#4、AC-5→#5；#6 为工程质量门槛。第 4 条回归口径：FT-016 的 project-board、stalled-project-marking 两个 feature 用例（均用以有项目账号 woolenwhimsy 登录）应全部通过。

## 还没定的

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|:----:|------|------|--------|------------|
| 1 | 入口去向：图案库（推荐，本设计按此展开）还是页内横幅 | 你 | 开发前 | 引导组件入口部分与对应测试断言需返工，其余不受影响 |
| 2 | 演示「无项目」场景：zhinv 真实账号（推荐）还是准备无项目演示账号 | 你 | US-01 验收前 | 验收时无法向他人演示空状态 |

## 附：相关文档

- 架构决策：[architecture-decisions.md](architecture-decisions.md)
- 业务需求：[business-requirements.md](../discovery/business-requirements.md)
- 用户故事：[FT-018-US-01](../user_stories/FT-018-US-01.md)
- 调研笔记：[01-research-notes.md](01-research-notes.md)
- 总体概述：[02-total-overview.md](02-total-overview.md)
- 关联特性设计：[FT-016 tech-design.md](../../FT-016/design/tech-design.md)