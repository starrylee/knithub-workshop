# 本 .feature 文件由 asdm-test-spec-ui-generate 基于前端源码生成
# 源码扫描范围: web-ui/src/components/ProjectBoard.tsx（停滞阈值常量 STALL_THRESHOLD_DAYS=14、
#   停滞判定函数 isStalled、看板卡片"停滞"徽章）、
#   web-ui/src/pages/NotebookPage.tsx（"列表"/"看板"切换按钮、列表视图分组标题、看板渲染入口）
# 演示数据依据: web-ui/src/data/project-list.json（woolenwhimsy 名下 4 个项目：进行中 2、已完成 2；
#   最近更新均为 2024 年，距今超过 14 天，两个进行中项目均判定停滞——真实数据结果，不是误标）
# 登录账号依据: test-automation/features/ui/user-login.feature（种子账号 woolenwhimsy / knit123）
# 注: 本用户故事无接口改动（tech-design.md「API 设计：无新增、无修改」），故不生成 .api.feature
# 注: 停滞阈值 14 天（用户 2026-12-28 确认）；仅"进行中"参与停滞判定，其他状态一律不标
# 未定: AC-2 所需"阈值内有更新的进行中项目"暂无演示样本，本场景项目为假设数据；
#   是否补演示样本并刷新 lastUpdated 属 tech-design.md「还没定的」第 2 条（由你定，测试代码生成前定）；
#   不定影响: AC-2 场景无法用真实数据落地，看板演示会把进行中项目全部标停滞

@FT-016-US-02
@layer:ui
Feature: 停滞项目标记

  作为织友，
  我想在看板里看到久未更新的进行中项目被标记出来，
  以便一眼看出哪些项目被搁置了。

  Background:
    Given 用户 "织女" 已使用用户名 "woolenwhimsy" 和密码 "knit123" 登录系统
    And 该用户名下存在如下项目：
      | 项目名称                 | 状态   | 最近更新   |
      | Autumn Ridgeline Sweater | 进行中 | 2024-11-20 |
      | Linen Stitch Cowl        | 进行中 | 2024-11-18 |
      | Harbor Heel Socks        | 已完成 | 2024-09-02 |
      | Snowfield Stranded Hat   | 已完成 | 2024-07-10 |
    And 用户正在浏览个人页 "/users/woolenwhimsy"，"项目" Tab 已打开

  # source: web-ui/src/components/ProjectBoard.tsx（BoardCard 调用 isStalled，停滞的进行中项目渲染"停滞"徽章）
  @AC-1
  Scenario: AC-1 超过阈值未更新的进行中项目标"停滞"
    When 用户点击"看板"按钮
    Then "进行中"栏中 "Autumn Ridgeline Sweater" 的卡片显示标记"停滞"
    And "进行中"栏中 "Linen Stitch Cowl" 的卡片显示标记"停滞"

  # source: web-ui/src/components/ProjectBoard.tsx（isStalled 距今天数小于阈值返回 false）；本场景项目为假设数据，见文件头"未定"
  @AC-2
  Scenario: AC-2 阈值内有更新的进行中项目不标记
    Given 该用户名下存在进行中项目 "Cozy Cloud Cardigan"，最近一次更新在 3 天前（14 天阈值内有更新）
    When 用户点击"看板"按钮
    Then "进行中"栏中 "Cozy Cloud Cardigan" 的卡片不显示标记"停滞"

  # source: web-ui/src/components/ProjectBoard.tsx（isStalled 仅对"进行中"判定，其他状态一律返回 false）；
  #   "想开始""暂停中"两栏暂无演示样本，本场景以两个久未更新的已完成项目验证"无论多久不标"
  @AC-3
  Scenario: AC-3 非进行中项目无论多久未更新都不标记
    When 用户点击"看板"按钮
    Then "已完成"栏中 "Harbor Heel Socks" 的卡片不显示标记"停滞"
    And "已完成"栏中 "Snowfield Stranded Hat" 的卡片不显示标记"停滞"

  # source: web-ui/src/pages/NotebookPage.tsx（列表分支不调用停滞判定，页面不出现"停滞"字样）
  @AC-4
  Scenario: AC-4 列表视图不显示停滞标记
    When 用户点击"列表"按钮
    Then 页面不显示标记"停滞"
    And 页面显示分组标题"进行中的项目"与"已完成"