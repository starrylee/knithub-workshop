# FT-019 技术方案：看板拖拽切换项目状态

> 一句话总结：纯前端改动，看板卡片可拖拽，跨栏放下即切换状态，结果存 localStorage，刷新后保持。
> 为什么现在做：看板已上线但只能看不能动，拖拽是全站第一个改状态入口。
> 已定：组件改动点、存储设计、拖拽权限。未定：Q1-Q4 四项口径按推荐方案落地，你可推翻（见「还没定的」）。

Feature ID: FT-019
覆盖故事：[FT-019-US-01](../user_stories/FT-019-US-01.md)

## 总体概述

背景、范围边界与非功能需求见 [02-total-overview.md](02-total-overview.md)。一句话：只做前端，列表零改动，看板从只读升级为可拖拽。

## Code Research 摘要

调研明细见 [01-research-notes.md](01-research-notes.md)。要点：

- 看板在 web-ui/src/components/ProjectBoard.tsx，四栏配置与卡片注释「不响应拖拽」是升级点。
- 项目数据来自 import 的 project-list.json，列表与看板共用，运行时无法写回文件。
- 后端项目域是空壳，无状态 API；localStorage 持久化与纯函数导出均有 FT-016 先例。

## 页面与组件设计

### 组件树

```
NotebookPage（改）
└─ 项目 Tab 内容区
   ├─ 列表视图：现有分组与 ProjectCard，零改动（数据源换成合成数据）
   └─ 看板视图：ProjectBoard（改，本人访问时可拖）
      └─ 栏容器 × 4（拖放目标）
         ├─ 栏头：状态名 + 数量（不变）
         └─ BoardCard × n（本人访问时 draggable，带 data-project-id）
```

### 文件改动点

| 文件 | 改动 | 内容 |
|------|------|------|
| web-ui/src/components/ProjectBoard.tsx | 修改 | 看板加可选拖拽回调；卡片可拖、栏可放；导出覆盖层三个纯函数 |
| web-ui/src/pages/NotebookPage.tsx | 修改 | 演示数据与覆盖层合成；isOwner 时传拖拽回调 |
| web-ui/src/components/ProjectBoard.test.tsx | 修改 | 追加覆盖层纯函数与拖拽行为用例 |

### 数据流与状态

```mermaid
flowchart LR
  J[project-list.json 演示数据] --> M[applyStatusOverrides 合成]
  S[localStorage 覆盖层] --> M
  M --> F[按 pageUser.id 过滤]
  F --> L[列表视图]
  F --> B[看板视图]
  B -- 拖拽放下 --> W[writeStatusOverride + 更新状态]
  W --> S
```

- NotebookPage 新增状态 `statusOverrides`：初始按 pageUser.username 读取 localStorage；个人页用户名变化时重读，防止跨用户串数据。
- `userProjects` 改为对合成结果过滤，列表与看板继续共用，状态天然一致。
- 拖拽回调 `handleMoveProject(projectId, slug)`：写 localStorage、更新状态，一步完成。

### 存储设计

- 键：`knithub.notebook.project-status.<username>`（沿用 knithub.notebook.* 前缀，按用户名隔离）。
- 值：JSON 对象，projectId → 栏 slug，如 `{"proj1": "on-hold"}`；每次跨栏放下全量覆盖写入。
- 读规则：解析失败返回空对象；只保留值为四个合法 slug 的条目，其余忽略。
- 写规则：读-改-写；失败（如隐私模式）静默放弃，本次会话内切换仍生效，刷新后不保持。

### 拖拽交互细节

- 卡片：仅在传入拖拽回调时渲染 `draggable`；dragstart 把 projectId 写入 dataTransfer（`text/plain`），`effectAllowed = "move"`；根节点加 `data-project-id` 供测试定位。
- 栏：dragover 时 `preventDefault` 允许放下，并用栏色高亮边框；dragleave、drop、dragend 时清除高亮。
- drop：读 projectId，项目不存在或目标栏与当前栏相同则忽略；否则调拖拽回调。
- 未传回调（访客、他人页面、未登录）：不渲染 draggable、不绑放下处理，行为与 FT-016 完全一致。

### 对列表视图的影响（明示）

- 列表只渲染「进行中 / 已完成」两组。项目拖到「想开始 / 暂停中」后，在列表视图中不再显示。这是同一数据源的自然结果，本特性不为列表加分组。
- 因此「列表状态同步」的验证口径：进行中 ↔ 已完成 互切（两组在列表均可见）。

## API 设计

无新增、无修改。理由：项目接口与状态接口属 FT-02（ProjectController 为空壳），本特性纯前端。FT-02 交付后把数据源从 import json 换成接口、删除覆盖层，看板组件与拖拽交互不动。

## 数据模型变更

- 后端：无 Entity / DTO / Enum 变更。
- 前端：无新增类型；复用现有 `ProjectColumnSlug` 与 `BoardProject`。
- 数据文件：project-list.json 不改。

## 验收标准 DoD

| # | 验收条件 | 优先级 | 验证方式 |
|---|----------|:------:|----------|
| 1 | 已登录在本页看板把卡片拖到另一栏并松开，卡片进目标栏、状态切换 | P0 | UI 自动化 |
| 2 | 切换后刷新页面，项目仍在新栏 | P0 | UI 自动化 |
| 3 | 四栏自由互切，含「已完成」拖回其它栏 | P0 | UI 自动化 |
| 4 | 卡片同栏内拖动并原地放下，页面不变、不报错 | P0 | 单元测试 + UI 自动化 |
| 5 | 切换后列表视图状态标签与看板一致（进行中 ↔ 已完成口径） | P0 | UI 自动化 |
| 6 | 未登录或看他人个人页时卡片不可拖，看板保持只读 | P0 | UI 自动化 |
| 7 | 项目拖到「想开始 / 暂停中」后，列表视图不再显示该项目，不报错 | P1 | UI 自动化 |
| 8 | localStorage 不可用时，拖拽本次会话仍可用、不报错，刷新后不保持 | P1 | 手工验证 |
| 9 | FT-016 既有能力与其它 Tab 不受影响，构建与全部既有单测通过 | P0 | 命令行构建 + 回归 |

第 7 条是「对列表视图的影响」一节的固化，防止被当成缺陷重复讨论。

## 还没定的

以下四项按业务需求「还没定的」推荐方案落地，故事卡也按推荐写法。你要推翻任何一项，请在开发开始前告知。

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|:----:|------|------|--------|------------|
| 1 | 四栏自由互切、无状态机（含已完成拖回） | 你 | 开发开始前 | 推翻则需加切换规则与校验，DoD 第 3 条改口径 |
| 2 | 持久化走 localStorage，不做后端状态接口 | 你 | 开发开始前 | 推翻则跨入 FT-02 范围，工作量与依赖显著变化 |
| 3 | 本迭代只做鼠标拖拽，触屏 / 键盘不做 | 你 | 开发开始前 | 推翻则改选 @dnd-kit 类库，交互层重写 |
| 4 | 同栏原地放下静默忽略 | 你 | 开发开始前 | 推翻则需加提示反馈，DoD 第 4 条改口径 |

## 附：相关文档

- 架构决策：[architecture-decisions.md](architecture-decisions.md)
- 业务需求：[business-requirements.md](../discovery/business-requirements.md)
- 用户故事：[FT-019-US-01.md](../user_stories/FT-019-US-01.md)
- 调研笔记：[01-research-notes.md](01-research-notes.md)
- 总体概述：[02-total-overview.md](02-total-overview.md)
