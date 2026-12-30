import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

// FT-018-US-01：页面级用例需控制登录态。AuthContext 不支持注入 currentUser，
// 这里用 vi.mock 替换 useAuth；独立成文件，不影响 FT-016 既有测试文件。
const { authMock } = vi.hoisted(() => ({
  authMock: {
    currentUser: null as {
      id: number;
      username: string;
      displayName: string;
      avatar: string;
    } | null,
  },
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => authMock,
}));

import NotebookPage from "./NotebookPage";

// zhinv：不在 mock user-list.json 的真实账号，个人页兜底渲染、
// 项目自然为空（AC-1/AC-3 的演示路径）；yarnalchemy：mock 用户 u3，名下无项目。
const ZHINV = {
  id: 9001,
  username: "zhinv",
  displayName: "织妮",
  avatar: "",
};

// woolenwhimsy：mock 用户 u1，名下有 4 个项目（AC-4 对照）
const WOOLENWHIMSY = {
  id: 1,
  username: "woolenwhimsy",
  displayName: "织女",
  avatar: "",
};

const OLD_EMPTY_TEXT = "还没有项目——先去图案库逛逛，挑一个想织的吧。";

function renderPage(username: string) {
  return render(
    <MemoryRouter initialEntries={[`/users/${username}`]}>
      <Routes>
        <Route path="/users/:username" element={<NotebookPage />} />
      </Routes>
    </MemoryRouter>
  );
}

// 视图持久化会写 localStorage；文件级隔离，避免用例间互相污染
beforeEach(() => {
  authMock.currentUser = null;
  localStorage.clear();
});

describe("NotebookPage 项目 Tab 空状态引导（任务 2）", () => {
  it("T2.1 已登录名下无项目时，列表视图显示引导块，旧单行文字不再出现", () => {
    authMock.currentUser = ZHINV;
    renderPage("zhinv");
    expect(screen.getByTestId("project-empty-guide")).toBeTruthy();
    expect(screen.queryByText(OLD_EMPTY_TEXT)).toBeNull();
  });

  it("T2.2 已登录名下无项目，浏览他人主页（同样无项目）不显示引导块", () => {
    authMock.currentUser = ZHINV;
    renderPage("yarnalchemy");
    expect(screen.queryByTestId("project-empty-guide")).toBeNull();
    expect(screen.queryByTestId("empty-guide-new-project")).toBeNull();
    expect(screen.getByText(OLD_EMPTY_TEXT)).toBeTruthy();
  });

  it("T2.3 未登录浏览他人主页（无项目）不显示引导块", () => {
    renderPage("yarnalchemy");
    expect(screen.queryByTestId("project-empty-guide")).toBeNull();
    expect(screen.getByText(OLD_EMPTY_TEXT)).toBeTruthy();
  });

  it("T2.4 名下有项目的用户，列表视图内容不变，不显示引导块", () => {
    authMock.currentUser = WOOLENWHIMSY;
    renderPage("woolenwhimsy");
    expect(screen.queryByTestId("project-empty-guide")).toBeNull();
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Autumn Ridgeline Sweater" })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Harbor Heel Socks" })
    ).toBeTruthy();
  });
});

describe("NotebookPage 项目 Tab 看板视图空状态引导（任务 3）", () => {
  it("T3.1 已登录名下无项目，切到看板视图显示引导块，不渲染四栏看板，页面不报错", () => {
    authMock.currentUser = ZHINV;
    renderPage("zhinv");
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    expect(screen.getByTestId("project-empty-guide")).toBeTruthy();
    expect(screen.queryByTestId("project-board")).toBeNull();
    // 视图切换按钮在引导显示时照常渲染
    expect(
      screen.getByRole("button", { name: "看板" }).getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("T3.2 看板视图的引导内容与列表视图一致", () => {
    authMock.currentUser = ZHINV;
    renderPage("zhinv");
    const listGuide = screen.getByTestId("project-empty-guide").textContent;
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    const boardGuide = screen.getByTestId("project-empty-guide").textContent;
    expect(boardGuide).toBe(listGuide);
  });

  it("T3.3 名下有项目的用户切到看板，四栏看板照常渲染，不显示引导块", () => {
    authMock.currentUser = WOOLENWHIMSY;
    renderPage("woolenwhimsy");
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    expect(screen.getByTestId("project-board")).toBeTruthy();
    expect(screen.queryByTestId("project-empty-guide")).toBeNull();
  });
});
