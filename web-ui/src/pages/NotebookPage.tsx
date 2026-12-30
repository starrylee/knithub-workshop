import { useState, useEffect, type CSSProperties } from "react";
import { useParams, Navigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import users from "../data/user-list.json";
import projectsData from "../data/project-list.json";
import yarnData from "../data/yarn-stash-list.json";
import patterns from "../data/pattern-list.json";
import forumPosts from "../data/forum-post-list.json";
import ProjectBoard from "../components/ProjectBoard";
import ProjectEmptyGuide from "../components/ProjectEmptyGuide";

type Tab = "projects" | "queue" | "stash" | "following";
// FT-016-US-01：项目 Tab 双视图。选择持久化到 localStorage（见 readStoredView）。
type ProjectView = "list" | "board";

const statusLabels: Record<string, string> = {
  "in-progress": "进行中",
  completed: "已完成",
  queued: "队列中",
};
const statusColors: Record<string, string> = {
  "in-progress": "#C9973A",
  completed: "#4E7251",
  queued: "#7A6655",
};

export default function NotebookPage() {
  const { username } = useParams<{ username: string }>();
  const { currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>((searchParams.get("tab") as Tab) || "projects");
  const [projectView, setProjectView] = useState<ProjectView>(readStoredView);
  // FT-016-US-01：切换视图并持久化选择
  const switchView = (view: ProjectView) => {
    setProjectView(view);
    storeView(view);
  };
  const [newProjectPatternId, setNewProjectPatternId] = useState<string | null>(
    searchParams.get("new")
  );

  // FT-01 兜底（PO 裁定 2026-09-07）：后端真实账号（种子 zhinv / 新注册用户）不在 mock
  // user-list.json 中，个人页以当前登录用户的身份兜底渲染，项目/库存等列表自然为空，
  // 展示空状态即可（匹配大小写不敏感，对齐 FT-01 决策 1/4 口径）。
  // FT-02 阶段 8 数据源切换（import json → fetch）后本兜底退役。
  const fallbackUser: (typeof users)[number] | null =
    currentUser && username && currentUser.username.toLowerCase() === username.toLowerCase()
      ? {
          id: String(currentUser.id), // mock 项目按 "u1" 格式 userId 过滤，数字 id 字符串不会误匹配
          username: currentUser.username,
          displayName: currentUser.displayName,
          avatar: currentUser.avatar,
          password: "", // mock 类型兼容占位，不参与渲染
          location: "",
          bio: "",
          joinedDate: "",
          following: [],
          followers: [],
          projectCount: 0,
          queueCount: 0,
          stashCount: 0,
        }
      : null;

  const pageUser = users.find((u) => u.username === username) ?? fallbackUser;
  if (!pageUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">😕</div>
        <h2 className="text-2xl font-bold mb-3" style={{ fontFamily: "Lora, serif" }}>找不到该用户</h2>
        <Link to="/" style={{ color: "var(--primary)" }}>← 返回首页</Link>
      </div>
    );
  }

  // FT-01-US-02: 登录态改由后端会话供给（id 为 number 自增），mock 数据仍为字符串 id
  // 体系——owner 判定用 username（两个世界一致的主键）保持行为不变
  const isOwner = currentUser?.username === pageUser.username;
  const userProjects = projectsData.filter((p) => p.userId === pageUser.id);
  // FT-018-US-01：空状态引导触发口径——本人主页且名下无项目（tech-design.md「触发判定」）
  const showEmptyGuide = isOwner && userProjects.length === 0;
  const inProgress = userProjects.filter((p) => p.status === "in-progress");
  const completed = userProjects.filter((p) => p.status === "completed");
  const userStash = yarnData.filter((y) => y.userId === pageUser.id);
  const followingUsers = users.filter((u) => pageUser.following.includes(u.id));

  const queuePatternIds = ["p6", "p9", "p11"];
  const queuePatterns = patterns.filter((p) => queuePatternIds.includes(p.id));

  const followingActivity = forumPosts
    .filter((post) => followingUsers.some((u) => u.id === post.authorId))
    .slice(0, 5);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "projects", label: "项目", count: userProjects.length },
    { id: "queue", label: "队列", count: queuePatterns.length },
    { id: "stash", label: "纱线库存", count: userStash.length },
    { id: "following", label: "关注动态", count: followingUsers.length },
  ];

  return (
    <div className="min-h-screen" style={{ background: "var(--background)" }}>
      {/* Profile Header */}
      <div
        className="py-10 relative overflow-hidden"
        style={{ background: "var(--foreground)" }}
      >
        <div
          className="absolute inset-0 opacity-10 bg-center bg-cover"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=1200&h=400&fit=crop&auto=format')" }}
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6">
          <div className="flex items-start gap-5">
            <img
              src={pageUser.avatar}
              alt={pageUser.displayName}
              className="w-20 h-20 rounded-full object-cover shrink-0"
              style={{ border: "3px solid rgba(247,241,232,0.3)" }}
            />
            <div className="flex-1 min-w-0">
              <h1
                className="text-2xl sm:text-3xl font-bold mb-0.5"
                style={{ fontFamily: "Lora, serif", color: "#F7F1E8" }}
              >
                {pageUser.displayName}
              </h1>
              <p className="text-sm mb-2" style={{ color: "#9E8878" }}>
                @{pageUser.username}
                {pageUser.location && <> · 📍 {pageUser.location}</>}
              </p>
              {pageUser.bio && (
                <p className="text-sm max-w-xl leading-relaxed" style={{ color: "#C8B99E" }}>
                  {pageUser.bio}
                </p>
              )}
              <div className="flex gap-5 mt-4 text-sm">
                {[
                  ["项目", pageUser.projectCount],
                  ["收藏", pageUser.queueCount],
                  ["库存纱线", pageUser.stashCount],
                  ["关注者", pageUser.followers.length],
                ].map(([label, count]) => (
                  <div key={label as string}>
                    <span className="font-bold" style={{ color: "#F7F1E8" }}>{count}</span>
                    <span className="ml-1" style={{ color: "#9E8878" }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {pageUser.joinedDate && (
            <p className="mt-3 text-xs" style={{ color: "#6B5040" }}>
              加入时间：{new Date(pageUser.joinedDate).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div
        className="sticky top-16 z-30"
        style={{ background: "var(--card)", borderBottom: "1.5px solid var(--border)" }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors"
                style={{
                  borderColor: tab === t.id ? "var(--primary)" : "transparent",
                  color: tab === t.id ? "var(--primary)" : "var(--muted-foreground)",
                }}
              >
                {t.label}
                <span
                  className="text-xs px-1.5 py-0.5 rounded-full"
                  style={{
                    background: tab === t.id ? "var(--primary)" : "var(--muted)",
                    color: tab === t.id ? "var(--primary-foreground)" : "var(--muted-foreground)",
                  }}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {tab === "projects" && (
          <div>
            {newProjectPatternId && (
              <NewProjectBanner
                patternId={newProjectPatternId}
                onDismiss={() => setNewProjectPatternId(null)}
              />
            )}
            <div className="flex gap-2 mb-6" role="group" aria-label="项目视图切换">
              <button
                type="button"
                aria-pressed={projectView === "list"}
                onClick={() => switchView("list")}
                className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
                style={viewToggleStyle(projectView === "list")}
              >
                列表
              </button>
              <button
                type="button"
                aria-pressed={projectView === "board"}
                onClick={() => switchView("board")}
                className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
                style={viewToggleStyle(projectView === "board")}
              >
                看板
              </button>
            </div>
            {/* FT-018-US-01：本人且无项目——空状态引导替换旧文字行 */}
            {projectView === "list" &&
              (showEmptyGuide ? (
                <ProjectEmptyGuide />
              ) : (
                <>
                  {inProgress.length > 0 && (
                    <section className="mb-10">
                      <h2 className="text-xl font-bold mb-4" style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}>
                        进行中的项目
                      </h2>
                      <div className="space-y-4">
                        {inProgress.map((proj) => <ProjectCard key={proj.id} project={proj} isOwner={isOwner} />)}
                      </div>
                    </section>
                  )}
                  {completed.length > 0 && (
                    <section>
                      <h2 className="text-xl font-bold mb-4" style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}>
                        已完成
                      </h2>
                      <div className="space-y-4">
                        {completed.map((proj) => <ProjectCard key={proj.id} project={proj} isOwner={isOwner} />)}
                      </div>
                    </section>
                  )}
                  {inProgress.length === 0 && completed.length === 0 && (
                    <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>
                      还没有项目——先去图案库逛逛，挑一个想织的吧。
                    </p>
                  )}
                </>
              ))}
            {/* FT-018-US-01：本人且无项目——看板同样显示引导，不渲染四栏看板 */}
            {projectView === "board" &&
              (showEmptyGuide ? (
                <ProjectEmptyGuide />
              ) : (
                <ProjectBoard projects={userProjects} />
              ))}
          </div>
        )}

        {tab === "queue" && (
          <div>
            <h2 className="text-xl font-bold mb-6" style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}>
              项目队列 — 想做但尚未开始
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {queuePatterns.map((pattern) => (
                <Link
                  key={pattern.id}
                  to={`/patterns/${pattern.id}`}
                  className="group block rounded-xl overflow-hidden hover:shadow-md transition-shadow"
                  style={{ background: "var(--card)", border: "1.5px solid var(--border)" }}
                >
                  <img
                    src={pattern.image}
                    alt={pattern.name}
                    className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="p-3">
                    <h3 className="font-bold text-sm mb-0.5" style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}>
                      {pattern.name}
                    </h3>
                    <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>by {pattern.designer}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {tab === "stash" && (
          <div>
            <h2 className="text-xl font-bold mb-6" style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}>
              纱线库存
            </h2>
            <div className="grid gap-3">
              {userStash.map((yarn) => (
                <div
                  key={yarn.id}
                  className="flex items-center gap-4 p-4 rounded-xl"
                  style={{ background: "var(--card)", border: "1.5px solid var(--border)" }}
                >
                  <div
                    className="w-12 h-12 rounded-full shrink-0 flex items-center justify-center text-xl"
                    style={{ background: yarn.colorway + "33", border: `3px solid ${yarn.colorway}` }}
                  >
                    🧶
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
                          {yarn.brand} · {yarn.line}
                        </h3>
                        <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                          {yarn.colorName} · {yarn.weight} · {yarn.fiber}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold" style={{ color: "var(--foreground)" }}>
                          {yarn.gramsRemaining}g 剩余
                        </p>
                        <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                          {yarn.skeinsOwned} 绞共购
                        </p>
                      </div>
                    </div>
                    {yarn.notes && (
                      <p className="text-xs mt-1.5 line-clamp-1" style={{ color: "var(--muted-foreground)" }}>
                        {yarn.notes}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "following" && (
          <div>
            <div className="flex gap-6 mb-8">
              {followingUsers.map((u) => (
                <Link
                  key={u.id}
                  to={`/users/${u.username}`}
                  className="flex flex-col items-center gap-2 group"
                >
                  <img
                    src={u.avatar}
                    alt={u.displayName}
                    className="w-14 h-14 rounded-full object-cover"
                    style={{ border: "2.5px solid var(--border)" }}
                  />
                  <span className="text-xs font-medium text-center" style={{ color: "var(--foreground)" }}>
                    {u.displayName}
                  </span>
                </Link>
              ))}
            </div>

            <h2 className="text-xl font-bold mb-4" style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}>
              关注的动态
            </h2>
            {followingActivity.length > 0 ? (
              <div className="space-y-4">
                {followingActivity.map((post) => {
                  const author = users.find((u) => u.id === post.authorId);
                  return (
                    <div
                      key={post.id}
                      className="p-4 rounded-xl"
                      style={{ background: "var(--card)", border: "1.5px solid var(--border)" }}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <img
                          src={author?.avatar}
                          alt={author?.displayName}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div>
                          <p className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                            {author?.displayName}
                          </p>
                          <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                            {new Date(post.createdAt).toLocaleDateString("zh-CN")}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-medium mb-1" style={{ color: "var(--foreground)" }}>{post.title}</p>
                      <p className="text-xs line-clamp-2" style={{ color: "var(--muted-foreground)" }}>{post.content}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>暂无动态</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ProjectCard({ project, isOwner }: { project: (typeof projectsData)[number]; isOwner: boolean }) {
  const pattern = patterns.find((p) => p.id === project.patternId);

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ background: "var(--card)", border: "1.5px solid var(--border)" }}
    >
      <div className="flex gap-0">
        {project.photos[0] && (
          <div className="w-28 sm:w-36 shrink-0">
            <img
              src={project.photos[0]}
              alt={project.patternName}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3
              className="font-bold text-base"
              style={{ fontFamily: "Lora, serif", color: "var(--foreground)" }}
            >
              {project.patternName}
            </h3>
            <span
              className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
              style={{
                background: statusColors[project.status] + "22",
                color: statusColors[project.status],
                border: `1px solid ${statusColors[project.status]}44`,
              }}
            >
              {statusLabels[project.status]}
            </span>
          </div>
          <p className="text-xs mb-2" style={{ color: "var(--muted-foreground)" }}>
            尺码: {project.size} · 针号: {project.needleSize}
          </p>

          {project.status === "in-progress" && (
            <div className="mb-3">
              <div className="flex justify-between text-xs mb-1" style={{ color: "var(--muted-foreground)" }}>
                <span>进度</span>
                <span>{project.progress}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${project.progress}%` }} />
              </div>
            </div>
          )}

          {project.notes && (
            <p className="text-xs line-clamp-2" style={{ color: "var(--muted-foreground)" }}>
              {project.notes}
            </p>
          )}

          <p className="text-xs mt-2" style={{ color: "var(--muted-foreground)" }}>
            最近更新: {new Date(project.lastUpdated).toLocaleDateString("zh-CN")}
            {project.isPublished && (
              <span className="ml-2" style={{ color: "var(--secondary)" }}>✓ 已发布到画廊</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

// FT-016-US-01：视图记忆。键与取值遵循 tech-design.md「视图记忆」；
// 首次渲染惰性读取，切换时写入；读写失败（如隐私模式）回落列表视图，不报错。
const VIEW_STORAGE_KEY = "knithub.notebook.view";

function readStoredView(): ProjectView {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === "board" ? "board" : "list";
  } catch {
    return "list";
  }
}

function storeView(view: ProjectView) {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    // 写入失败不阻断视图切换，本次选择不持久化
  }
}

// FT-016-US-01：视图切换按钮的选中/未选中样式
function viewToggleStyle(active: boolean): CSSProperties {
  return {
    background: active ? "var(--primary)" : "var(--card)",
    color: active ? "var(--primary-foreground)" : "var(--muted-foreground)",
    border: "1.5px solid var(--border)",
  };
}

function NewProjectBanner({ patternId, onDismiss }: { patternId: string; onDismiss: () => void }) {
  const pattern = patterns.find((p) => p.id === patternId);
  if (!pattern) return null;

  return (
    <div
      className="rounded-xl p-5 mb-6 relative"
      style={{ background: "#FDE8D8", border: "1.5px solid #F4C9B8" }}
    >
      <button
        onClick={onDismiss}
        className="absolute top-3 right-3 text-xl leading-none opacity-50 hover:opacity-100"
      >
        ×
      </button>
      <h3 className="font-bold mb-1" style={{ fontFamily: "Lora, serif", color: "var(--primary)" }}>
        ✨ 开始新项目：{pattern.name}
      </h3>
      <p className="text-sm" style={{ color: "#8B3A2A" }}>
        请前往图案详情页或在下方记录你的项目信息。当前演示版本以本地数据模拟项目创建。
      </p>
    </div>
  );
}
