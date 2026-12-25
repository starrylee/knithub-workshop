# FT-013 Code Research 摘要：个人页现状、数据与测试约定

一句话总结：切换器与看板全部落在前端 NotebookPage，数据源是本地 project-list.json；后端四状态模型已规划未实现；前端无 localStorage 先例；测试选择器溯源自源码。

调研范围：web-ui/src、server/src、test-automation。FT-010/011/012 分支只有澄清产物、无设计文档，本次为首次技术设计。

## 1. 个人页与「项目」Tab 现状

- 路由：`/users/:username` → `web-ui/src/pages/NotebookPage.tsx`（`web-ui/src/App.tsx` L24）。
- Tab 机制：`type Tab = "projects" | "queue" | "stash" | "following"`（NotebookPage.tsx L10），`useState` 本地态，支持 `?tab=` 查询参数初始化（L27）。Tab 按钮带数量徽标（L82-87、L154-175）。
- 「项目」Tab 内容（L182-216）：NewProjectBanner（可选）→「进行中的项目」section →「已完成」section → 空状态文案「还没有项目——先去图案库逛逛，挑一个想织的吧。」（L210-214）。
- 列表视图 = 两个 section 各渲染 `ProjectCard` 列表（L190-209）。本期列表保持现状，切换器加在 Tab 内容区顶部即可，不动 section 结构。

## 2. 本人 / 他人判定与 FT-01 兜底

- owner 判定：`isOwner = currentUser?.username === pageUser.username`（L68，精确匹配）。FT-01 决策：username 是两个数据体系一致的主键。
- 兜底渲染（FT-01，L32-55）：后端真实账号不在 mock user-list.json 时，以当前登录用户身份兜底渲染，项目列表自然为空。即「空状态」是真实会发生的场景（真实账号登录后项目 Tab 为空）。
- 结论：切换器显示条件 = `isOwner && tab === "projects"`，与现有 `isOwner` 直接复用，不新造判定。

## 3. 数据源与状态词汇

- 前端数据：`web-ui/src/data/project-list.json` 直接 import（L5），按 `p.userId === pageUser.id` 过滤（L69）。mock 用户 u1 有 4 个项目（2 进行中 / 2 已完成）。
- 项目字段：`id / userId / patternId / patternName / status / startDate / progress / notes / photos / isPublished / lastUpdated`（completed 另有 completedDate）。
- 现有状态只有 `in-progress` / `completed` 两种；`statusLabels` / `statusColors` 映射表在 NotebookPage.tsx L12-21（含未使用的 queued）。
- 后端规划（未实现）：`server/src/main/java/com/knithub/server/domain/Project.java` 注释已定四状态 `todo / in_progress / on_hold / done`（默认 todo，四栏自由互切、无状态机）；`ProjectController.java` 为 stub（FT-02 阶段 7~8）。
- 结论：四栏 ↔ 现有状态映射为 in-progress→进行中、completed→已完成；待开始 / 暂停两栏本期恒为 0（业务需求第 5 条已认可）。FT-02 交付后切换数据源时再把状态词汇统一为 todo / on_hold / done，本期后端零改动。

## 4. 组件与样式约定

- 组件组织两种先例：通用组件放 `src/components/`（Navbar、LoginModal、Footer）；页面专属子组件写在页面文件内（ProjectCard、NewProjectBanner 均在 NotebookPage.tsx L363-457）。
- 样式：Tailwind v4 工具类 + 内联 `style` 引用 CSS 变量（--card、--border、--muted、--primary、--accent、--secondary，定义在 `src/index.css` L24-40）。
- 进度条已有现成样式 `.progress-bar` / `.progress-fill`（index.css L78-89，ProjectCard L404-414 在用），看板卡片可直接复用。
- 状态徽章样式先例：`statusColors[status] + "22"` 背景 + 同色文字 + `"44"` 边框（ProjectCard L389-398）。
- 响应式断点先例：`sm:` 前缀（如 `w-28 sm:w-36`）；Tab 栏已有 `overflow-x-auto` 横向滚动先例（L153）。
- 无组件库、无状态管理库；无单元测试框架（package.json 仅 dev / build / preview / format 脚本）。

## 5. localStorage 先例

- 全前端 `grep localStorage|sessionStorage` 零匹配——FT-013 视图记忆是第一处，键名与读写方式需本次定义（无既有约定可沿用）。

## 6. 自动化测试约定

- 框架：Python behave + Playwright，POM 模式。`test-automation/pages/notebook_page.py` 已存在（个人页 POM，现有选择器溯源自 NotebookPage.tsx 并带「来源」注释）。
- `test-automation/pages/base_page.py` 提供 click / count / is_visible / assert_element_text / assert_element_not_visible 等助手；计数断言可用 `count(selector)`。
- feature 文件约定：`features/ui/*.feature` 按 `@FT-013-US-XX` + `@layer:e2e` 标签组织，Scenario 带 `@AC-N` 标签与 `# source:` 源码注释（见 features/ui/user-login.feature）。
- 选择器约定：CSS 类选择器溯源自前端源码，无 data-testid 体系。看板元素若需稳定选择器，应在实现时保留可预测的类名/文案，测试侧沿用「溯源」方式取选择器。
- 登录种子：woolenwhimsy / knit123（server/data/users.json）；mock 用户 u1 与真实账号是两套体系，UI 测试走真实登录链路。

## 7. 对设计的直接约束

1. 只改 web-ui，后端与 test-automation 结构不动（数据源切换等 FT-02）。
2. 切换器显示条件复用 `isOwner`；看板数据复用 `userProjects` 过滤结果。
3. 视图记忆用 localStorage，键名本次新定义。
4. 四栏与现有两状态的映射关系必须写进设计，避免实现时自造状态词汇。
5. 看板卡片字段（项目名 / 状态 / 进度 / 最近更新）与现有 ProjectCard 字段集不同，是否复用见架构决策。