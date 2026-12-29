import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import NotebookPage from "./NotebookPage";

function renderNotebookPage() {
  return render(
    <MemoryRouter initialEntries={["/users/woolenwhimsy"]}>
      <Routes>
        <Route path="/users/:username" element={<NotebookPage />} />
      </Routes>
    </MemoryRouter>
  );
}

// 视图持久化（任务 6）会写 localStorage；文件级隔离，避免用例间互相污染
beforeEach(() => {
  localStorage.clear();
});

describe("NotebookPage 项目 Tab 列表视图基线（任务 1）", () => {
  it("T1.1 在 MemoryRouter 下渲染 NotebookPage 不报错", () => {
    renderNotebookPage();
    expect(screen.getByRole("heading", { name: "织女" })).toBeTruthy();
  });

  it("T1.2 列表视图按状态分组显示项目（AC-4 比对基线）", () => {
    renderNotebookPage();
    // 「进行中的项目」分组：2 个进行中项目
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Autumn Ridgeline Sweater" })
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Linen Stitch Cowl" })).toBeTruthy();
    // 「已完成」分组：2 个已完成项目
    expect(screen.getByRole("heading", { name: "已完成" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Harbor Heel Socks" })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Snowfield Stranded Hat" })
    ).toBeTruthy();
  });
});

describe("NotebookPage 项目 Tab 视图切换（任务 2）", () => {
  it("T2.1 显示「列表」「看板」切换按钮，默认选中「列表」", () => {
    renderNotebookPage();
    const listButton = screen.getByRole("button", { name: "列表" });
    const boardButton = screen.getByRole("button", { name: "看板" });
    expect(listButton.getAttribute("aria-pressed")).toBe("true");
    expect(boardButton.getAttribute("aria-pressed")).toBe("false");
  });

  it("T2.2 点「看板」后按顺序显示想开始、进行中、暂停中、已完成四栏", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    const board = screen.getByTestId("project-board");
    const headings = within(board)
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(headings).toEqual(["想开始", "进行中", "暂停中", "已完成"]);
  });

  it("T2.3 进行中项目进入「进行中」栏", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    const board = screen.getByTestId("project-board");
    const column = within(board).getByRole("group", { name: "进行中" });
    expect(within(column).getByText("Autumn Ridgeline Sweater")).toBeTruthy();
    expect(within(column).getByText("Linen Stitch Cowl")).toBeTruthy();
  });

  it("T2.4 已完成项目进入「已完成」栏", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    const board = screen.getByTestId("project-board");
    const column = within(board).getByRole("group", { name: "已完成" });
    expect(within(column).getByText("Harbor Heel Socks")).toBeTruthy();
    expect(within(column).getByText("Snowfield Stranded Hat")).toBeTruthy();
  });

  it("T2.5 切到看板后，列表分组标题不再显示", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    expect(screen.queryByRole("heading", { name: "进行中的项目" })).toBeNull();
  });
});

describe("NotebookPage 项目 Tab 看板栏头（任务 3）", () => {
  function renderBoard() {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    return screen.getByTestId("project-board");
  }

  it("T3.1 每栏栏头显示状态名", () => {
    const board = renderBoard();
    for (const label of ["想开始", "进行中", "暂停中", "已完成"]) {
      const column = within(board).getByRole("group", { name: label });
      expect(within(column).getByRole("heading", { name: label })).toBeTruthy();
    }
  });

  it("T3.2 「进行中」栏头数量为 2，与该状态项目数一致", () => {
    const board = renderBoard();
    expect(within(board).getByTestId("column-count-in-progress").textContent).toBe("2");
  });

  it("T3.3 「已完成」栏头数量为 2", () => {
    const board = renderBoard();
    expect(within(board).getByTestId("column-count-completed").textContent).toBe("2");
  });

  it("T3.4 「想开始」「暂停中」栏头数量为 0", () => {
    const board = renderBoard();
    expect(within(board).getByTestId("column-count-todo").textContent).toBe("0");
    expect(within(board).getByTestId("column-count-on-hold").textContent).toBe("0");
  });
});

describe("NotebookPage 项目 Tab 看板空栏（任务 4）", () => {
  function renderBoard() {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    return screen.getByTestId("project-board");
  }

  it("T4.1 没有项目的栏显示空状态提示文案", () => {
    const board = renderBoard();
    const todoColumn = within(board).getByRole("group", { name: "想开始" });
    expect(within(todoColumn).getByText("暂无项目")).toBeTruthy();
    const onHoldColumn = within(board).getByRole("group", { name: "暂停中" });
    expect(within(onHoldColumn).getByText("暂无项目")).toBeTruthy();
  });

  it("T4.2 空栏同时显示空状态提示与数量 0", () => {
    const board = renderBoard();
    const todoColumn = within(board).getByRole("group", { name: "想开始" });
    expect(within(todoColumn).getByText("暂无项目")).toBeTruthy();
    expect(within(todoColumn).getByTestId("column-count-todo").textContent).toBe("0");
  });

  it("T4.3 存在空栏时页面渲染完整不报错，有项目的栏正常显示", () => {
    const board = renderBoard();
    expect(within(board).getAllByRole("group")).toHaveLength(4);
    const inProgressColumn = within(board).getByRole("group", { name: "进行中" });
    expect(within(inProgressColumn).getByText("Autumn Ridgeline Sweater")).toBeTruthy();
  });
});

describe("NotebookPage 项目 Tab 切回列表（任务 5）", () => {
  it("T5.1 切到看板再切回「列表」后，四栏消失", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    expect(screen.getByTestId("project-board")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "列表" }));
    expect(screen.queryByTestId("project-board")).toBeNull();
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy();
  });

  it("T5.2 切回「列表」后，分组标题与项目卡片和切换前一致", () => {
    renderNotebookPage();
    // 切换前：记录列表视图中的项目卡片标题
    const before = [
      "Autumn Ridgeline Sweater",
      "Linen Stitch Cowl",
      "Harbor Heel Socks",
      "Snowfield Stranded Hat",
    ].map((name) => !!screen.queryByRole("heading", { name }));
    expect(before.every(Boolean)).toBe(true);
    // 切到看板再切回列表
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    fireEvent.click(screen.getByRole("button", { name: "列表" }));
    // 切换后：分组标题与项目卡片齐全，与切换前一致
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "已完成" })).toBeTruthy();
    for (const name of [
      "Autumn Ridgeline Sweater",
      "Linen Stitch Cowl",
      "Harbor Heel Socks",
      "Snowfield Stranded Hat",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeTruthy();
    }
  });

  it("T5.3 视图切换后切到「队列」Tab，队列内容正常显示", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    fireEvent.click(screen.getByRole("button", { name: /队列/ }));
    expect(screen.getByRole("heading", { name: /项目队列/ })).toBeTruthy();
  });
});

describe("NotebookPage 项目 Tab 视图持久化（任务 6）", () => {
  const VIEW_KEY = "knithub.notebook.view";

  it("T6.1 切到看板后，localStorage 写入 board", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    expect(localStorage.getItem(VIEW_KEY)).toBe("board");
  });

  it("T6.2 切到看板后离开页面再回来，仍显示看板视图", () => {
    const first = renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    first.unmount(); // 离开页面
    renderNotebookPage(); // 再回来
    expect(screen.getByTestId("project-board")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "看板" }).getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("T6.3 切回列表后 localStorage 更新为 list，重新挂载显示列表视图", () => {
    const first = renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    fireEvent.click(screen.getByRole("button", { name: "列表" }));
    expect(localStorage.getItem(VIEW_KEY)).toBe("list");
    first.unmount();
    renderNotebookPage();
    expect(screen.queryByTestId("project-board")).toBeNull();
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy();
  });

  it("T6.4 localStorage 读取抛异常时，回落列表视图且页面不报错", () => {
    const originalGetItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function () {
      throw new Error("privacy mode");
    };
    try {
      renderNotebookPage();
      expect(screen.getByRole("heading", { name: "织女" })).toBeTruthy();
      expect(screen.queryByTestId("project-board")).toBeNull();
      expect(
        screen.getByRole("button", { name: "列表" }).getAttribute("aria-pressed")
      ).toBe("true");
    } finally {
      Storage.prototype.getItem = originalGetItem;
    }
  });
});

describe("NotebookPage 项目 Tab 停滞标记视图隔离（任务 3）", () => {
  it("T3.1 列表视图下，页面不出现「停滞」字样", () => {
    renderNotebookPage();
    // 演示数据含久未更新的进行中项目，列表视图不得显示停滞标记
    expect(screen.queryByText("停滞")).toBeNull();
  });

  it("T3.2 切到看板后，「进行中」栏久未更新的项目卡片带「停滞」徽章", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    const board = screen.getByTestId("project-board");
    const inProgressColumn = within(board).getByRole("group", {
      name: "进行中",
    });
    const badges = within(inProgressColumn).queryAllByTestId("stall-badge");
    expect(badges.length).toBeGreaterThanOrEqual(1);
  });

  it("T3.3 切回列表后，「停滞」徽章消失", () => {
    renderNotebookPage();
    fireEvent.click(screen.getByRole("button", { name: "看板" }));
    fireEvent.click(screen.getByRole("button", { name: "列表" }));
    expect(screen.queryAllByTestId("stall-badge")).toHaveLength(0);
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy();
  });
});
