import projectsData from "../data/project-list.json"

type Project = typeof projectsData[number]

// FT-015-US-01：看板四栏固定顺序，状态命名对齐后端规划（ADR-3）。
// 色板沿用现有色板：进行中金、已完成绿、搁置借原 queued 棕；
// 未开始用中性色（技术设计 U4，开发时定）。
const BOARD_COLUMNS: {
  status: Project["status"]
  label: string
  color: string
}[] = [
  { status: "todo", label: "未开始", color: "#8B8178" },
  { status: "in_progress", label: "进行中", color: "#C9973A" },
  { status: "on_hold", label: "搁置", color: "#7A6655" },
  { status: "done", label: "已完成", color: "#4E7251" },
]

export default function ProjectBoard({ projects }: { projects: Project[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {BOARD_COLUMNS.map((column) => {
        // 归类：按 status 一次过滤分四组，每个项目有且仅归入一栏
        const items = projects.filter((p) => p.status === column.status)
        return (
          <section
            key={column.status}
            className="rounded-xl p-3"
            style={{
              background: "var(--card)",
              border: "1.5px solid var(--border)",
            }}
          >
            <h3
              className="flex items-center justify-between gap-2 mb-3 font-bold text-sm"
              style={{ fontFamily: "Lora, serif", color: column.color }}
            >
              {column.label}
              <span
                className="text-xs px-1.5 py-0.5 rounded-full"
                style={{
                  background: column.color + "22",
                  border: `1px solid ${column.color}44`,
                }}
              >
                {items.length}
              </span>
            </h3>
            {items.length === 0 ? (
              // FT-015-US-01（AC-5）：空栏引导，避免空白页
              <p
                className="text-xs py-2"
                style={{ color: "var(--muted-foreground)" }}
              >
                本栏暂无项目
              </p>
            ) : (
              <div className="space-y-3">
                {items.map((project) => (
                  <article
                    key={project.id}
                    className="rounded-lg p-3"
                    style={{
                      background: "var(--background)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4
                        className="font-bold text-sm"
                        style={{
                          fontFamily: "Lora, serif",
                          color: "var(--foreground)",
                        }}
                      >
                        {project.patternName}
                      </h4>
                      <span
                        className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
                        style={{
                          background: column.color + "22",
                          color: column.color,
                          border: `1px solid ${column.color}44`,
                        }}
                      >
                        {column.label}
                      </span>
                    </div>
                    <p
                      className="text-xs"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      进度: {project.progress}%
                    </p>
                    <p
                      className="text-xs mt-1"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      最近更新:{" "}
                      {new Date(project.lastUpdated).toLocaleDateString(
                        "zh-CN",
                      )}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
