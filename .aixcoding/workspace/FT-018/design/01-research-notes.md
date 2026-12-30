# FT-018 调研笔记：项目 Tab 空状态引导与新建项目入口

> 一句话总结：改一处前端页面即可——空状态文字在 NotebookPage 列表视图里，看板在 ProjectBoard 里，入口去向 /patterns 路由已存在。
> 为什么先调研：确认触发条件、组件落点与测试约定，避免重复造轮子。
> 已定：本特性纯前端、无接口改动。未定：入口去向与演示方式（业务需求已登记，见「还没定的」承接）。

Feature ID: FT-018
调研范围：web-ui 前端源码、test-automation 测试约定、FT-016 既有设计。

## 场景一：项目 Tab 的空状态在哪、长什么样

- 文件：web-ui/src/pages/NotebookPage.tsx。
- 「项目」Tab 内容区在 L191-250：先渲染视图切换按钮（列表/看板），再按 `projectView` 二选一渲染。
- 列表视图空状态现状（L241-245）：

```tsx
{inProgress.length === 0 && completed.length === 0 && (
  <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>
    还没有项目——先去图案库逛逛，挑一个想织的吧。
  </p>
)}
```

- 结论 1：现有空状态是一行纯文字，无可点击入口，FT-018 要替换的就是它。
- 结论 2：现有触发条件是「进行中=0 且 已完成=0」，不是「名下无项目」。两者在演示数据下等价（project-list.json 只有 in-progress/completed 两种状态），但看板还有「想开始/暂停中」两栏，业务口径是「名下无项目」，新引导应以 `userProjects.length === 0` 为准（见架构决策 ADR-1）。

## 场景二：看板视图的空状态

- 文件：web-ui/src/components/ProjectBoard.tsx（FT-016 交付）。
- 每栏空时渲染「暂无项目」提示（L72-78），栏头数量徽标为 0。
- 名下 0 个项目的用户切到看板，会看到四栏全部「暂无项目」。
- 结论：FT-018 要求看板视图显示与列表一致的引导块，且「每栏暂无项目提示不动」——即不改 ProjectBoard 内部逻辑，改动落在 NotebookPage 的渲染分支（见 ADR-2）。

## 场景三：「已登录 + 本人主页 + 无项目」怎么判

- 本人判定：NotebookPage.tsx L77 `const isOwner = currentUser?.username === pageUser.username;`，已存在，可直接复用。
- 项目过滤：L78 `userProjects = projectsData.filter((p) => p.userId === pageUser.id)`。
- 登录态：web-ui/src/context/AuthContext.tsx，`useAuth()` 提供 `currentUser`（{id, username, displayName, avatar} | null）。
- 兜底渲染：真实后端账号（如种子账号 zhinv）不在 mock user-list.json 中，NotebookPage L45-62 以当前登录用户身份兜底渲染，项目列表自然为空——这正是「无项目已登录用户」的现成路径，无需改兜底逻辑。
- 结论：三个触发条件的判定原料都已在页面里，FT-018 只需组合判断。

## 场景四：「新建项目」入口去哪

- 图案库路由：web-ui/src/App.tsx L22，`/patterns`（PatternsPage）。
- 已有流程：PatternDetailPage.tsx L49-52「开始新项目 →」按钮导航到 `/users/<username>?tab=projects&new=<patternId>`；NotebookPage 收到 `?new=` 后渲染 NewProjectBanner（L193-198、L497-520）。
- 结论：入口用 `<Link to="/patterns">` 即可接上「挑图案 → 开始新项目」既有流程，不需要新路由、不需要改 PatternDetailPage。
- 边界：用户经 `?new=` 带参进入且名下无项目时，横幅与引导会同时出现。横幅可关闭、目的不同，判定为可共存，不做互斥（见 ADR-4）。

## 场景五：演示数据与账号

- web-ui/src/data/user-list.json：u1 woolenwhimsy、u2 threadcountess、u3 yarnalchemy。
- web-ui/src/data/project-list.json：u1 有 4 个项目、u2 有 1 个、u3 有 0 个。
- u3 yarnalchemy 名下 0 个项目但没有对应后端账号，无法登录，只影响「浏览别人主页」的观感，不影响引导触发（非本人不显示入口）。
- 真实账号 zhinv 走兜底渲染，项目为空——业务需求推荐用它演示空状态（待拍板项 2）。
- BDD 登录依据：test-automation/features/ui/user-login.feature 用 woolenwhimsy / knit123。

## 场景六：测试约定（供 DoD 验证方式引用）

- 前端单元测试：vitest + @testing-library/react。现有例：web-ui/src/pages/NotebookPage.view.test.tsx（MemoryRouter 渲染整页）、web-ui/src/components/ProjectBoard.test.tsx。运行命令 `npm test`（web-ui 目录）。
- BDD UI 测试：behave + Playwright，位于 test-automation/。特性文件按 @AC-n 标注、头部注明源码依据；页面对象 test-automation/pages/notebook_page.py 的选择器全部溯源自前端源码；步骤实现放 test-automation/steps/。FT-016 已有 project-board.feature、stalled-project-marking.feature 可作范本。
- 构建与类型检查：`npm run build`（vite build，含 TS）。

## 与 FT-016 设计的衔接

- FT-016 设计（.aixcoding/workspace/FT-016/design/tech-design.md）确认：项目 Tab 双视图、看板只读、项目 API 属 FT-02 空壳。FT-018 与其正交：只动「名下无项目」分支，有项目时两个视图零变化。
- FT-016 的 BDD 用例全部以 woolenwhimsy（有项目）登录，不受 FT-018 影响；FT-018 回归时需确认这批用例仍通过。

## 还没定的（承接业务需求，设计不替用户拍板）

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|:----:|------|------|--------|------------|
| 1 | 入口去向：图案库（推荐，本设计按此展开）还是页内横幅 | 你 | 开发前 | 改 ADR-3 的组件实现，影响面局限在引导块内部 |
| 2 | 演示方式：zhinv 真实账号（推荐）还是专门准备无项目演示账号 | 你 | US-01 验收前 | 验收时无法向他人演示空状态 |