import { test as setup, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

// 保存到 tests/.auth/（playwright.config.ts 中引用的路径）
const authFile = path.join(__dirname, "../.auth/admin.json");
fs.mkdirSync(path.dirname(authFile), { recursive: true });

setup("以管理员身份登录", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill("admin@admin.com");
  await page.locator("#password").fill("admin123");
  await page.locator('button[type="submit"]').click();

  await page.waitForURL("/dashboard");
  await expect(page.getByRole("heading", { name: "欢迎回来" })).toBeVisible();

  // 保存 cookie，后续测试复用
  await page.context().storageState({ path: authFile });
});
