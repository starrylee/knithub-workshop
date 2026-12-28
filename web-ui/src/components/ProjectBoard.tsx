// FT-016-US-01：四栏只读看板。栏配置与状态映射遵循 tech-design.md
// 「四栏配置与状态映射」。FT-016-US-02：停滞标记（isStalled / STALL_THRESHOLD_DAYS）。

export type ProjectColumnSlug = "todo" | "in-progress" | "on-hold" | "completed";

export interface BoardProject {
  id: string;
  patternName: string;
  status: string;
  progress?: number;
  lastUpdated?: string;
}

export const PROJECT_COLUMNS: {
  slug: ProjectColumnSlug;
  label: string;
  color: string;
}[] = [
  { slug: "todo", label: "想开始", color: "#7A6655" },
  { slug: "in-progress", label: "进行中", color: "#C9973A" },
  { slug: "on-hold", label: "暂停中", color: "#6B7A8F" },
  { slug: "completed", label: "已完成", color: "#4E7251" },
];

// FT-016-US-02：停滞阈值（天），用户 2026-12-28 确认；仅「进行中」参与判定。
export const STALL_THRESHOLD_DAYS = 14;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// 停滞判定纯函数：距 now 满天数 ≥ 阈值即停滞；lastUpdated 缺失或无法解析不标，避免误标。
export function isStalled(project: BoardProject, now: Date = new Date()): boolean {
  if (project.status !== "in-progress") return false;
  if (!project.lastUpdated) return false;
  const updated = new Date(project.lastUpdated);
  if (Number.isNaN(updated.getTime())) return false;
  const daysSince = Math.floor((now.getTime() - updated.getTime()) / MS_PER_DAY);
  return daysSince >= STALL_THRESHOLD_DAYS;
}

export default function ProjectBoard({ projects }: { projects: BoardProject[] }) {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      data-testid="project-board"
    >
      {PROJECT_COLUMNS.map((column) => {
        const columnProjects = projects.filter((p) => p.status === column.slug);
        return (
          <section
            key={column.slug}
            role="group"
            aria-label={column.label}
            className="rounded-xl p-3"
            style={{ background: "var(--muted)", border: "1.5px solid var(--border)" }}
          >
            <header className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold" style={{ color: column.color }}>
                {column.label}
              </h3>
              <span
                data-testid={`column-count-${column.slug}`}
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{
                  background: column.color + "22",
                  color: column.color,
                  border: `1px solid ${column.color}44`,
                }}
              >
                {columnProjects.length}
              </span>
            </header>
            {columnProjects.length === 0 ? (
              <p
                className="text-xs py-6 text-center"
                style={{ color: "var(--muted-foreground)" }}
              >
                暂无项目
              </p>
            ) : (
              <div className="space-y-3">
                {columnProjects.map((project) => (
                  <BoardCard key={project.id} project={project} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

// 紧凑只读卡片：项目名、停滞徽章（仅停滞项目）、进度条（仅进行中）、最近更新日期。
// 不放照片，不响应拖拽。
function BoardCard({ project }: { project: BoardProject }) {
  return (
    <div
      className="rounded-lg p-3"
      style={{ background: "var(--card)", border: "1.5px solid var(--border)" }}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="font-bold text-sm" style={{ color: "var(--foreground)" }}>
          {project.patternName}
        </p>
        {isStalled(project) && (
          <span
            data-testid="stall-badge"
            className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
            style={{
              background: "#9E4B3A22",
              color: "#9E4B3A",
              border: "1px solid #9E4B3A44",
            }}
          >
            停滞
          </span>
        )}
      </div>
      {project.status === "in-progress" && typeof project.progress === "number" && (
        <div className="mb-2">
          <div
            className="flex justify-between text-xs mb-1"
            style={{ color: "var(--muted-foreground)" }}
          >
            <span>进度</span>
            <span>{project.progress}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${project.progress}%` }} />
          </div>
        </div>
      )}
      {project.lastUpdated && (
        <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          最近更新: {new Date(project.lastUpdated).toLocaleDateString("zh-CN")}
        </p>
      )}
    </div>
  );
}
