# FT-015 技术方案：项目 Tab 列表/四栏看板视图切换

做什么：个人页「项目」Tab 增加列表/看板切换、只读四栏看板与本机视图记忆。
为什么：项目一多列表看不到全貌，织友需要一屏看清状态分布。
定了什么：纯前端改动、localStorage 记忆、演示数据补样例并统一状态命名已定；优先级由 PO 定。

## 总体概述

现状「项目」Tab 只有「进行中/已完成」两段卡片（`NotebookPage.tsx`）。
本方案不动后端，在前端演示数据上加只读四栏看板与视图切换，视图选择存本机。

技术边界：

- 做：视图切换控件、`ProjectBoard` 看板组件、演示数据补两条样例、视图记忆、UI 自动化测试。
- 不做：后端改动、队列/纱线/关注三个 Tab、看板拖拽与编辑、跨设备同步。

非功能要求：几十个项目内四栏一屏可见；切换即时呈现无等待；空态有引导文案。

## 使用场景

角色：登录织友（演示用户 u1 / woolenwhimsy）。

```mermaid
flowchart TD
    A[进入个人页 /users/:username] --> B{localStorage 有视图记录?}
    B -- 有且为看板 --> C[直接显示看板]
    B -- 无或为列表 --> D[显示列表视图]
    D --> E[点击「看板」切换并写入记忆]
    E --> C
    C --> F[点击「列表」切换并写入记忆]
    F --> D
    C --> H[四栏归类 + 栏头计数 + 只读卡片]
```

## Code Research 摘要

探索结论详见 `01-research-notes.md`，要点：

| 触点 | 位置 | 结论 |
|------|------|------|
| 「项目」Tab 与 ProjectCard | `web-ui/src/pages/NotebookPage.tsx` | 两段陈列 + 空态已有，切换控件需新增 |
| 演示项目数据 | `web-ui/src/data/project-list.json` | 仅两种状态，需补 todo/on_hold 样例 |
| 后端项目域 | `server/.../domain/Project.java` | 空占位（FT-02），本期不动 |
| 存储现状 | `web-ui/src` | 无 localStorage 使用，直写即可 |
| 测试约定 | `test-automation/` | behave + Playwright，POM 选择器溯源码 |

## 架构决策

三个决策（ADR-1 纯前端、ADR-2 localStorage 记忆、ADR-3 演示数据补样例并统一命名）详见 `architecture-decisions.md`。

改动清单（新增 vs 修改）：

| 文件 | 动作 | 内容 |
|------|------|------|
| `web-ui/src/components/ProjectBoard.tsx` | 新增 | 四栏看板组件，默认导出 |
| `web-ui/src/pages/NotebookPage.tsx` | 修改 | 视图状态与切换控件；状态常量改 snake_case；项目 Tab 按视图渲染 |
| `web-ui/src/data/project-list.json` | 修改 | 现有状态值改名；u1 补 proj6（todo）、proj7（on_hold） |
| `test-automation/features/ui/project-board.feature` | 新增 | US-01 测试规格 |
| `test-automation/features/ui/project-view-memory.feature` | 新增 | US-02 测试规格 |
| `test-automation/pages/notebook_page.py` | 修改 | 补看板选择器与断言 |

## API 设计

本期无 API 变更：不加端点、不改报文。看板数据全部来自前端演示 JSON；FT-02 落地项目 API 后，`ProjectBoard` 的入参从 JSON 换成接口响应即可。

## 数据模型变更

仅前端演示数据 `project-list.json`，字段结构不变，两处变更：

1. 状态值统一为后端规划口径：`todo / in_progress / on_hold / done`（现有 `in-progress`→`in_progress`、`completed`→`done`）。
2. u1 新增两条项目，字段与现有条目一致：

| 字段 | proj6 | proj7 |
|------|-------|-------|
| userId | u1 | u1 |
| patternId / patternName | p4 / Brioche Ember Scarf | p5 / Moss Stitch Market Bag |
| status | todo | on_hold |
| progress | 0 | 40 |
| startDate | 省略（未动工） | 有值 |
| lastUpdated | 有值 | 有值 |
| photos / isPublished | 空 / false | 空 / false |

p4/p5 不在队列占用内（队列固定 p6/p9/p11），与「队列放未建档图案」的业务边界不冲突。

## 前端路由与组件树

路由不变（`/users/:username`）。组件拆分：

```text
NotebookPage
└─ 项目 Tab
   ├─ 视图切换控件（列表 / 看板 两按钮，新增）
   ├─ 列表视图：现有两段陈列（不变）
   └─ ProjectBoard（新增，默认导出）
      ├─ 栏头 ×4：状态名 + 数量徽标
      └─ 只读卡片 ×N：图案名称、状态、进度%、最近更新日期
```

关键实现约定：

- 视图状态：`useState` 惰性初始化读 localStorage，键 `knithub:notebook:project-view`，值 `list`/`board`；读写包 try/catch，异常退回默认列表。
- 切换动作：`setView` + `setItem` 同帧完成，无网络请求。
- 四栏布局：`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`，栏内纵向堆叠卡片。
- 归类：按 `status` 一次过滤分四组；栏头数量 = 该组长度；无项目落入的栏显示引导文案「本栏暂无项目」。
- 全局空态（无任何项目）沿用现有文案「还没有项目——先去图案库逛逛，挑一个想织的吧。」。
- 状态常量：`statusLabels` / `statusColors` 改为四状态口径，颜色沿用现有色板（进行中金、已完成绿、搁置借原 queued 棕），未开始用中性色，具体色值开发时定。
- 样式走 Tailwind 工具类 + CSS 变量，标题 Lora serif；组件默认导出；oxfmt 格式化。

## 测试设计

沿用 behave + Playwright 约定，选择器溯源码、不用 data-testid：

- `project-board.feature`（@FT-015-US-01）：四栏显示、归类与计数、卡片内容只读、切回列表、空态。
- `project-view-memory.feature`（@FT-015-US-02）：默认列表、记忆看板、记忆列表、浏览器隔离。
- `notebook_page.py` 补切换按钮、栏头、卡片的定位与断言方法。

## 验收条件 DoD

| # | 验收条件 | 优先级 | 验证方式 |
|---|---------|:---:|------|
| 1 | 「项目」Tab 有列表/看板切换，点击即时显示对应视图 | P0 | UI 自动化 |
| 2 | 看板固定四栏（未开始/进行中/搁置/已完成），栏头显示数量，四栏之和等于项目总数 | P0 | UI 自动化 |
| 3 | 每个项目按自身状态归入且只归入一栏 | P0 | UI 自动化 |
| 4 | 卡片显示图案名称、状态、进度百分比、最近更新日期，无编辑或改状态入口 | P0 | UI 自动化 + 代码走查 |
| 5 | 切回列表后恢复列表陈列，项目数据不变 | P0 | UI 自动化 |
| 6 | 无项目或某栏为空时显示引导提示，不出现空白页 | P1 | UI 自动化 |
| 7 | 首次进入（无记忆记录）默认显示列表视图 | P0 | UI 自动化 |
| 8 | 切到看板后再次进入默认看板；切回列表后再次进入默认列表 | P0 | UI 自动化 |
| 9 | 换一个浏览器各自记忆、互不影响 | P1 | 手工验证（两个浏览器 profile） |
| 10 | 演示数据覆盖四种状态：u1 六条项目四态各有样例 | P0 | 代码走查 + 栏头计数断言 |
| 11 | 后端零改动：`server/` 无 diff，`mvn test` 通过 | P0 | git diff + 命令行 |
| 12 | `pnpm build` 通过，`pnpm format` 无 diff | P0 | 命令行 |

## 还没定的

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|------|------|------|--------|------------|
| U1 | 特性优先级与排期 | PO | 迭代排期会 | 只影响开工时间，不影响方案 |
| U4 | 四栏未开始/搁置的具体色值 | 开发 | 实现时 | 只影响视觉，开发时按色板定即可 |

## 附：相关文档

- 业务需求：`../discovery/business-requirements.md`
- 故事卡片：`../user_stories/FT-015-US-01.md`、`FT-015-US-02.md`
- Code Research：`01-research-notes.md`；总体概述：`02-total-overview.md`
- 架构决策：`architecture-decisions.md`（同目录）