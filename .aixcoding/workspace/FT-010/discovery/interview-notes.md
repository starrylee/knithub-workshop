# FT-010 访谈记录 — 项目四栏看板视图

> 一句话总结：记录 FT-010 需求澄清的代码探索结论与第一轮追问，待 PO 答复后定稿业务需求。

## 代码探索结论（2026-12-24）

1. 后端设计已定四状态：`Project.java` 注明 status = todo / in_progress / on_hold / done，「四栏自由互切，无状态机」。
2. 后端项目接口未实现：`ProjectController` / `ProjectService` 是空壳，注释标明 FT-02 阶段 7~8 交付。
3. 前端当前用 mock 数据：`NotebookPage` 读 `project-list.json`，状态只有 queued / in-progress / completed 三种，与后端四状态不一致。
4. 「项目」Tab 在个人页 `NotebookPage`，现有「进行中 / 已完成」两段列表展示。
5. 代码中没有「健康度」概念；`last_active_at` 字段为 FT-03 打卡预留。

## 假设

- Feature ID 定为 FT-010（依据当前分支 feat/FT-010），待 PO 确认。
- 范围只覆盖个人页「项目」Tab，不含队列 / 纱线库存 / 关注动态 Tab。

## 第一轮追问（待 PO 答复）

六个问题见会话记录，每个都附了推荐方案；PO 可整体采纳或逐条调整。