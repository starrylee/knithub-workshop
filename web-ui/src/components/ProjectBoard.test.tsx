import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import ProjectBoard, {
  STALL_THRESHOLD_DAYS,
  isStalled,
  type BoardProject,
} from "./ProjectBoard";

const DAY_MS = 24 * 60 * 60 * 1000;

// 固定「当前时间」，避免用例随真实时钟漂移
const NOW = new Date("2026-12-28T12:00:00");

function project(partial: Partial<BoardProject>): BoardProject {
  return {
    id: "p1",
    patternName: "测试项目",
    status: "in-progress",
    ...partial,
  };
}

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * DAY_MS).toISOString();
}

describe("isStalled 停滞判定（任务 1）", () => {
  it("T1.1 STALL_THRESHOLD_DAYS 被导出且等于 14", () => {
    expect(STALL_THRESHOLD_DAYS).toBe(14);
  });

  it("T1.2 进行中且 15 天未更新 → 判定停滞", () => {
    expect(isStalled(project({ lastUpdated: daysAgo(15) }), NOW)).toBe(true);
  });

  it("T1.3 进行中且恰好 14 天未更新 → 判定停滞（边界，含阈值）", () => {
    expect(isStalled(project({ lastUpdated: daysAgo(14) }), NOW)).toBe(true);
  });

  it("T1.4 进行中且 13 天前有更新 → 不判定停滞", () => {
    expect(isStalled(project({ lastUpdated: daysAgo(13) }), NOW)).toBe(false);
  });

  it("T1.5 进行中且 lastUpdated 缺失或无法解析 → 不判定停滞", () => {
    expect(isStalled(project({ lastUpdated: undefined }), NOW)).toBe(false);
    expect(isStalled(project({ lastUpdated: "not-a-date" }), NOW)).toBe(false);
  });

  it("T1.6 想开始/暂停中/已完成且久未更新 → 均不判定停滞", () => {
    for (const status of ["todo", "on-hold", "completed"] as const) {
      expect(isStalled(project({ status, lastUpdated: daysAgo(365) }), NOW)).toBe(
        false
      );
    }
  });
});

// 日期相对真实时钟取偏移（45 天前必停滞、3 天前必活跃），避免用例随时间漂移
function daysAgoRelative(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

describe("ProjectBoard 看板停滞徽章（任务 2）", () => {
  function boardWith(projects: BoardProject[]) {
    render(<ProjectBoard projects={projects} />);
    return screen.getByTestId("project-board");
  }

  it("T2.1 进行中且超过阈值未更新的项目，卡片显示「停滞」徽章", () => {
    const board = boardWith([
      project({
        id: "s1",
        patternName: "搁置的毛衣",
        lastUpdated: daysAgoRelative(45),
      }),
    ]);
    const badges = within(board).queryAllByTestId("stall-badge");
    expect(badges).toHaveLength(1);
    expect(badges[0].textContent).toBe("停滞");
  });

  it("T2.2 进行中且阈值内有更新的项目，卡片无徽章", () => {
    const board = boardWith([
      project({
        id: "s2",
        patternName: "活跃的围巾",
        lastUpdated: daysAgoRelative(3),
      }),
    ]);
    expect(within(board).queryAllByTestId("stall-badge")).toHaveLength(0);
  });

  it("T2.3 想开始/暂停中/已完成且久未更新的项目，卡片无徽章", () => {
    const board = boardWith([
      project({
        id: "s3",
        patternName: "想开始的帽子",
        status: "todo",
        lastUpdated: daysAgoRelative(365),
      }),
      project({
        id: "s4",
        patternName: "暂停中的袜子",
        status: "on-hold",
        lastUpdated: daysAgoRelative(365),
      }),
      project({
        id: "s5",
        patternName: "完成的披肩",
        status: "completed",
        lastUpdated: daysAgoRelative(365),
      }),
    ]);
    expect(within(board).queryAllByTestId("stall-badge")).toHaveLength(0);
  });

  it("T2.4 进行中且 lastUpdated 缺失的项目，卡片无徽章", () => {
    const board = boardWith([
      project({ id: "s6", patternName: "无日期的毛衣" }),
    ]);
    expect(within(board).queryAllByTestId("stall-badge")).toHaveLength(0);
  });
});