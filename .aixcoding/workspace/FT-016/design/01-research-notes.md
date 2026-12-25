# FT-016 代码调研笔记：项目 Tab 是纯前端，看板可复用演示数据

> 一句话总结：项目 Tab 现为纯前端列表，后端项目 API 还是空壳，FT-016 只做前端改动即可交付。
> 已定：复用演示数据、不动后端。未定：停滞阈值、演示样本补不补（都由你定，见文末）。

Feature ID: FT-016

## 要覆盖的业务场景

两个：视图切换与四栏看板（US-01）、停滞标记（US-02）。

## 可复用项

| 事实 | 来源 |
|------|------|
| 个人页四个 Tab；项目 Tab 按「进行中/已完成」分组渲染列表 | web-ui/src/pages/NotebookPage.tsx（L182-216） |
| ProjectCard 已显示状态徽章、进度条、最近更新时间 | 同上（L363-432） |
| Tab 状态支持 ?tab= 参数初始化，默认 projects | 同上（L27） |
| 演示数据 5 个项目，含 status、lastUpdated 字段 | web-ui/src/data/project-list.json |
| --primary、--card、--border 等颜色变量已定义 | web-ui/src/index.css |
| 登录态来自后端会话，前端只持有 currentUser | web-ui/src/context/AuthContext.tsx |

## 关键缺口

| 事实 | 来源 |
|------|------|
| 后端项目域是空壳，项目 CRUD 与状态 API 随 FT-02 交付 | server/src/main/java/com/knithub/server/project/ProjectController.java |
| 后端项目状态设计为四态：todo / in_progress / on_hold / done | server/src/main/java/com/knithub/server/domain/Project.java（注释） |
| 前端无任何 localStorage 用法，视图记忆属首次引入 | web-ui/src 全量检索 |
| 演示数据只有 in-progress / completed 两种状态，时间全在 2024 年 | web-ui/src/data/project-list.json |
| 前端无单元测试框架（无 vitest/jest 依赖） | web-ui/package.json |

## 约定

- 前端：React 19 函数组件加 hooks；Tailwind 4 加 CSS 变量；无状态管理库。
- 演示数据状态用连字符命名（in-progress），后端设计用下划线命名（in_progress），两套需映射表。
- BDD 测试在 test-automation/features/ 下分 api 与 ui 两目录，现仅有登录相关 feature。

## 结论

- FT-016 纯前端：不改 server，不加 API。
- 看板四栏按四个状态 slug 配置；想开始、暂停中两栏在演示数据下必为空。
- 停滞按 lastUpdated 与阈值比较判定；演示数据的进行中项目全部会被标停滞。
- 视图记忆用 localStorage：首次渲染读取，切换时写入，读写失败回落列表视图。

## 附：机器可读信息

- 待用户拍板项与 business-requirements.md「还没定的」表一致：停滞阈值（推荐 14 天）、演示样本。
- 新增发现：演示数据时间戳过旧，停滞标记会全量命中进行中项目，建议随样本一并刷新（见 tech-design.md「还没定的」）。