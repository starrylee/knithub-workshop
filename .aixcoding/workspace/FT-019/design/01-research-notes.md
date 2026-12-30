# FT-019 代码调研笔记：看板是只读四栏，状态切换全靠前端落地

> 一句话总结：看板与列表共用一份前端演示数据，改状态没有后端接口，拖拽切换只能以「前端覆盖层 + localStorage」落地。
> 已定：复用 FT-016 看板、演示数据与测试设施。未定：业务需求 Q1-Q4 四项口径（本设计按推荐方案落地，见 architecture-decisions.md）。

Feature ID: FT-019

## 要覆盖的业务场景

一个：FT-019-US-01 看板拖拽切换项目状态（拖拽即切换、刷新后保持、列表状态同步、四栏互切、同栏忽略）。

## 可复用项

| 事实 | 来源 |
|------|------|
| 四栏看板已上线且只读，栏配置 PROJECT_COLUMNS（todo / in-progress / on-hold / completed）已定义 | web-ui/src/components/ProjectBoard.tsx（L14-23） |
| 看板卡片注释明确「不响应拖拽」，是本次升级点 | 同上（L93-95 BoardCard） |
| 个人页 userProjects 由 import 的 project-list.json 按 pageUser.id 过滤，列表与看板共用同一份数据 | web-ui/src/pages/NotebookPage.tsx（L79、L234、L260） |
| isOwner 判定现成：currentUser.username === pageUser.username，为 true 即已登录且是本人 | 同上（L78） |
| localStorage 持久化先例：视图记忆键 knithub.notebook.view，读写失败回落不报错 | 同上（L483-499） |
| 纯函数导出 + 单测先例：isStalled / STALL_THRESHOLD_DAYS 从组件文件导出，ProjectBoard.test.tsx 直接测 | web-ui/src/components/ProjectBoard.tsx（L26-38）、ProjectBoard.test.tsx |
| 演示数据：u1（woolenwhimsy）名下 4 个项目（进行中 2、已完成 2），u2（threadcountess）1 个；status 用连字符 slug | web-ui/src/data/project-list.json、user-list.json |
| 后端项目域是空壳，注释预留四状态、「四栏自由互切，无状态机」、写操作须登录且仅本人项目 | server/src/main/java/com/knithub/server/project/ProjectController.java、domain/Project.java |
| 后端 data/projects.json 已有种子数据（snake_case：todo / in_progress），但无任何 API 读写 | server/data/projects.json |
| BDD 设施齐备：NotebookPage 页面对象已有看板栏、卡片、数量徽标选择器；steps 已有登录与看板断言可复用 | test-automation/pages/notebook_page.py、steps/project_board_steps.py |
| 单测设施：vitest + @testing-library/react（jsdom 环境） | web-ui/package.json |

## 关键缺口

| 事实 | 来源 |
|------|------|
| 无任何拖拽实现，也无拖拽类依赖（无 dnd-kit 等） | web-ui/package.json |
| 项目数据是 import 的静态 JSON，运行时改动无法写回文件，持久化必须另寻存储 | web-ui/src/pages/NotebookPage.tsx（L5） |
| 列表视图只渲染「进行中 / 已完成」两组；statusLabels 仅 3 个值（含废弃的 queued）。todo / on-hold 项目拖过去后在列表视图中不显示 | 同上（L16-25、L228-247） |
| 看板对任何访客都渲染 pageUser 的项目，现无「仅本人可操作」的区分 | 同上（L256-261） |
| jsdom 无 DataTransfer 实现，拖拽单测需用普通对象模拟 dataTransfer | vitest jsdom 环境（惯例，需在单测中验证） |
| 前端 slug（in-progress / on-hold / completed）与后端（in_progress / on_hold / done）命名不同，映射表已在 FT-016 设计定稿 | FT-016 design/tech-design.md「四栏配置与状态映射」 |

## 约定（沿用既有）

| 约定 | 来源 |
|------|------|
| localStorage 键用 knithub.notebook.* 前缀 | FT-016 视图记忆 |
| 栏 slug 用连字符命名，FT-02 换数据源时做一次转换 | FT-016 ADR-4 |
| 纯函数从组件文件导出供单测 | FT-016 isStalled 先例 |
| BDD 按 features/ui/<topic>.feature + steps/<topic>_steps.py + 页面对象组织 | test-automation 现状 |
| 设计文档结构：一句话总结三行 + 正文分节 + DoD 表 + 还没定的表 | FT-016 design/ 全套 |

## 对设计的直接约束

1. 改状态入口只有看板拖拽，数据层要做「演示数据 + 覆盖层」的合成，列表与看板共用合成结果，状态天然同步。
2. 持久化选 localStorage（Q2 推荐），键按用户名隔离，值只存 projectId → 栏 slug 的映射。
3. 拖拽权限用现成 isOwner 收口：访客与他人页面不传回调，看板保持 FT-016 只读行为。
4. 拖到「想开始 / 暂停中」的项目会从列表视图消失（列表只有两组），属数据源自然结果，设计需明示。
