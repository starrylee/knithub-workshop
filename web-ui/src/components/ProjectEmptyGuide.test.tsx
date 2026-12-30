import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProjectEmptyGuide from "./ProjectEmptyGuide";

// T1.2 需要真实路由验证「点击前往图案库」：/patterns 用桩页面承载，
// 只断言到达该路由，不耦合 PatternsPage 内部实现。
function renderGuide() {
  return render(
    <MemoryRouter initialEntries={["/users/zhinv"]}>
      <Routes>
        <Route path="/users/:username" element={<ProjectEmptyGuide />} />
        <Route path="/patterns" element={<div>图案库页面</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ProjectEmptyGuide 空状态引导块（任务 1）", () => {
  it("T1.1 引导块渲染标题「还没有项目」与正文建议文案", () => {
    renderGuide();
    expect(screen.getByTestId("project-empty-guide")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "还没有项目" })
    ).toBeTruthy();
    expect(
      screen.getByText("挑一个想织的图案，开始你的第一个编织项目吧。")
    ).toBeTruthy();
  });

  it("T1.2 引导块内含「新建项目」入口，点击后到达 /patterns 页面", () => {
    renderGuide();
    const entry = screen.getByRole("link", { name: "新建项目" });
    expect(entry.getAttribute("href")).toBe("/patterns");
    fireEvent.click(entry);
    expect(screen.getByText("图案库页面")).toBeTruthy();
  });

  it("T1.3 容器与入口带约定 testid：project-empty-guide / empty-guide-new-project", () => {
    renderGuide();
    expect(screen.getByTestId("project-empty-guide")).toBeTruthy();
    expect(screen.getByTestId("empty-guide-new-project")).toBeTruthy();
  });
});
