# FT-013 技术方案：个人页项目 Tab 列表/看板切换（纯前端）

做什么：个人页「项目」Tab 加视图切换器与四栏只读看板，视图选择存 localStorage。为什么现在做：业务边界与故事已定，这是该特性首个技术设计。已定：改动范围、组件拆分、存储方案、状态映射（见架构决策）；未定：特性优先级（PO 排期时定）。

## 总体概述

背景、范围与技术边界取自 [02-total-overview.md](./02-total-overview.md)，此处只留结论：

- 纯前端改动：只改 web-ui，后端与 test-automation 结构不动。
- 范围内：切换器（仅本人个人页）、四栏看板（待开始 / 进行中 / 暂停 / 已完成，每栏数量）、卡片四字段、视图记忆、空状态引导、小屏横向滚动。
- 范围外：后端接口切换（FT-02）、卡片点击与拖卡、搜索筛选分页、打卡健康度（FT-03）、其他三个 Tab。
- 非功能：项目量级小（几个到十几个）同步渲染即可；无新接口无新敏感数据；localStorage 受限时退化默认列表不报错。

## 使用场景

角色：已登录织友用户。登录 → 个人页 → 「项目」Tab → 切换器选视图；他人个人页不显示切换器。

```mermaid
flowchart LR
    A[登录] --> B[个人页·项目 Tab]
    B --> C{读本地存储}
    C -->|有上次选择| D[恢复上次视图]
    C -->|无记录| E[默认列表]
    D --> F{切换器}
    E --> F
    F -->|列表| G[两段列表现状]
    F -->|看板| H[四栏总览·只读]
    H --> I[写本地存储]
    G --> I
```

## Code Research 摘要

详细笔记见 [01-research-notes.md](./01-research-notes.md)，设计直接用到的结论：

1. 「项目」Tab 内容在 `web-ui/src/pages/NotebookPage.tsx` L182-216，列表 = 进行中 / 已完成两个 section 渲染 `ProjectCard`。
2. owner 判定已有：`isOwner = currentUser?.username === pageUser.username`（L68），切换器显示条件直接复用。
3. 数据源 `project-list.json` 本地 import，状态只有 `in-progress` / `completed`；后端四状态模型（todo / in_progress / on_hold / done）在 `Project.java` 注释中规划，未实现。
4. 全前端无 localStorage 先例；进度条 `.progress-bar` / `.progress-fill` 样式现成（index.css L78-89）。
5. 测试选择器溯源自前端源码（`test-automation/pages/notebook_page.py` 惯例），无 data-testid 体系。

## 架构决策（新增 vs 修改）

完整 ADR（问题 → 方案 → 理由 → 后果）见 [architecture-decisions.md](./architecture-decisions.md)，此处只列文件变更：

| 文件 | 动作 | 内容 |
|---|---|---|
| `web-ui/src/pages/NotebookPage.tsx` | 修改 | 视图状态 + 读写 localStorage；「项目」Tab 内容区按 isOwner 与视图条件渲染切换器 / 看板 / 列表 |
| `web-ui/src/components/ProjectViewToggle.tsx` | 新增 | 「列表 / 看板」二选一切换器（分段按钮） |
| `web-ui/src/components/ProjectBoard.tsx` | 新增 | 四栏看板与轻量卡片；栏定义与匹配规则在此文件内 |

后端、test-automation、数据文件均不改。

## API 设计

本期无 API 变更。理由：看板是纯前端展示，数据来自本地 `project-list.json`；业务边界已定后端项目接口切换等 FT-02 交付。FT-02 落地后的端点以 FT-02 自己的技术设计为准，不在本文件预留。

## 数据模型变更

后端 Entity / DTO / Enum 零变更。前端新增类型与常量（都只在新组件文件内）：

```ts
// ProjectViewToggle.tsx 或 NotebookPage.tsx 共用
export type ProjectView = "list" | "board";

// ProjectBoard.tsx
export interface KanbanProject {
  id: string;
  patternName: string;
  status: string;
  progress: number;
  lastUpdated: string;
}

const BOARD_COLUMNS = [
  { id: "not-started", label: "待开始", statuses: [],              color: "#7A6655" },
  { id: "in-progress", label: "进行中", statuses: ["in-progress"], color: "#C9973A" },
  { id: "on-hold",     label: "暂停",   statuses: [],              color: "#9E8878" },
  { id: "done",        label: "已完成", statuses: ["completed"],   color: "#4E7251" },
] as const;
```

- `KanbanProject` 是结构化最小子集，`project-list.json` 的条目天然满足，无需断言转换。
- 栏内项目 = `projects.filter(p => col.statuses.includes(p.status))`；两非空栏恰好覆盖现有全部状态值，满足「每项目恰在一栏，不重不漏」。
- 空栏 `statuses` 为空数组，恒 0，属本期预期（ADR-4）。

## 组件与渲染逻辑

### 组件树

```
NotebookPage（修改）
├─ view 状态：ProjectView，初始 readStoredView()
├─ tab === "projects" 内容区
│  ├─ ProjectViewToggle（仅 isOwner 渲染，value=view，onChange=switchView）
│  ├─ NewProjectBanner（现状保留，位于切换器之下）
│  ├─ view === "board" 且 isOwner：ProjectBoard（projects=userProjects）
│  │  ├─ 栏容器：flex + overflow-x-auto，栏宽固定（如 w-64 shrink-0）
│  │  ├─ 栏头：栏名 + 数量徽标（颜色按 BOARD_COLUMNS.color）
│  │  ├─ KanbanCard × N：项目名 / 状态徽章 / 进度（仅进行中）/ 最近更新
│  │  └─ 空状态：userProjects 为空时，栏容器上方显示引导文案
│  └─ 否则：现有两段列表 JSX（原样，不动）
```

### 关键规则

1. 切换器显示条件：`isOwner && tab === "projects"`。切换器本身渲染在「项目」Tab 内容区顶部，天然满足「仅项目 Tab」。
2. 看板渲染条件：`isOwner && view === "board"`。注意路由 `/users/a` → `/users/b` 时 NotebookPage 不重挂载、view 状态保留，所以看板分支必须带 `isOwner`，否则切到他人页会错误渲染看板（他人页永远走列表分支）。
3. 视图读写（NotebookPage 内，约 10 行）：

```ts
const VIEW_STORAGE_KEY = "knithub:project-view";

function readStoredView(): ProjectView {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === "board" ? "board" : "list";
  } catch {
    return "list"; // 隐私模式等受限环境：回落默认，不报错
  }
}

// useState(readStoredView) 惰性初始化；切换时：
function switchView(v: ProjectView) {
  setView(v);
  try { localStorage.setItem(VIEW_STORAGE_KEY, v); } catch { /* 静默 */ }
}
```

4. 空状态引导文案复用列表现有文案「还没有项目——先去图案库逛逛，挑一个想织的吧。」，避免两份文案分叉；看板空时四栏照常渲染（数量 0），文案显示在栏容器上方。
5. 卡片样式沿用现有语汇：圆角 `rounded-xl`、背景 `var(--card)`、边框 `1.5px solid var(--border)`；状态徽章沿用 `statusColors + "22"` 底色写法；进度条复用 `.progress-bar` / `.progress-fill`；日期用 `new Date(lastUpdated).toLocaleDateString("zh-CN")`。
6. 小屏：栏容器 `overflow-x-auto` + 栏固定宽度，沿用 Tab 栏横向滚动先例（NotebookPage.tsx L153）。
7. 切换器可访问性：两个按钮带 `aria-pressed` 标注选中态；按钮文案固定「列表」「看板」，供测试溯源。

## 验收标准 DoD

从业务需求 9 条验收标准推导，全部可测试：

| # | 验收条件 | 优先级 | 验证方式 |
|---|---------|:---:|------|
| 1 | 本人个人页「项目」Tab 显示切换器，默认选中列表 | P0 | 自动化测试（UI） |
| 2 | 切到看板后四栏齐全，每栏数量与该栏实际项目数一致 | P0 | 自动化测试（UI） |
| 3 | 每个项目恰好出现在一个栏，卡片总数等于项目总数，不重不漏 | P0 | 自动化测试（UI） |
| 4 | 进行中项目的卡片显示进度百分比；其他状态卡片不显示进度 | P0 | 自动化测试（UI） |
| 5 | 切回列表后两段结构与内容与现状一致 | P0 | 自动化测试（UI） |
| 6 | 重新进入页面恢复上次选择的视图；无存储记录时默认列表 | P0 | 自动化测试（UI） |
| 7 | 窄屏（不足四栏并排宽度）下看板横向滚动，布局不错位 | P1 | 自动化测试（UI，窄视口） |
| 8 | 无项目时四栏数量均为 0，显示引导文案 | P0 | 自动化测试（UI） |
| 9 | 他人个人页不出现切换器，列表维持现状 | P0 | 自动化测试（UI） |
| 10 | `pnpm build` 通过，无类型错误 | P0 | 构建命令 |
| 11 | 回归：队列 / 纱线库存 / 关注动态三个 Tab 与登录流程不受影响 | P1 | 自动化测试（UI） |

与故事的对应：US-01 覆盖 1-5、9；US-02 覆盖 6；US-03 覆盖 7、8；10、11 为交付质量项。

## 还没定的

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|---|---|---|---|---|
| 1 | 本特性优先级 | PO | 排期时 | 总体计划排序，不影响本方案 |

## 附：相关文档

- 业务需求：[../discovery/business-requirements.md](../discovery/business-requirements.md)
- 故事清单：[../user_stories/story-list.md](../user_stories/story-list.md)
- 架构决策：[architecture-decisions.md](./architecture-decisions.md)
- 调研摘要：[01-research-notes.md](./01-research-notes.md)
- 总体概述：[02-total-overview.md](./02-total-overview.md)