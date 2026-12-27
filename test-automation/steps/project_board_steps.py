"""个人页项目双视图（FT-016-US-01）的 Step Definitions。

覆盖 features/ui/project-board.feature：列表/看板切换（@AC-1）、栏头
状态名与数量（@AC-2）、空栏提示（@AC-3）、切回列表恢复（@AC-4）、
视图持久化（@AC-5），共 5 条 Scenario。

数据准备策略说明（与 FT-01 UI 层对齐）：
- FT-02 项目 API 尚未交付，个人页项目数据来自前端 mock
  （web-ui/src/data/user-list.json / project-list.json），
  Given「该用户名下存在如下项目：」为校验式实现——断言声明的项目
  已存在于 mock 数据中该用户名下，而非通过 API 创建；
- mock 数据文件路径仿 FT-01 支持环境变量覆盖（MOCK_USERS_DATA_FILE /
  MOCK_PROJECTS_DATA_FILE），未配置时回退到同仓库默认路径。

登录前置实现说明：
- 登录成功后前端异步 navigate 至 /users/:username
  （LoginModal.tsx L33-36），组合式登录 Given 用 Playwright 原生
  wait_for_url 等待跳转完成后再断言（BasePage 无 wait_for_url 封装）。
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List

from assertpy import assert_that
from behave import given, then, when

from core.config import Config
from core.logger import get_logger
from pages.home_page import HomePage
from pages.login_modal import LoginModalPage
from pages.notebook_page import NotebookPage

logger = get_logger(__name__)

# 前端 mock 数据文件定位：优先读环境变量（.env 可配），未配置时回退
# 到测试项目同仓库的前端数据默认路径。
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

# 栏名/状态中文名 → 项目 status（与前端 PROJECT_COLUMNS 及 mock 数据一致）
# 来源: web-ui/src/components/ProjectBoard.tsx L19-22
_STATUS_LABELS = {
    "想开始": "todo",
    "进行中": "in-progress",
    "暂停中": "on-hold",
    "已完成": "completed",
}


def _resolve_mock_data_file(env_key: str, default: Path) -> Path:
    """解析 mock 数据文件路径（相对路径相对运行目录解析）。"""
    configured = Config().get(env_key)
    return Path(configured) if configured else default


# ======================================================================
# Given：前置条件与数据准备
# ======================================================================
@given('用户 "{persona}" 已使用用户名 "{username}" 和密码 "{password}" 登录系统')
def step_login_user(context, persona, username, password):
    """组合式登录前置：导航首页 → 打开登录弹窗 → 提交凭据 → 等待跳转个人页。

    登录成功后前端异步 navigate 至 /users/:username（LoginModal.tsx
    L33-36），以 wait_for_url 等待跳转完成，再断言个人页 URL。
    """
    home_page = HomePage(context.page)
    home_page.navigate()
    home_page.open_login_modal()

    login_modal = LoginModalPage(context.page)
    login_modal.fill_username(username)
    login_modal.fill_password(password)
    login_modal.click_submit()

    # 等待前端完成登录跳转（异步 fetch 后 navigate）
    context.page.wait_for_url(
        re.compile(rf"/users/{re.escape(username)}$")
    )

    notebook_page = NotebookPage(context.page)
    notebook_page.assert_url_is_user_page(f"/users/{username}")

    context.login_persona = persona
    context.login_username = username
    logger.info("登录成功并已跳转个人页：%s（角色：%s）", username, persona)


@given('该用户名下存在如下项目：')
def step_verify_projects_exist(context):
    """校验声明的项目已存在于 mock 数据中该登录用户名下（校验式数据准备）。

    按 username 在 user-list.json 中定位用户 id，再断言 project-list.json
    中该 userId 名下存在每行 (patternName, status)；状态列按栏名映射
    （进行中 → in-progress 等）。项目不存在时给出可操作的修复提示。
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
    assert_that(projects_file.exists()).described_as(
        f"前端 mock 项目数据文件不存在：{projects_file}。"
        f"可通过环境变量 {_MOCK_PROJECTS_DATA_FILE_ENV_KEY} 指定实际路径。"
    ).is_true()

    mock_users: List[Dict[str, Any]] = json.loads(
        users_file.read_text(encoding="utf-8")
    )
    mock_user = next(
        (user for user in mock_users if user.get("username") == username),
        None,
    )
    assert_that(mock_user).described_as(
        f"用户 '{username}' 不存在于 {users_file}。"
        "项目 API 尚未交付（FT-02 TODO），个人页项目数据来自前端 mock，"
        "请将该用户加入 web-ui/src/data/user-list.json 后重试。"
    ).is_not_none()

    mock_projects: List[Dict[str, Any]] = json.loads(
        projects_file.read_text(encoding="utf-8")
    )
    owned_projects = [
        project
        for project in mock_projects
        if project.get("userId") == mock_user.get("id")
    ]

    for row in context.table:
        pattern_name = row["项目名称"]
        status_label = row["状态"]
        expected_status = _STATUS_LABELS.get(status_label)
        assert_that(expected_status).described_as(
            f"未知项目状态「{status_label}」（支持：{'、'.join(_STATUS_LABELS)}）"
        ).is_not_none()

        matched = next(
            (
                project
                for project in owned_projects
                if project.get("patternName") == pattern_name
                and project.get("status") == expected_status
            ),
            None,
        )
        assert_that(matched).described_as(
            f"项目 '{pattern_name}'（状态：{status_label}）不存在于 "
            f"{projects_file} 中用户 '{username}' 名下。"
            "项目 API 尚未交付（FT-02 TODO），请将该手工数据加入 "
            "web-ui/src/data/project-list.json 后重试。"
        ).is_not_none()

    logger.info(
        "mock 项目存在性校验通过：%d 个项目（用户名：%s，数据文件：%s）",
        len(context.table.rows),
        username,
        projects_file,
    )


@given('用户正在浏览个人页 "{path}"，"{tab}" Tab 已打开')
def step_browse_notebook_page(context, path, tab):
    """断言停留在个人页，且指定 Tab 已打开。

    目前仅支持"项目"Tab：视图切换组随 tab === "projects" 渲染
    （NotebookPage.tsx L191-199），其可见即"项目"Tab 已打开的物证。
    """
    assert_that(tab).described_as(
        f"暂不支持的 Tab「{tab}」（FT-016 仅实现'项目'Tab 的双视图）"
    ).is_equal_to("项目")

    notebook_page = NotebookPage(context.page)
    notebook_page.assert_url_is_user_page(path)
    notebook_page.assert_view_toggle_visible()
    logger.info("已停留在个人页 %s，'项目'Tab 已打开", path)


@given('用户已点击"看板"按钮切换到看板视图')
def step_switch_to_board_view(context):
    """点击"看板"按钮切换到看板视图（AC-4 / AC-5 共用前置）。"""
    NotebookPage(context.page).click_view_button("看板")
    logger.info("已切换到看板视图")


# ======================================================================
# When：用户操作
# ======================================================================
@when('用户点击"{view}"按钮')
def step_click_view_button(context, view):
    """点击视图切换按钮（view 取"看板"或"列表"）。"""
    NotebookPage(context.page).click_view_button(view)
    logger.info("已点击「%s」按钮", view)


@when('用户点击导航栏"{label}"离开个人页')
def step_click_nav_leave_notebook(context, label):
    """点击导航链接离开个人页（当前仅支持"首页"）。"""
    assert_that(label).described_as(
        f"暂不支持的导航链接「{label}」（离开个人页目前仅实现'首页'）"
    ).is_equal_to("首页")

    home_page = HomePage(context.page)
    home_page.click_nav_link(label)

    expected_url = home_page.config.base_url.rstrip("/") + "/"
    context.page.wait_for_url(re.compile(re.escape(expected_url) + r"$"))
    home_page.assert_url_is("/")
    logger.info("已通过导航栏「%s」离开个人页，当前 URL：%s", label, context.page.url)


@when('用户点击导航栏"{label}"返回个人页')
def step_click_nav_return_notebook(context, label):
    """点击导航"我的项目"返回个人页（登录态导航至 /users/:username）。"""
    assert_that(label).described_as(
        f"暂不支持的导航链接「{label}」（返回个人页目前仅实现'我的项目'）"
    ).is_equal_to("我的项目")

    username = getattr(context, "login_username", None)
    assert_that(username).described_as(
        "登录用户名未初始化：前置的登录 Given 步骤应先执行"
    ).is_not_none()

    home_page = HomePage(context.page)
    home_page.click_nav_link(label)

    expected_url = (
        home_page.config.base_url.rstrip("/") + f"/users/{username}"
    )
    context.page.wait_for_url(re.compile(re.escape(expected_url) + r"$"))
    NotebookPage(context.page).assert_url_is_user_page(f"/users/{username}")
    logger.info("已通过导航栏「%s」返回个人页：%s", label, context.page.url)


# ======================================================================
# Then：断言 / 验证
# ======================================================================
@then('页面依次显示四栏："{c1}"、"{c2}"、"{c3}"、"{c4}"')
def step_assert_board_columns(context, c1, c2, c3, c4):
    """断言看板可见且按 DOM 顺序依次显示四栏（"依次"= DOM 序）。"""
    notebook_page = NotebookPage(context.page)
    notebook_page.assert_board_visible()
    notebook_page.assert_board_columns([c1, c2, c3, c4])
    logger.info("看板四栏顺序断言通过：%s", [c1, c2, c3, c4])


@then('各栏中的项目如下：')
def step_assert_board_column_projects(context):
    """断言看板各栏中的项目卡片名称（按表格「栏 / 项目名称」分组）。"""
    notebook_page = NotebookPage(context.page)
    grouped: Dict[str, List[str]] = {}
    for row in context.table:
        grouped.setdefault(row["栏"], []).append(row["项目名称"])

    for column, names in grouped.items():
        notebook_page.assert_column_card_names(column, names)

    logger.info("看板各栏项目断言通过：%s", grouped)


@then('列表视图的分组标题"{title}"不再显示')
def step_assert_list_group_title_hidden(context, title):
    """断言列表视图分组标题不再显示（切到看板后列表分支卸载）。"""
    notebook_page = NotebookPage(context.page)
    selector = notebook_page.LIST_GROUP_TITLE.format(title=title)
    notebook_page.wait_for_hidden(selector)
    notebook_page.assert_element_not_visible(selector)
    logger.info("列表分组标题「%s」不再显示断言通过", title)


@then('每栏栏头显示的状态名与项目数量如下：')
def step_assert_column_headers(context):
    """断言各栏栏头 h3 显示栏名、数量徽标等于表格声明值。"""
    notebook_page = NotebookPage(context.page)
    for row in context.table:
        notebook_page.assert_column_header_and_count(
            row["栏头"], int(row["数量"])
        )
    logger.info(
        "栏头状态名与数量断言通过：%d 栏", len(context.table.rows)
    )


@then('"{ca}"与"{cb}"两栏显示提示信息"{hint}"')
def step_assert_empty_columns_hint(context, ca, cb, hint):
    """断言两个空栏均显示提示信息 hint（栏内唯一 p 全等）。"""
    notebook_page = NotebookPage(context.page)
    notebook_page.assert_column_empty_hint(ca, hint)
    notebook_page.assert_column_empty_hint(cb, hint)
    logger.info("空栏「%s」「%s」提示信息断言通过：%s", ca, cb, hint)


@then('"{ca}"与"{cb}"两栏的数量均为"{count}"')
def step_assert_empty_columns_count(context, ca, cb, count):
    """断言两个空栏的数量徽标均为 count。"""
    notebook_page = NotebookPage(context.page)
    notebook_page.assert_column_header_and_count(ca, int(count))
    notebook_page.assert_column_header_and_count(cb, int(count))
    logger.info("空栏「%s」「%s」数量断言通过：%s", ca, cb, count)


@then('"{ca}"与"{cb}"两栏正常显示项目卡片，页面不显示错误提示')
def step_assert_occupied_columns_render(context, ca, cb):
    """断言两个有项目的栏正常渲染卡片，页面未进入错误态。

    实现口径：应用无全局错误提示组件（NotebookPage / ProjectBoard 均无
    错误渲染分支），看板根容器可见且两栏各渲染 ≥1 张项目卡片，即
    "正常显示、未报错"的物证（渲染崩溃会表现为看板消失或卡片缺失）。
    """
    notebook_page = NotebookPage(context.page)
    notebook_page.assert_board_visible()
    notebook_page.assert_column_card_count_at_least(ca, 1)
    notebook_page.assert_column_card_count_at_least(cb, 1)
    logger.info("有项目栏「%s」「%s」正常渲染断言通过", ca, cb)


@then('四栏看板不再显示')
def step_assert_board_hidden(context):
    """断言四栏看板不再显示（切回列表视图后卸载）。"""
    NotebookPage(context.page).assert_board_hidden()
    logger.info("四栏看板不再显示断言通过")


@then('页面显示分组标题"{t1}"与"{t2}"')
def step_assert_list_group_titles(context, t1, t2):
    """断言列表视图显示两个分组标题 h2。"""
    NotebookPage(context.page).assert_list_group_titles(t1, t2)
    logger.info("列表分组标题断言通过：%s、%s", t1, t2)


@then('"{group}"分组显示"{p1}"与"{p2}"')
def step_assert_list_group_projects(context, group, p1, p2):
    """断言指定分组下按 DOM 顺序完全显示两个项目卡片名称。"""
    NotebookPage(context.page).assert_list_group_projects(group, [p1, p2])
    logger.info("列表「%s」分组项目断言通过：%s、%s", group, p1, p2)


@then('页面仍显示看板视图，依次显示"{c1}"、"{c2}"、"{c3}"、"{c4}"四栏')
def step_assert_board_view_persisted(context, c1, c2, c3, c4):
    """断言重新进入个人页后仍为看板视图，且四栏顺序不变。"""
    notebook_page = NotebookPage(context.page)
    notebook_page.assert_board_visible()
    notebook_page.assert_board_columns([c1, c2, c3, c4])
    logger.info("看板视图持久化断言通过：%s", [c1, c2, c3, c4])