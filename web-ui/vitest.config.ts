import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"

// FT-015: 前端首个测试框架配置——单元/组件测试（jsdom 环境）。
// 端到端测试（.feature/behave）在 test-automation/，归 /harness-test，不在此运行。
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    include: ["src/**/*.test.{ts,tsx}"],
  },
})
