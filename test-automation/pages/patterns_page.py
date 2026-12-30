"""图案库页（PatternsPage，路由 /patterns）页面对象。

选择器全部溯源自被测前端源码：
- web-ui/src/pages/PatternsPage.tsx（FT-018-US-01 引导块「新建项目」入口
  跳转的目标页；页面标题 h1「发现你的下一个项目」）
- web-ui/src/App.tsx（/patterns 路由由 <main> 包裹，标题 h1 为页内唯一）
"""

from __future__ import annotations

from pages.base_page import BasePage


class PatternsPage(BasePage):
    """图案库 POM：页面标题断言（FT-018-US-01）。"""

    # 页面标题 h1（"发现你的下一个项目"；页内唯一 h1，
    # "main" 限定排除布局外的其他区块）
    # 来源: web-ui/src/pages/PatternsPage.tsx L90-92；web-ui/src/App.tsx L19-20
    PAGE_TITLE = "main h1"

    @property
    def url_path(self) -> str:
        """路由路径（由引导块「新建项目」入口 SPA 导航进入，不直接导航）。"""
        return "/patterns"

    # ------------------------------------------------------------------
    # 断言（Then 步骤，FT-018-US-01）
    # ------------------------------------------------------------------
    def assert_page_title(self, title: str) -> "PatternsPage":
        """断言页面标题 h1 完全等于 title。"""
        return self.assert_element_text(self.PAGE_TITLE, title)