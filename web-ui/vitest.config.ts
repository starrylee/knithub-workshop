import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

// FT-016 TDD：单元测试独立配置。不复用 vite.config.ts——那份配置带 Figma Make
// 专用插件与部署期逻辑，与测试无关；这里只保留 React 插件与 @ 别名。
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    // globals: true 让 @testing-library/react 注册自动 cleanup，避免用例间 DOM 残留
    globals: true,
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
