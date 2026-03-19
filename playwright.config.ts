import { defineConfig, devices } from "@playwright/test";
import * as dotenv from "dotenv";
import path from "path";

// 加载测试环境变量（覆盖 .env 中的 DATABASE_URL）
dotenv.config({ path: path.resolve(__dirname, ".env.test"), override: true });

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false, // 串行执行，避免数据库冲突
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [["html", { open: "never" }], ["list"]],

  timeout: 15000, // 每个测试最长 15s
  use: {
    baseURL: "http://localhost:3001",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 8000, // 每个 action 最长 8s
  },

  projects: [
    // 第一步：登录并保存认证状态（必须最先运行）
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
    },
    // 认证测试：不带登录态（测试登录/登出本身）
    {
      name: "auth-tests",
      testMatch: /01-auth\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        storageState: { cookies: [], origins: [] },
      },
      dependencies: ["setup"],
    },
    // 业务功能测试：复用 admin 登录态
    {
      name: "chromium",
      testIgnore: /01-auth\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        storageState: "tests/.auth/admin.json",
      },
      dependencies: ["setup"],
    },
  ],

  globalSetup: "./tests/global-setup.ts",

  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3001",
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      DATABASE_URL: process.env.DATABASE_URL!,
      JWT_SECRET: process.env.JWT_SECRET!,
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL!,
      PORT: "3001",
    },
  },
});
