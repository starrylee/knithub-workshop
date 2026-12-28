import { fireEvent, render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { describe, expect, it } from "vitest"
import NotebookPage from "./NotebookPage"

// FT-015-US-01 任务 4：「项目」Tab 列表/看板双向切换（TDD-Plan T4.1–T4.5）。
// AuthContext 的 createContext 带默认值（currentUser=null），可不包 Provider。

function setupAt(username: string) {
  return render(
    <MemoryRouter initialEntries={[`/users/${username}`]}>
      <Routes>
        <Route path="/users/:username" element={<NotebookPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe("NotebookPage 列表/看板双向切换", () => {
  it("T4.1 默认显示列表视图：「进行中的项目」标题在，看板四栏栏头不在", () => {
    setupAt("woolenwhimsy")
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy()
    expect(screen.queryByRole("heading", { name: /未开始/ })).toBeNull()
  })

  it("T4.2 点击「看板」切换为四栏看板，列表标题消失", () => {
    setupAt("woolenwhimsy")
    fireEvent.click(screen.getByRole("button", { name: "看板" }))
    for (const label of ["未开始", "进行中", "搁置", "已完成"]) {
      expect(
        screen.getByRole("heading", { name: new RegExp(`^${label}`) }),
      ).toBeTruthy()
    }
    expect(screen.queryByRole("heading", { name: "进行中的项目" })).toBeNull()
  })

  it("T4.3 点击「列表」切回列表陈列，看板栏头消失", () => {
    setupAt("woolenwhimsy")
    fireEvent.click(screen.getByRole("button", { name: "看板" }))
    fireEvent.click(screen.getByRole("button", { name: "列表" }))
    expect(screen.getByRole("heading", { name: "进行中的项目" })).toBeTruthy()
    expect(screen.queryByRole("heading", { name: /^未开始/ })).toBeNull()
  })

  it("T4.4 往返切换后列表内容不变：进行中与已完成项目照常显示", () => {
    setupAt("woolenwhimsy")
    fireEvent.click(screen.getByRole("button", { name: "看板" }))
    fireEvent.click(screen.getByRole("button", { name: "列表" }))
    expect(screen.getByText("Autumn Ridgeline Sweater")).toBeTruthy()
    expect(screen.getByText("Linen Stitch Cowl")).toBeTruthy()
    expect(screen.getByRole("heading", { name: "已完成" })).toBeTruthy()
    expect(screen.getByText("Harbor Heel Socks")).toBeTruthy()
    expect(screen.getByText("Snowfield Stranded Hat")).toBeTruthy()
  })

  it("T4.5 视图切换按钮只在「项目」Tab 出现，其他 Tab（如「队列」）没有", () => {
    setupAt("woolenwhimsy")
    fireEvent.click(screen.getByRole("button", { name: /队列/ }))
    expect(screen.queryByRole("button", { name: "列表" })).toBeNull()
    expect(screen.queryByRole("button", { name: "看板" })).toBeNull()
  })
})

describe("NotebookPage 空态引导", () => {
  it("T5.1 无任何项目的用户切换到看板时显示引导文案而非空白", () => {
    setupAt("yarnalchemy")
    fireEvent.click(screen.getByRole("button", { name: "看板" }))
    expect(
      screen.getByText("还没有项目——先去图案库逛逛，挑一个想织的吧。"),
    ).toBeTruthy()
    // 切换控件仍在，用户可切回列表
    expect(screen.getByRole("button", { name: "列表" })).toBeTruthy()
  })
})
