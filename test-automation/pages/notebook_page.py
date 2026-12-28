"""个人页（NotebookPage，路由 /users/:username）页面对象。

选择器全部溯源自被测前端源码：
- web-ui/src/pages/NotebookPage.tsx（登录成功 navigate 的目标页；
  Profile Header 渲染 pageUser 的 displayName 与 @username；
  FT-016-US-01 "项目"Tab 列表/看板双视图切换与分组标题）
- web-ui/src/components/ProjectBoard.tsx（FT-016-US-01 四栏看板）
"""

from __future__ import annotations

from typing import List

from assertpy import assert_that

from pages.base_page import BasePage


class NotebookPage(BasePage):
    """个人页 POM：Profile Header 展示、个人页 URL 断言与项目双视图。"""

    # Profile Header 展示名称 h1（渲染 pageUser.displayName；
    # "main" 限定排除布局外的 Footer 等区块）
    # 来源: web-ui/src/pages/NotebookPage.tsx L92-114
    PROFILE_DISPLAY_NAME = "main div.py-10 h1"

    # Profile Header @username 行（渲染 @{pageUser.username}，mock 数据
    # location 非空时追加 " · 📍 location" 后缀——断言须用 contains）
    # 来源: web-ui/src/pages/NotebookPage.tsx L115-118
    PROFILE_USERNAME = "main div.py-10 p.text-sm.mb-2"

    # ------------------------------------------------------------------
    # FT-016-US-01："项目"Tab 列表/看板双视图
    # ------------------------------------------------------------------

    # 视图切换组（role="group" aria-label="项目视图切换"；仅 tab === "projects"
    # 时随内容区渲染，可作为"项目"Tab 已打开的物证）
    # 来源: web-ui/src/pages/NotebookPage.tsx L191-199
    VIEW_TOGGLE_GROUP = 'div[role="group"][aria-label="项目视图切换"]'

    # "列表"切换按钮（aria-pressed={projectView === "list"}，onClick=switchView("list")）
    # 来源: web-ui/src/pages/NotebookPage.tsx L200-208
    VIEW_BUTTON_LIST = 'div[role="group"][aria-label="项目视图切换"] button:text-is("列表")'

    # "看板"切换按钮（aria-pressed={projectView === "board"}，onClick=switchView("board")）
    # 来源: web-ui/src/pages/NotebookPage.tsx L209-217
    VIEW_BUTTON_BOARD = 'div[role="group"][aria-label="项目视图切换"] button:text-is("看板")'

    # 四栏看板根容器（data-testid="project-board"；projectView === "board" 时渲染）
    # 来源: web-ui/src/pages/NotebookPage.tsx L248；web-ui/src/components/ProjectBoard.tsx L27-30
    PROJECT_BOARD = '[data-testid="project-board"]'

    # 看板单栏容器（section role="group" aria-label=栏名；模板参数 {column}）
    # 来源: web-ui/src/components/ProjectBoard.tsx L34-39
    BOARD_COLUMN = '[data-testid="project-board"] section[role="group"][aria-label="{column}"]'

    # 栏头状态名 h3（模板参数 {column}；栏内唯一 h3）
    # 来源: web-ui/src/components/ProjectBoard.tsx L41-44
    BOARD_COLUMN_HEADER = BOARD_COLUMN + " header h3"

    # 栏头数量徽标（data-testid="column-count-<slug>"；模板参数 {slug}）
    # 来源: web-ui/src/components/ProjectBoard.tsx L45-55
    BOARD_COLUMN_COUNT = '[data-testid="column-count-{slug}"]'

    # 空栏提示 p（栏内无项目时渲染，栏内唯一 p；模板参数 {column}）
    # 来源: web-ui/src/components/ProjectBoard.tsx L57-63
    BOARD_COLUMN_EMPTY = BOARD_COLUMN + " p"

    # 看板卡片项目名 p（BoardCard 根节点首个 p，class="font-bold text-sm mb-1"；
    # 栏内"最近更新"提示为 p.text-xs，不会误匹配；模板参数 {column}）
    # 来源: web-ui/src/components/ProjectBoard.tsx L85-87
    BOARD_CARD_NAME = BOARD_COLUMN + " p.font-bold.text-sm"

    # 列表视图分组标题 h2（模板参数 {title}；"main" 限定排除其他区块）
    # 来源: web-ui/src/pages/NotebookPage.tsx L222-229（"进行中的项目"）、L231-239（"已完成"）
    LIST_GROUP_TITLE = 'main h2:text-is("{title}")'

    # 列表视图分组容器（含指定标题 h2 的 section；模板参数 {title}）
    # 来源: web-ui/src/pages/NotebookPage.tsx L222-229、L231-239
    LIST_GROUP_SECTION = 'main section:has(h2:text-is("{title}"))'

    # 列表视图项目卡片名称 h3（class="font-bold text-base"；NewProjectBanner
    # 的 h3 为 font-bold mb-1 无 text-base，不会误匹配；模板参数 {title}）
    # 来源: web-ui/src/pages/NotebookPage.tsx L417-421
    LIST_CARD_NAME = 'main section:has(h2:text-is("{title}")) h3.font-bold.text-base'

    # 栏名 → 栏 slug 映射（与前端 PROJECT_COLUMNS 配置一一对应）
    # 来源: web-ui/src/components/ProjectBoard.tsx L19-22
    BOARD_COLUMN_SLUGS = {
        "想开始": "todo",
        "进行中": "in-progress",
        "暂停中": "on-hold",
        "已完成": "completed",
    }

    # ------------------------------------------------------------------
    # FT-016-US-02：停滞项目标记（stall badge）
    # ------------------------------------------------------------------

    # 停滞徽章（data-testid="stall-badge"；仅「进行中」且停滞的项目卡片渲染）
    # 来源: web-ui/src/components/ProjectBoard.tsx L105-117
    STALL_BADGE = '[data-testid="stall-badge"]'

    # 徽章文本 → data-testid 映射（当前仅「停滞」一种徽章）
    # 来源: web-ui/src/components/ProjectBoard.tsx L105-117
    BADGE_TEST_IDS = {"停滞": "stall-badge"}

    # 看板项目卡片（按项目名限定到栏内某一张卡片；模板参数 {column} {project}。
    # 卡片根节点为 div.rounded-lg.p-3，项目名为 p.font-bold.text-sm；
    # 「最近更新」提示为 p.text-xs，不会误匹配）
    # 来源: web-ui/src/components/ProjectBoard.tsx L97-104
    BOARD_CARD = BOARD_COLUMN + ':has(p.font-bold.text-sm:text-is("{project}"))'

    @property
    def url_path(self) -> str:
        """路由前缀；实际路径为 /users/:username（由登录跳转进入，不直接导航）。"""
        return "/users"

    # ------------------------------------------------------------------
    # 断言（Then 步骤）
    # ------------------------------------------------------------------
    def assert_url_is_user_page(self, path: str) -> "NotebookPage":
        """断言当前 URL 等于 base_url + path（如 /users/woolenwhimsy）。"""
        expected = f"{self.config.base_url}/{path.lstrip('/')}"
        assert_that(self.page.url).described_as(
            f"个人页 URL 断言失败（期望 {expected}，实际 {self.page.url}）"
        ).is_equal_to(expected)
        return self

    def assert_header_display_name(self, display_name: str) -> "NotebookPage":
        """断言 Profile Header 展示名称（h1）完全等于 display_name。"""
        return self.assert_element_text(self.PROFILE_DISPLAY_NAME, display_name)

    def assert_header_username(self, username_with_at: str) -> "NotebookPage":
        """断言 Profile Header @username 行包含 username_with_at（含 @ 前缀）。

        使用 contains 断言：mock 数据（web-ui/src/data/user-list.json）
        location 非空时该行渲染为 "@username · 📍 location"
        （NotebookPage.tsx L117）；fallback 渲染（location 为空）为纯
        "@username"——两种路径 contains 均成立。
        """
        return self.assert_element_contains_text(self.PROFILE_USERNAME, username_with_at)

    # ------------------------------------------------------------------
    # Action（When / Given 步骤，FT-016-US-01）
    # ------------------------------------------------------------------
    def click_view_button(self, view: str) -> "NotebookPage":
        """点击视图切换按钮（view 取"列表"或"看板"）。"""
        selector = {
            "列表": self.VIEW_BUTTON_LIST,
            "看板": self.VIEW_BUTTON_BOARD,
        }.get(view)
        if selector is None:
            raise ValueError(f"未知视图按钮：{view}（仅支持'列表'/'看板'）")
        return self.click(selector)

    # ------------------------------------------------------------------
    # 断言（Then 步骤，FT-016-US-01）
    # ------------------------------------------------------------------
    def get_board_column_labels(self) -> List[str]:
        """按 DOM 顺序返回看板各栏的 aria-label 栏名（"依次显示"断言用）。"""
        return self.page.locator(
            f'{self.PROJECT_BOARD} section[role="group"]'
        ).evaluate_all("els => els.map(el => el.getAttribute('aria-label'))")

    def assert_view_toggle_visible(self) -> "NotebookPage":
        """断言视图切换组可见（"项目"Tab 已打开的物证）。"""
        return self.assert_element_visible(self.VIEW_TOGGLE_GROUP)

    def assert_board_visible(self) -> "NotebookPage":
        """断言四栏看板根容器可见。"""
        return self.assert_element_visible(self.PROJECT_BOARD)

    def assert_board_hidden(self) -> "NotebookPage":
        """断言四栏看板不再显示（切回列表视图后卸载）。"""
        self.wait_for_hidden(self.PROJECT_BOARD)
        return self.assert_element_not_visible(self.PROJECT_BOARD)

    def assert_board_columns(self, expected_labels: List[str]) -> "NotebookPage":
        """断言看板按 DOM 顺序依次显示 expected_labels 四栏。"""
        actual_labels = self.get_board_column_labels()
        assert_that(actual_labels).described_as(
            "看板栏顺序断言失败（期望依次显示 "
            f"{'、'.join(expected_labels)}，实际 {'、'.join(actual_labels)}）"
        ).is_equal_to(expected_labels)
        return self

    def assert_column_header_and_count(self, column: str, count: int) -> "NotebookPage":
        """断言栏头 h3 显示栏名且数量徽标等于 count。"""
        slug = self.BOARD_COLUMN_SLUGS[column]
        self.assert_element_text(self.BOARD_COLUMN_HEADER.format(column=column), column)
        self.assert_element_text(
            self.BOARD_COLUMN_COUNT.format(slug=slug), str(count)
        )
        return self

    def assert_column_empty_hint(self, column: str, hint: str) -> "NotebookPage":
        """断言空栏显示提示信息 hint（栏内唯一 p 全等）。"""
        return self.assert_element_text(
            self.BOARD_COLUMN_EMPTY.format(column=column), hint
        )

    def assert_column_card_names(self, column: str, names: List[str]) -> "NotebookPage":
        """断言栏内项目卡片名称（按 DOM 顺序）完全等于 names。"""
        selector = self.BOARD_CARD_NAME.format(column=column)
        actual_names = [
            text.strip()
            for text in self.page.locator(selector).all_text_contents()
        ]
        assert_that(actual_names).described_as(
            f"看板「{column}」栏项目卡片断言失败（期望 {'、'.join(names)}，"
            f"实际 {'、'.join(actual_names)}）"
        ).is_equal_to(names)
        return self

    def assert_column_card_count_at_least(self, column: str, minimum: int = 1) -> "NotebookPage":
        """断言栏内至少渲染 minimum 张项目卡片（正常显示、未落入错误态）。"""
        selector = self.BOARD_CARD_NAME.format(column=column)
        actual = self.count(selector)
        assert_that(actual).described_as(
            f"看板「{column}」栏应至少显示 {minimum} 张项目卡片，实际 {actual} 张"
        ).is_greater_than_or_equal_to(minimum)
        return self

    def assert_list_group_titles(self, *titles: str) -> "NotebookPage":
        """断言列表视图依次显示各分组标题 h2。"""
        for title in titles:
            self.assert_element_visible(self.LIST_GROUP_TITLE.format(title=title))
        return self

    def assert_list_group_projects(self, group_title: str, names: List[str]) -> "NotebookPage":
        """断言指定分组下按 DOM 顺序完全显示 names 个项目卡片名称。"""
        selector = self.LIST_CARD_NAME.format(title=group_title)
        actual_names = [
            text.strip()
            for text in self.page.locator(selector).all_text_contents()
        ]
        assert_that(actual_names).described_as(
            f"列表「{group_title}」分组项目断言失败（期望 {'、'.join(names)}，"
            f"实际 {'、'.join(actual_names)}）"
        ).is_equal_to(names)
        return self

    # ------------------------------------------------------------------
    # 断言（Then 步骤，FT-016-US-02 停滞标记）
    # ------------------------------------------------------------------
    def _badge_selector(self, badge: str) -> str:
        """将徽章文本映射为 data-testid 选择器（未知徽章抛 ValueError）。"""
        test_id = self.BADGE_TEST_IDS.get(badge)
        if test_id is None:
            raise ValueError(
                f"未知标记：{badge}（当前仅支持：{'、'.join(self.BADGE_TEST_IDS)}）"
            )
        return f'[data-testid="{test_id}"]'

    def assert_card_badge_shown(self, column: str, project: str, badge: str) -> "NotebookPage":
        """断言「column」栏中「project」的卡片显示「badge」标记。

        先断言卡片可见（避免卡片不存在时徽章断言假阳性），再断言徽章
        可见且文本全等于 badge。
        """
        card = self.BOARD_CARD.format(column=column, project=project)
        self.assert_element_visible(card)
        badge_selector = card + " " + self._badge_selector(badge)
        self.assert_element_visible(badge_selector)
        self.assert_element_text(badge_selector, badge)
        return self

    def assert_card_badge_hidden(self, column: str, project: str, badge: str) -> "NotebookPage":
        """断言「column」栏中「project」的卡片不显示「badge」标记。

        先断言卡片可见（避免卡片不存在时假阳性），再断言徽章不可见。
        """
        card = self.BOARD_CARD.format(column=column, project=project)
        self.assert_element_visible(card)
        badge_selector = card + " " + self._badge_selector(badge)
        self.assert_element_not_visible(badge_selector)
        return self

    def assert_no_badge_on_page(self, badge: str) -> "NotebookPage":
        """断言页面任意位置都不存在「badge」标记（列表视图不做停滞判定）。"""
        self.assert_element_not_visible(self._badge_selector(badge))
        return self
