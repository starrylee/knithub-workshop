import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import ProjectBoard from "./ProjectBoard"
import projectsData from "../data/project-list.json"

// FT-015-US-01 任务 2：看板四栏归类与栏头计数（TDD-Plan T2.1–T2.5）。
// 用真实演示数据（u1 六条项目、四态分布）驱动，避免纯人造数据脱离契约。
const u1Projects = projectsData.filter((p) => p.userId === "u1")

const COLUMN_LABELS = ["未开始", "进行中", "搁置", "已完成"]

function setup(projects = u1Projects) {
  const result = render(<ProjectBoard projects={projects} />)
  const sections = Array.from(result.container.querySelectorAll("section"))
  return { ...result, sections }
}

function columnLabel(section: Element): string {
  const heading = section.querySelector("h3")
  return (heading?.textContent ?? "").replace(/\d+$/, "")
}

function columnCount(section: Element): number {
  const badge = section.querySelector("h3 span")
  return Number(badge?.textContent)
}

describe("ProjectBoard 四栏归类与栏头计数", () => {
  it("T2.1 渲染四个栏头，依次为未开始、进行中、搁置、已完成", () => {
    const { sections } = setup()
    expect(sections).toHaveLength(4)
    expect(sections.map(columnLabel)).toEqual(COLUMN_LABELS)
  })

  it("T2.2 状态为 todo 的项目只出现在「未开始」栏，不出现在其他三栏", () => {
    const { sections } = setup()
    const todoProject = u1Projects.find((p) => p.status === "todo")!
    const matched = sections.filter((s) =>
      s.textContent?.includes(todoProject.patternName),
    )
    expect(matched).toHaveLength(1)
    expect(columnLabel(matched[0])).toBe("未开始")
  })

  it("T2.3 栏头数量等于该栏实际渲染的卡片数", () => {
    const { sections } = setup()
    for (const section of sections) {
      const cards = section.querySelectorAll("article")
      expect(columnCount(section)).toBe(cards.length)
    }
  })

  it("T2.4 四栏栏头数量之和等于输入项目总数", () => {
    const { sections } = setup()
    const total = sections.reduce((sum, s) => sum + columnCount(s), 0)
    expect(total).toBe(u1Projects.length)
  })

  it("T2.5 给定四态混合数据，每个项目在全板有且仅出现一次", () => {
    const { sections } = setup()
    const allCards = sections.flatMap((s) =>
      Array.from(s.querySelectorAll("article")),
    )
    expect(allCards).toHaveLength(u1Projects.length)
    for (const p of u1Projects) {
      const columnsWith = sections.filter((s) =>
        s.textContent?.includes(p.patternName),
      )
      expect(columnsWith, `${p.patternName} 应恰好在一栏`).toHaveLength(1)
    }
  })
})

describe("ProjectBoard 只读卡片内容", () => {
  function cardIn(column: string, projectName: string): Element {
    const { sections } = setup()
    const section = sections.find((s) => columnLabel(s) === column)!
    const card = Array.from(section.querySelectorAll("article")).find((a) =>
      a.textContent?.includes(projectName),
    )
    expect(card, `${column} 栏应含 ${projectName} 的卡片`).toBeDefined()
    return card!
  }

  it("T3.1 卡片显示图案名称", () => {
    const proj1 = u1Projects.find((p) => p.id === "proj1")!
    const card = cardIn("进行中", proj1.patternName)
    expect(card.textContent).toContain(proj1.patternName)
  })

  it("T3.2 卡片显示状态文本", () => {
    const proj7 = u1Projects.find((p) => p.id === "proj7")!
    const card = cardIn("搁置", proj7.patternName)
    expect(card.textContent).toContain("搁置")
  })

  it("T3.3 卡片显示进度百分比", () => {
    const proj1 = u1Projects.find((p) => p.id === "proj1")!
    const card = cardIn("进行中", proj1.patternName)
    expect(card.textContent).toContain(`${proj1.progress}%`)
  })

  it("T3.4 卡片显示最近更新日期", () => {
    const proj6 = u1Projects.find((p) => p.id === "proj6")!
    const card = cardIn("未开始", proj6.patternName)
    const expected = new Date(proj6.lastUpdated).toLocaleDateString("zh-CN")
    expect(card.textContent).toContain(expected)
  })

  it("T3.5 卡片内不存在按钮、链接、表单控件（只读，无编辑或改状态入口）", () => {
    const { sections } = setup()
    const interactive = sections.flatMap((s) =>
      Array.from(
        s.querySelectorAll(
          "article button, article a, article input, article select, article textarea, article form",
        ),
      ),
    )
    expect(interactive).toHaveLength(0)
  })
})

describe("ProjectBoard 空态引导", () => {
  // 只含「进行中」项目的数据：其余三栏为空
  const onlyInProgress = u1Projects.filter((p) => p.status === "in_progress")

  it("T5.2 有项目但某栏为空时，空栏显示「本栏暂无项目」，有项目的栏不显示", () => {
    const { sections } = setup(onlyInProgress)
    const emptySections = sections.filter((s) => columnLabel(s) !== "进行中")
    expect(emptySections).toHaveLength(3)
    for (const s of emptySections) {
      expect(s.textContent).toContain("本栏暂无项目")
    }
    const busy = sections.find((s) => columnLabel(s) === "进行中")!
    expect(busy.textContent).not.toContain("本栏暂无项目")
  })

  it("T5.3 有项目的栏不受空态引导影响，正常渲染卡片", () => {
    const { sections } = setup(onlyInProgress)
    const busy = sections.find((s) => columnLabel(s) === "进行中")!
    expect(busy.querySelectorAll("article")).toHaveLength(onlyInProgress.length)
  })
})
