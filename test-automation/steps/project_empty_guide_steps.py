"""空状态引导与「新建项目」入口（FT-018-US-01）的 Step Definitions。

覆盖 features/ui/project-empty-guide.feature：本人无项目时列表视图显示
空状态引导（@AC-1）、「新建项目」入口跳转图案库（@AC-2）、看板视图显示
同一引导（@AC-3）、名下有项目时内容不变且不显示引导（@AC-4）、浏览他人
主页不显示新建项目入口（@AC-5），共 5 条 Scenario。

数据准备策略说明（与 FT-016 UI 层对齐）：
- FT-02 项目 API 尚未交付，个人页项目数据来自前端 mock
  （web-ui/src/data/user-list.json / project-list.json）。Given
  「该用户名下没有项目」为校验式实现——zhinv 为真实后端账号、不在 mock
  user-list 中，个人页以登录身份兜底渲染（NotebookPage.tsx L46-65），其
  id 为数字字符串、不会匹配 mock 项目数据的 "uN" 格式 userId，名下项目
  自然为空；若用户在 mock 列表中命中，则核验其名下确无项目。
- mock 数据文件路径仿 FT-01 支持环境变量覆盖（MOCK_USERS_DATA_FILE /
  MOCK_PROJECTS_DATA_FILE），未配置时回退到同仓库默认路径。本文件的解析
  逻辑与 steps/project_board_steps.py 保持一致，但为保持本文件独立、避免
  跨模块依赖，此处自行定义。

导航约束说明：
- AuthContext 的 currentUser 仅存于 useState、不持久化
  （web-ui/src/context/AuthContext.tsx），整页 reload/goto 会丢失登录态。
  本文件所有导航均走 SPA 内部链接（Tab 按钮、关注动态用户链接、引导块
  入口），禁止 page.goto。

旧空状态文字与引导块标题同以「还没有项目」开头，断言一律按完整文字
全等匹配（text-is / 引导块内限定），避免子串误命中。
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List

from assertpy import assert_that
from behave import given, step, then, when

from core.config import Config
from core.logger import get_logger
from pages.notebook_page import NotebookPage
from pages.patterns_page import PatternsPage

logger = get_logger(__name__)

# 前端 mock 数据文件定位：优先读环境变量（.env 可配），未配置时回退
# 到测试项目同仓库的前端数据默认路径。与 steps/project_board_steps.py 一致。
_MOCK_USERS_DATA_FILE_ENV_KEY = "MOCK_USERS_DATA_FILE"
_MOCK_PROJECTS_DATA_FILE_ENV_KEY = "MOCK_PROJECTS_DATA_FILE"
_DEFAULT_MOCK_USERS_DATA_FILE = (
    Path(__file__).resolve().parent.parent.parent
    / "web-ui" / "src" / "data" / "user-list.json"
)
_DEFAULT_MOCK_PROJECTS_DATA_FILE = (
    Path(__file__).resolve().parent.parent.parent
    / "web-ui" / "src" / "data" / "project-list.json"
)


def _resolve_mock_data_file(env_key: str, default: Path) -> Path:
    """解析 mock 数据文件路径（相对路径相对运行目录解析）。"""
    configured = Config().get(env_key)
    return Path(configured) if configured else default


# ======================================================================
# Given：前置条件与数据准备
# ======================================================================
@given('该用户名下没有项目')
def step_verify_no_projects(context):
    """校验登录用户名下没有项目（校验式数据准备）。

    分两条路径：
    - 用户不在 mock user-list 中（如真实账号 zhinv）：个人页以登录身份
      兜底渲染（NotebookPage.tsx L46-65），其 id 为数字字符串、不会匹配
      mock 项目数据的 "uN" 格式 userId，名下项目自然为空；
    - 用户在 mock 列表中命中：核验 project-list.json 中该 userId 名下
      确无项目。
    """
    username = getattr(context, "login_username", None)
    assert_that(username).described_as(
        "登录用户名未初始化：前置的登录 Given 步骤应先执行"
    ).is_not_none()

    users_file = _resolve_mock_data_file(
        _MOCK_USERS_DATA_FILE_ENV_KEY, _DEFAULT_MOCK_USERS_DATA_FILE
    )
    projects_file = _resolve_mock_data_file(
        _MOCK_PROJECTS_DATA_FILE_ENV_KEY, _DEFAULT_MOCK_PROJECTS_DATA_FILE
    )
    assert_that(users_file.exists()).described_as(
        f"前端 mock 用户数据文件不存在：{users_file}。"
        f"可通过环境变量 {_MOCK_USERS_DATA_FILE_ENV_KEY} 指定实际路径。"
    ).is_true()

    mock_users: List[Dict[str, Any]] = json.loads(
        users_file.read_text(encoding="utf-8")
    )
    mock_user = next(
        (user for user in mock_users if user.get("username") == username),
        None,
    )

    if mock_user is None:
        # 兜底渲染路径：真实后端账号不在 mock 列表，个人页项目自然为空
        logger.info(
            "用户 '%s' 不在 mock user-list 中，个人页走兜底渲染"
            "（id 为数字字符串，不匹配 mock 项目 userId），名下项目自然为空",
            username,
        )
        return

    # mock 列表路径：核验该用户名下确无项目
    assert_that(projects_file.exists()).described_as(
        f"前端 mock 项目数据文件不存在：{projects_file}。"
        f"可通过环境变量 {_MOCK_PROJECTS_DATA_FILE_ENV_KEY} 指定实际路径。"
    ).is_true()

    mock_projects: List[Dict[str, Any]] = json.loads(
        projects_file.read_text(encoding="utf-8")
    )
    owned_projects = [
        project
        for project in mock_projects
        if project.get("userId") == mock_user.get("id")
    ]
    assert_that(owned_projects).described_as(
        f"用户 '{username}' 名下存在 {len(owned_projects)} 个项目，"
        f"无法满足「名下没有项目」前置。请清理 {projects_file} 中该用户名下的项目后重试。"
    ).is_empty()
    logger.info("mock 项目空校验通过：用户 '%s' 名下无项目", username)


# ======================================================================
# When：用户操作
# ======================================================================
@when('用户打开个人页 "{path}" 的"{tab}" Tab')
def step_open_own_notebook_tab(context, path, tab):
    """打开本人个人页的指定 Tab（登录已跳转至该页，断言停留并切换 Tab）。

    实现口径：登录 Given 已 wait_for_url 至 /users/:username 完成 SPA
    导航，本步骤不再导航（禁止 page.goto，会丢失登录态）；点击目标 Tab
    按钮确认其打开（幂等），再以视图切换组可见作为"项目"Tab 已打开的物证。
    """
    assert_that(tab).described_as(
        f"暂不支持的 Tab「{tab}」（FT-018 仅实现'项目'Tab）"
    ).is_equal_to("项目")

    notebook_page = NotebookPage(context.page)
    notebook_page.assert_url_is_user_page(path)
    notebook_page.click_tab(tab)
    notebook_page.assert_view_toggle_visible()
    logger.info("已打开个人页 %s 的'%s'Tab", path, tab)


@when('用户打开他人个人页 "{path}" 的"{tab}" Tab')
def step_open_other_notebook_tab(context, path, tab):
    """打开他人个人页的指定 Tab（经"关注动态"Tab 的 SPA 链接导航）。

    导航路径（AuthContext 不持久化，禁止 page.goto 整页导航）：
    1. 点击"关注动态"Tab 按钮（渲染已关注用户的个人页链接）；
    2. 点击指向目标用户的链接（a[href="/users/:username"]），完成 SPA
       导航、保持登录态；
    3. wait_for_url 等待跳转完成，再点击目标 Tab 按钮。
    """
    assert_that(tab).described_as(
        f"暂不支持的 Tab「{tab}」（FT-018 仅实现'项目'Tab）"
    ).is_equal_to("项目")
    assert_that(path).described_as(
        f"个人页路径格式非法「{path}」（期望 /users/:username）"
    ).matches(r"^/users/[\w-]+$")

    username = path.strip("/").rsplit("/", 1)[-1]

    notebook_page = NotebookPage(context.page)
    notebook_page.click_tab("关注动态")
    notebook_page.click_following_user_link(username)

    # 等待 SPA 导航完成（登录态保持，不走整页加载）
    context.page.wait_for_url(re.compile(rf"/users/{re.escape(username)}$"))

    notebook_page.assert_url_is_user_page(path)
    notebook_page.click_tab(tab)
    notebook_page.assert_view_toggle_visible()
    logger.info("已打开他人个人页 %s 的'%s'Tab（SPA 导航）", path, tab)


@when('用户点击引导块内的"新建项目"入口')
def step_click_new_project_entry(context):
    """点击引导块内「新建项目」入口（Link to="/patterns"）。"""
    NotebookPage(context.page).click_new_project_entry()
    logger.info("已点击引导块内「新建项目」入口")


# ======================================================================
# Then：断言 / 验证
# ======================================================================
# 用 @step（关键字无关）注册：本步骤在 AC-1/AC-3 作 Then 断言、在 AC-2 作
# Given 前置（"引导块已显示"），behave 按关键字区分匹配，@then 无法覆盖 Given
# 上下文，故用 @step 一处定义即可跨关键字复用。
@step('页面显示空状态引导块')
def step_assert_empty_guide_visible(context):
    """断言空状态引导块可见。"""
    NotebookPage(context.page).assert_empty_guide_visible()
    logger.info("空状态引导块显示断言通过")


@then('页面不显示空状态引导块')
def step_assert_empty_guide_hidden(context):
    """断言空状态引导块不显示。"""
    NotebookPage(context.page).assert_empty_guide_hidden()
    logger.info("空状态引导块不显示断言通过")


@then('引导块显示标题"{title}"')
def step_assert_guide_title(context, title):
    """断言引导块标题 h2 全等于 title（限定引导块内，杜绝子串误命中）。"""
    NotebookPage(context.page).assert_guide_title(title)
    logger.info("引导块标题断言通过：%s", title)


@then('引导块显示正文"{body}"')
def step_assert_guide_body(context, body):
    """断言引导块正文 p 全等于 body。"""
    NotebookPage(context.page).assert_guide_body(body)
    logger.info("引导块正文断言通过：%s", body)


@then('引导块内含"新建项目"入口')
def step_assert_guide_has_new_project_entry(context):
    """断言引导块内含可见的「新建项目」入口。"""
    NotebookPage(context.page).assert_guide_has_new_project_entry()
    logger.info("引导块内含「新建项目」入口断言通过")


@then('旧空状态文字"{text}"不再显示')
def step_assert_old_empty_text_hidden(context, text):
    """断言旧空状态文字不再显示（被引导块替换后从 DOM 卸载）。

    旧文字与引导块标题同以「还没有项目」开头，选择器用 text-is 全等匹配
    完整文字，避免子串误命中。
    """
    NotebookPage(context.page).assert_old_empty_text_hidden(text)
    logger.info("旧空状态文字「%s」不再显示断言通过", text)


@then('页面显示空状态文字"{text}"')
def step_assert_old_empty_text_visible(context, text):
    """断言旧空状态文字显示（text-is 全等匹配完整文字）。"""
    NotebookPage(context.page).assert_old_empty_text_visible(text)
    logger.info("旧空状态文字「%s」显示断言通过", text)


@then('页面跳转到图案库，地址为"{path}"')
def step_assert_navigated_to_patterns(context, path):
    """断言点击引导块入口后跳转到图案库（SPA 导航，地址全等）。"""
    base = Config().base_url.rstrip("/")
    expected = f"{base}/{path.lstrip('/')}"
    context.page.wait_for_url(re.compile(re.escape(expected) + r"$"))
    assert_that(context.page.url).described_as(
        f"图案库 URL 断言失败（期望 {expected}，实际 {context.page.url}）"
    ).is_equal_to(expected)
    logger.info("已跳转图案库：%s", context.page.url)


@then('页面显示标题"{title}"')
def step_assert_page_title(context, title):
    """断言当前页面标题 h1 全等于 title（图案库页）。"""
    PatternsPage(context.page).assert_page_title(title)
    logger.info("页面标题断言通过：%s", title)


@then('页面不显示错误提示')
def step_assert_no_error_hint(context):
    """断言页面不显示错误提示。

    实现口径（与 FT-016 对齐）：应用无全局错误提示组件（grep 确认仅
    AuthContext / LoginModal 含"错误"字样，LoginModal 为登录错误提示）；
    个人页唯一的错误态渲染分支是"找不到该用户"（NotebookPage.tsx L66-74）。
    断言该错误块不显示、且视图切换组可见（正常渲染物证），即"未报错"。
    """
    notebook_page = NotebookPage(context.page)
    notebook_page.assert_no_user_not_found_error()
    notebook_page.assert_view_toggle_visible()
    logger.info("页面不显示错误提示断言通过（无'找不到该用户'错误块）")


@then('页面不显示"新建项目"入口')
def step_assert_no_new_project_entry(context):
    """断言页面不显示「新建项目」入口（isOwner 为假时不渲染引导块）。"""
    NotebookPage(context.page).assert_element_not_visible(
        NotebookPage.NEW_PROJECT_ENTRY
    )
    logger.info("页面不显示「新建项目」入口断言通过")