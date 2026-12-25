# FT-016 技术方案：项目 Tab 列表/看板双视图切换

> 一句话总结：纯前端改动，给「项目」Tab 加视图切换、四栏只读看板与停滞标记。
> 为什么现在做：列表看不出状态分布与搁置项目，看板一屏解决；后端项目 API 未交付，先以演示数据落地。
> 已定：组件拆分、视图记忆方案。未定：停滞阈值天数、演示样本（都由你定）。

Feature ID: FT-016
覆盖故事：[FT-016-US-01](../user_stories/FT-016-US-01.md)、[FT-016-US-02](../user_stories/FT-016-US-02.md)

## 总体概述

背景、范围边界与非功能需求见 [02-total-overview.md](02-total-overview.md)。一句话：只做前端，列表零改动，看板只读。

## Code Research 摘要

调研明细见 [01-research-notes.md](01-research-notes.md)。要点：

- 项目 Tab 在 web-ui/src/pages/NotebookPage.tsx，现按「进行中/已完成」分组渲染。
- 演示数据 web-ui/src/data/project-list.json 含 status 与 lastUpdated，够用。
- 后端项目域是空壳，项目 API 随 FT-02 交付，本特性不涉及。

## 页面与组件设计

### 组件树

```
NotebookPage（改）
└─ 项目 Tab 内容区
   ├─ 视图切换（内联两个按钮：列表 / 看板）
   ├─ 列表视图：现有分组与 ProjectCard，零改动
   └─ 看板视图：ProjectBoard（新增）
      └─ BoardColumn × 4
         ├─ 栏头：状态名 + 该栏项目数
         ├─ BoardCard × n（紧凑卡片）
         └─ 空栏：空状态提示
```

### 新增文件与改动点

| 文件 | 改动 | 内容 |
|------|------|------|
| web-ui/src/components/ProjectBoard.tsx | 新增 | 四栏看板、BoardCard、四栏配置、停滞判定函数 |
| web-ui/src/pages/NotebookPage.tsx | 修改 | 项目 Tab 加视图切换按钮与视图状态，按视图二选一渲染 |

ProjectBoard.tsx 导出：`ProjectBoard` 组件、`PROJECT_COLUMNS`（四栏配置）、`STALL_THRESHOLD_DAYS`（阈值常量）、`isStalled`（停滞判定）。

### 四栏配置与状态映射

| 栏序 | 前端 slug | 栏头 | 颜色建议 | 后端对应（FT-02） |
|:----:|-----------|------|----------|-------------------|
| 1 | todo | 想开始 | #7A6655 | todo |
| 2 | in-progress | 进行中 | #C9973A（沿用） | in_progress |
| 3 | on-hold | 暂停中 | #6B7A8F | on_hold |
| 4 | completed | 已完成 | #4E7251（沿用） | done |

演示数据只有第 2、4 栏有项目；第 1、3 栏为空属预期（见「还没定的」第 2 条）。

### 看板卡片（BoardCard）

紧凑卡片，只读，显示：项目名、进度条（仅进行中）、停滞徽章（仅停滞项目）、最近更新日期。不放照片，不响应拖拽。

### 停滞判定规则

- 仅「进行中」项目参与判定；其他状态一律不标。
- 距今天数 ≥ 阈值天数（推荐 14，未定）即标「停滞」；阈值内有更新不标。
- lastUpdated 缺失或无法解析时不标，避免误标。
- 判定为纯函数 `isStalled(project, now?)`，只在渲染看板卡片时调用；列表视图不调用。

### 视图记忆

- localStorage 键 `knithub.notebook.view`，取值 `list` / `board`。
- 首次渲染惰性读取；切换时写入。读写失败（如隐私模式）回落列表视图，不报错。
- 记忆是设备级的，跨设备、跨浏览器不同步（可接受）。

## API 设计

无新增、无修改。理由：项目数据接口属 FT-02（ProjectController 尚为空壳），本特性定位为只读总览。FT-02 交付后，把数据源从 import json 换成后端接口即可，看板组件不变。

## 数据模型变更

- 后端：无 Entity/DTO/Enum 变更。
- 前端新增类型：`type ProjectView = "list" | "board"`。
- project-list.json 不改（是否补样本见「还没定的」第 2 条）。

## 验收标准 DoD

| # | 验收条件 | 优先级 | 验证方式 |
|---|----------|:------:|----------|
| 1 | 选「看板」后显示四栏，项目按状态进对应栏 | P0 | UI 自动化 |
| 2 | 栏头显示状态名与数量，数量与该状态项目数一致 | P0 | UI 自动化 |
| 3 | 空栏显示空状态提示、数量为 0，页面不报错 | P0 | UI 自动化 |
| 4 | 切回「列表」，视图内容与切换前一致 | P0 | UI 自动化 |
| 5 | 切到看板后离开页面再回来，仍为看板视图 | P0 | UI 自动化 |
| 6 | localStorage 不可用时默认列表视图，页面不报错 | P1 | 手工验证 |
| 7 | 进行中且距今天数 ≥ 阈值的项目带「停滞」标记 | P0 | UI 自动化（依赖样本时间，见下） |
| 8 | 想开始/暂停中/已完成项目一律不带停滞标记 | P0 | UI 自动化 |
| 9 | 列表视图不显示停滞标记 | P1 | UI 自动化 |
| 10 | 其余三个 Tab 与现有列表功能不受影响，前端构建通过 | P0 | 命令行构建 + 手工回归 |

第 7 条的边界用例依赖演示样本的 lastUpdated 时间设计，与「还没定的」第 2 条联动。

## 还没定的

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|:----:|------|------|--------|------------|
| 1 | 停滞阈值天数，推荐 14 天 | 你 | US-02 开发开始前 | US-02 无法开工；确认后只改一个常量 |
| 2 | 是否补「想开始/暂停中」演示样本，并刷新进行中样本的 lastUpdated | 你 | US-01 验收前 | 两栏恒为空；进行中样本会被全部标停滞，看板演示失真 |

## 附：相关文档

- 架构决策：[architecture-decisions.md](architecture-decisions.md)
- 业务需求：[business-requirements.md](../discovery/business-requirements.md)
- 用户故事清单：[story-list.md](../user_stories/story-list.md)
- 调研笔记：[01-research-notes.md](01-research-notes.md)
- 总体概述：[02-total-overview.md](02-total-overview.md)