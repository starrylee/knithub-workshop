// FT-018-US-01：空状态引导块。文案与入口遵循 tech-design.md
// 「引导块内容与入口」；无 props、无内部状态。
import { Link } from "react-router-dom";

export default function ProjectEmptyGuide() {
  return (
    <div
      data-testid="project-empty-guide"
      className="rounded-xl p-8 text-center"
      style={{ background: "var(--card)", border: "1.5px solid var(--border)" }}
    >
      <h2
        className="text-xl font-bold mb-2"
        style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}
      >
        还没有项目
      </h2>
      <p className="text-sm mb-4" style={{ color: "var(--muted-foreground)" }}>
        挑一个想织的图案，开始你的第一个编织项目吧。
      </p>
      <Link
        to="/patterns"
        data-testid="empty-guide-new-project"
        className="inline-block px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
        style={{
          background: "var(--primary)",
          color: "var(--primary-foreground)",
        }}
      >
        新建项目
      </Link>
    </div>
  );
}
