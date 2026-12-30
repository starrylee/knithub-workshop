# 本 .feature 文件由 asdm-test-spec-ui-generate 基于前端源码生成
# 源码扫描范围: web-ui/src/components/ProjectEmptyGuide.tsx（空状态引导块：标题、正文、「新建项目」入口）、
#   web-ui/src/pages/NotebookPage.tsx（showEmptyGuide 触发判定、列表/看板两视图接入、旧空状态文字、视图切换按钮）、
#   web-ui/src/pages/PatternsPage.tsx（图案库页面标题「发现你的下一个项目」）
# 演示数据依据: web-ui/src/data/project-list.json（woolenwhimsy 名下 4 个项目：进行中 2、已完成 2；
#   yarnalchemy 名下 0 个项目）、web-ui/src/data/user-list.json（u3 yarnalchemy 为名下无项目的 mock 用户）
# 登录账号依据: woolenwhimsy / knit123 见 test-automation/features/ui/user-login.feature（种子账号）；
#   zhinv / zhinv123 见 test-automation/core/api_client.py 示例（真实账号，个人页兜底渲染、名下无项目，待运行时确认）
# 注: 本特性无接口改动（tech-design.md「API 设计：无新增、无修改」），故不生成 .api.feature
# 注: 入口去向按推荐写法 /patterns（tech-design.md「还没定的」第 1 项），若改页内横幅则 AC-2 断言需返工
# 注: 旧空状态文字与引导块标题同以「还没有项目」开头，步骤断言须按完整文字匹配，避免子串误命中

@FT-018-US-01
@layer:ui
Feature: 空状态引导与新建项目入口

  作为织友，
  我想在名下没有项目时，打开「项目」Tab 就看到明确的空状态引导和「新建项目」入口，
  以便知道下一步去挑一个想织的图案，并马上开始。

  # source: web-ui/src/pages/NotebookPage.tsx（showEmptyGuide = isOwner && userProjects.length === 0，列表分支渲染引导块替换旧文字行）、web-ui/src/components/ProjectEmptyGuide.tsx（标题与正文文案）
  @AC-1
  Scenario: AC-1 本人名下无项目时列表视图显示空状态引导
    Given 用户 "织友" 已使用用户名 "zhinv" 和密码 "zhinv123" 登录系统
    And 该用户名下没有项目
    When 用户打开个人页 "/users/zhinv" 的"项目" Tab
    Then 页面显示空状态引导块
    And 引导块显示标题"还没有项目"
    And 引导块显示正文"挑一个想织的图案，开始你的第一个编织项目吧。"
    And 旧空状态文字"还没有项目——先去图案库逛逛，挑一个想织的吧。"不再显示

  # source: web-ui/src/components/ProjectEmptyGuide.tsx（「新建项目」入口 Link to="/patterns"）、web-ui/src/pages/PatternsPage.tsx（页面标题「发现你的下一个项目」）
  @AC-2
  Scenario: AC-2 点击"新建项目"入口前往图案库
    Given 用户 "织友" 已使用用户名 "zhinv" 和密码 "zhinv123" 登录系统
    And 该用户名下没有项目
    And 用户正在浏览个人页 "/users/zhinv"，"项目" Tab 已打开
    And 页面显示空状态引导块
    When 用户点击引导块内的"新建项目"入口
    Then 页面跳转到图案库，地址为"/patterns"
    And 页面显示标题"发现你的下一个项目"

  # source: web-ui/src/pages/NotebookPage.tsx（看板分支：showEmptyGuide 为真时渲染引导块、不渲染 ProjectBoard）
  @AC-3
  Scenario: AC-3 看板视图显示同一空状态引导
    Given 用户 "织友" 已使用用户名 "zhinv" 和密码 "zhinv123" 登录系统
    And 该用户名下没有项目
    And 用户正在浏览个人页 "/users/zhinv"，"项目" Tab 已打开
    When 用户点击"看板"按钮
    Then 页面显示空状态引导块
    And 引导块显示标题"还没有项目"
    And 引导块显示正文"挑一个想织的图案，开始你的第一个编织项目吧。"
    And 引导块内含"新建项目"入口
    And 四栏看板不再显示
    And 页面不显示错误提示

  # source: web-ui/src/pages/NotebookPage.tsx（showEmptyGuide 为假时列表与看板均走原有渲染分支）
  @AC-4
  Scenario: AC-4 名下有项目时内容不变且不显示引导
    Given 用户 "织女" 已使用用户名 "woolenwhimsy" 和密码 "knit123" 登录系统
    And 该用户名下存在如下项目：
      | 项目名称                 | 状态   |
      | Autumn Ridgeline Sweater | 进行中 |
      | Linen Stitch Cowl        | 进行中 |
      | Harbor Heel Socks        | 已完成 |
      | Snowfield Stranded Hat   | 已完成 |
    And 用户正在浏览个人页 "/users/woolenwhimsy"，"项目" Tab 已打开
    Then 页面不显示空状态引导块
    And 页面显示分组标题"进行中的项目"与"已完成"
    And "进行中的项目"分组显示"Autumn Ridgeline Sweater"与"Linen Stitch Cowl"
    And "已完成"分组显示"Harbor Heel Socks"与"Snowfield Stranded Hat"
    When 用户点击"看板"按钮
    Then 页面依次显示四栏："想开始"、"进行中"、"暂停中"、"已完成"
    And 页面不显示空状态引导块

  # source: web-ui/src/pages/NotebookPage.tsx（isOwner 为假时 showEmptyGuide 恒为假，旧文字行保留）
  @AC-5
  Scenario: AC-5 浏览他人主页不显示新建项目入口
    Given 用户 "织女" 已使用用户名 "woolenwhimsy" 和密码 "knit123" 登录系统
    When 用户打开他人个人页 "/users/yarnalchemy" 的"项目" Tab
    Then 页面不显示空状态引导块
    And 页面不显示"新建项目"入口
    And 页面显示空状态文字"还没有项目——先去图案库逛逛，挑一个想织的吧。"