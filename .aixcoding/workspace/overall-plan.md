# knithub-workshop（织友）总体计划

织友的编织爱好者站点：项目建档 + 极简打卡 + 看板可视化 + 展示型广场。
当前迭代 v0.0.1：FT-013（项目 Tab 看板视图）业务分析完成，已拆出 3 条用户故事，待技术设计。当前工作分支 feat/FT-013。
阻塞项：FT-013 优先级未定，PO 排期时定。

## 概述

后端 Java 21 + Spring Boot 3.5，前端 React 19 + TypeScript + Vite，无数据库，JSON 文件持久化。自动化测试用 Python + behave + Playwright。

## 模块清单

| 模块 | 目录 | 说明 |
|---|---|---|
| 后端 API | `server/` | Java 21 · Spring Boot 3.5 · Maven · JSON 文件持久化，端口 8080 |
| 前端 | `web-ui/` | React 19 · TypeScript · Vite · Tailwind · pnpm，端口 5174 |
| 自动化测试 | `test-automation/` | Python · behave · Playwright |

## 当前迭代特性

| 编号 | 特性名称 | 优先级 | 状态 | 说明 |
|---|---|---|---|---|
| FT-013 | 项目 Tab 列表/看板视图切换 | 待定 | 🟣 业务分析已完成 | 四栏看板总览，一屏看完项目状态分布 |

## 待确认

| 编号 | 问题 | 谁定 | 何时定 | 不定的影响 |
|---|---|---|---|---|
| 1 | FT-013 优先级 | PO | 排期时 | 本表排序与后续排期 |
