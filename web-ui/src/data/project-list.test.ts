import { describe, expect, it } from "vitest"
import projects from "./project-list.json"

// FT-015-US-01 任务 1：演示数据四态契约（TDD-Plan T1.1–T1.3）。
// 状态口径对齐后端规划：todo / in_progress / on_hold / done（ADR-3）。
const FOUR_STATUSES = ["todo", "in_progress", "on_hold", "done"]

describe("project-list.json 演示数据契约", () => {
  it("T1.1 全部项目状态都属于四态集合，无旧 kebab-case 值残留", () => {
    for (const p of projects) {
      expect(
        FOUR_STATUSES,
        `项目 ${p.id} 的状态 ${p.status} 不在四态集合内`,
      ).toContain(p.status)
    }
  })

  it("T1.2 u1 在四种状态下各至少有一条项目", () => {
    const u1Projects = projects.filter((p) => p.userId === "u1")
    for (const status of FOUR_STATUSES) {
      expect(
        u1Projects.some((p) => p.status === status),
        `u1 缺少 ${status} 状态的项目`,
      ).toBe(true)
    }
  })

  it("T1.3 新增样例 proj6/proj7 字段与现有条目一致", () => {
    const requiredFields = [
      "id",
      "userId",
      "patternId",
      "patternName",
      "status",
      "progress",
      "lastUpdated",
    ]
    for (const id of ["proj6", "proj7"]) {
      const p = projects.find((x) => x.id === id)
      expect(p, `缺少样例项目 ${id}`).toBeDefined()
      for (const field of requiredFields) {
        expect(p, `${id} 缺少字段 ${field}`).toHaveProperty(field)
      }
    }

    // proj6：未开始（todo、进度 0、未动工不填 startDate）
    const proj6 = projects.find((x) => x.id === "proj6")!
    expect(proj6.status).toBe("todo")
    expect(proj6.progress).toBe(0)
    expect(proj6).not.toHaveProperty("startDate")

    // proj7：搁置（on_hold、进度 40）
    const proj7 = projects.find((x) => x.id === "proj7")!
    expect(proj7.status).toBe("on_hold")
    expect(proj7.progress).toBe(40)
  })
})
