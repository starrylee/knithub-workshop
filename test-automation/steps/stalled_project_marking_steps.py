"""停滞项目标记（FT-016-US-02）的 Step Definitions。

覆盖 features/ui/stalled-project-marking.feature：超过阈值未更新的
「进行中」项目标「停滞」（@AC-1）、阈值内有更新的不标记（@AC-2）、
非「进行中」项目无论多久不标（@AC-3）、列表视图不显示停滞标记（@AC-4），
共 4 条 Scenario。

数据准备策略说明（与 FT-016-US-01 对齐）：
- FT-02 项目 API 尚未交付，个人页项目数据来自前端 mock
  （web-ui/src/data/project-list.json）。Given「该用户名下存在进行中项目…」
  为校验式实现——断言声明的项目已存在于 mock 数据中该用户名下、状态为
  「进行中」且 lastUpdated 距今天数小于阈值（未被判停滞），而非通过 API 创建。
- mock 数据文件路径仿 FT-01 支持环境变量覆盖（MOCK_USERS_DATA_FILE /
  MOCK_PROJECTS_DATA_FILE），未配置时回退到同仓库默认路径。本文件的解析
  逻辑与 steps/project_board_steps.py 保持一致，但为保持本文件独立、避免
  跨 Step 模块导入导致的重复注册，此处自带等价的最小辅助函数。

登录前置实现说明：
- 本文件仅定义 FT-016-US-02 独有的 4 个新 Step；Background 的登录、项目
  存在性校验、个人页浏览 Step 复用 steps/project_board_steps.py（behave
  跨 Step 文件全局匹配，无需重复定义）。
"""

from __future__ import annotations

import json
from datetime import date, datetime
from pathlib import Path
from typing import Any, Dict, List

from assertpy import assert_that
from behave import given, then

from core.config import Config
from core.logger import get_logger
from pages.notebook_page import NotebookPage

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


def _parse_updated_day(value: str) -> date:
    """解析 lastUpdated 字段为日期（兼容 'YYYY-MM-DD' 与 ISO datetime）。"""
    text = str(value).strip()
    try:
        return date.fromisoformat(text)
    except ValueError:
        pass
    try:
        return datetime.fromisoformat(text).date()
    except ValueError:
        pass
    raise ValueError(f"无法识别的 lastUpdated 日期格式：{value}")


# ======================================================================
# Given：数据准备（FT-016-US-02）
# ======================================================================
@given('该用户名下存在进行中项目 "{name}"，最近一次更新在 {days:d} 天前（{threshold:d} 天阈值内有更新）')
def step_verify_recent_in_progress_project(context, name, days, threshold):
    """校验登录用户名下存在阈值内有更新的「进行中」项目（校验式数据准备）。

    断言 project-list.json 中该用户名下存在 patternName == name、状态为
    「进行中」且 lastUpdated 距今天数小于 threshold 的项目（即不会被判
    停滞）。项目不存在时给出可操作的修复提示——AC-2 所需演示样本属
    tech-design.md「还没定的」待决策项，需手工补充。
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
        "项目 API 尚未交付（FT-02 TODO），请将该用户加入 "
        "web-ui/src/data/user-list.json 后重试。"
    ).is_not_none()

    mock_projects: List[Dict[str, Any]] = json.loads(
        projects_file.read_text(encoding="utf-8")
    )
    owned_projects = [
        project
        for project in mock_projects
        if project.get("userId") == mock_user.get("id")
    ]

    expected_status = _STATUS_LABELS["进行中"]
    matched = next(
        (
            project
            for project in owned_projects
            if project.get("patternName") == name
            and project.get("status") == expected_status
        ),
        None,
    )
    assert_that(matched).described_as(
        f"进行中项目 '{name}' 不存在于 {projects_file} 中用户 '{username}' 名下。"
        "项目 API 尚未交付（FT-02 TODO），AC-2 所需演示样本属待决策项——请将"
        "该项目加入 web-ui/src/data/project-list.json（状态 in-progress、"
        f"lastUpdated 距今小于 {threshold} 天）后重试。"
    ).is_not_none()

    # 校验 lastUpdated 在阈值内（不会被判停滞），满足 AC-2 前置
    last_updated = matched.get("lastUpdated")
    assert_that(last_updated).described_as(
        f"进行中项目 '{name}' 缺少 lastUpdated 字段，无法校验"
        f"「{days} 天前（{threshold} 天阈值内有更新）」。请在 "
        "project-list.json 中为该项目补充 lastUpdated。"
    ).is_not_none()

    updated_day = _parse_updated_day(last_updated)
    days_since = (date.today() - updated_day).days
    assert_that(days_since).described_as(
        f"进行中项目 '{name}' 的最近更新日期距今天数过大（{days_since} 天，"
        f"期望小于 {threshold} 天），会被判停滞，无法满足 AC-2「阈值内有更新」"
        f"前置。请将 project-list.json 中该项目的 lastUpdated 刷新为距今 "
        f"{threshold} 天内。"
    ).is_less_than(threshold)

    logger.info(
        "进行中项目阈值内更新校验通过：'%s'（最近更新 %s，距今 %d 天，阈值 %d 天）",
        name,
        last_updated,
        days_since,
        threshold,
    )


# ======================================================================
# Then：断言（FT-016-US-02）
# ======================================================================
@then('"{column}"栏中 "{project}" 的卡片显示标记"{badge}"')
def step_assert_card_badge_shown(context, column, project, badge):
    """断言「column」栏中「project」的卡片显示「badge」标记（停滞）。"""
    NotebookPage(context.page).assert_card_badge_shown(column, project, badge)
    logger.info(
        "看板「%s」栏「%s」卡片显示标记「%s」断言通过", column, project, badge
    )


@then('"{column}"栏中 "{project}" 的卡片不显示标记"{badge}"')
def step_assert_card_badge_hidden(context, column, project, badge):
    """断言「column」栏中「project」的卡片不显示「badge」标记。"""
    NotebookPage(context.page).assert_card_badge_hidden(column, project, badge)
    logger.info(
        "看板「%s」栏「%s」卡片不显示标记「%s」断言通过", column, project, badge
    )


@then('页面不显示标记"{badge}"')
def step_assert_no_badge_on_page(context, badge):
    """断言页面任意位置都不存在「badge」标记（列表视图不做停滞判定）。"""
    NotebookPage(context.page).assert_no_badge_on_page(badge)
    logger.info("页面级不显示标记「%s」断言通过", badge)