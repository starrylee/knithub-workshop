# 本 .feature 文件由 asdm-test-spec-ui-generate 基于前端源码生成
# 源码扫描范围: web-ui/src/pages/NotebookPage.tsx（"项目"Tab、列表/看板切换按钮、列表视图、视图持久化）、
#   web-ui/src/components/ProjectBoard.tsx（四栏看板、栏头数量徽标、空状态提示）、
#   web-ui/src/components/Navbar.tsx（"首页"/"我的项目"导航链接）、
#   web-ui/src/App.tsx（路由 /users/:username）
# 演示数据依据: web-ui/src/data/project-list.json（woolenwhimsy 名下 4 个项目：进行中 2、已完成 2；
#   "想开始""暂停中"两栏无项目，tech-design.md 已确认属预期）
# 登录账号依据: test-automation/features/ui/user-login.feature（种子账号 woolenwhimsy / knit123）
# 注: 本特性无接口改动（tech-design.md「API 设计：无新增、无修改」），故不生成 .api.feature
# 注: 看板栏头"已完成"与列表分组标题"已完成"同名，AC-1 以列表特有的分组标题"进行中的项目"
#   断言列表视图已隐藏（与单元用例 T2.5 的断言口径一致）

@FT-016-US-01
@layer:ui
Feature: 列表/看板双视图切换与四栏看板

  作为织友，
  我想在"项目"Tab 里切换列表视图和四栏看板，
  以便一屏看清所有项目的状态分布。

  Background:
    Given 用户 "织女" 已使用用户名 "woolenwhimsy" 和密码 "knit123" 登录系统
    And 该用户名下存在如下项目：
      | 项目名称                 | 状态   |
      | Autumn Ridgeline Sweater | 进行中 |
      | Linen Stitch Cowl        | 进行中 |
      | Harbor Heel Socks        | 已完成 |
      | Snowfield Stranded Hat   | 已完成 |
    And 用户正在浏览个人页 "/users/woolenwhimsy"，"项目" Tab 已打开

  # source: web-ui/src/pages/NotebookPage.tsx（切换按钮"列表"/"看板"，aria-pressed 标记选中）、web-ui/src/components/ProjectBoard.tsx（PROJECT_COLUMNS 四栏配置）
  @AC-1
  Scenario: AC-1 切换看板后项目按状态放入四栏
    When 用户点击"看板"按钮
    Then 页面依次显示四栏："想开始"、"进行中"、"暂停中"、"已完成"
    And 各栏中的项目如下：
      | 栏     | 项目名称                 |
      | 进行中 | Autumn Ridgeline Sweater |
      | 进行中 | Linen Stitch Cowl        |
      | 已完成 | Harbor Heel Socks        |
      | 已完成 | Snowfield Stranded Hat   |
    And 列表视图的分组标题"进行中的项目"不再显示

  # source: web-ui/src/components/ProjectBoard.tsx（栏头 h3 显示状态名，column-count-<slug> 徽标显示数量）
  @AC-2
  Scenario: AC-2 栏头显示状态名与项目数量
    When 用户点击"看板"按钮
    Then 每栏栏头显示的状态名与项目数量如下：
      | 栏头   | 数量 |
      | 想开始 | 0    |
      | 进行中 | 2    |
      | 暂停中 | 0    |
      | 已完成 | 2    |

  # source: web-ui/src/components/ProjectBoard.tsx（空栏分支渲染"暂无项目"提示，数量徽标为 0）
  @AC-3
  Scenario: AC-3 空栏显示空状态提示且不报错
    When 用户点击"看板"按钮
    Then "想开始"与"暂停中"两栏显示提示信息"暂无项目"
    And "想开始"与"暂停中"两栏的数量均为"0"
    And "进行中"与"已完成"两栏正常显示项目卡片，页面不显示错误提示

  # source: web-ui/src/pages/NotebookPage.tsx（projectView 二选一渲染，切回列表完整走原列表渲染分支）
  @AC-4
  Scenario: AC-4 切回列表视图恢复原内容
    Given 用户已点击"看板"按钮切换到看板视图
    When 用户点击"列表"按钮
    Then 四栏看板不再显示
    And 页面显示分组标题"进行中的项目"与"已完成"
    And "进行中的项目"分组显示"Autumn Ridgeline Sweater"与"Linen Stitch Cowl"
    And "已完成"分组显示"Harbor Heel Socks"与"Snowfield Stranded Hat"

  # source: web-ui/src/pages/NotebookPage.tsx（视图选择持久化，重新进入页面时惰性读取）、web-ui/src/components/Navbar.tsx（"首页"/"我的项目"链接，登录后"我的项目"导航至个人页）
  @AC-5
  Scenario: AC-5 离开页面再回来仍使用看板视图
    Given 用户已点击"看板"按钮切换到看板视图
    When 用户点击导航栏"首页"离开个人页
    And 用户点击导航栏"我的项目"返回个人页
    Then 页面仍显示看板视图，依次显示"想开始"、"进行中"、"暂停中"、"已完成"四栏
