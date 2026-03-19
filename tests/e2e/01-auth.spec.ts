import { test, expect } from "@playwright/test";

// 这组测试不使用登录态，单独验证认证逻辑
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("认证", () => {
  test("未登录访问 /dashboard 不报错（页面正常渲染）", async ({ page }) => {
    await page.goto("/dashboard");
    // 页面应正常渲染，不出现 500 错误
    await expect(page).not.toHaveTitle(/500/);
  });

  test("错误密码登录显示错误提示", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#email").fill("admin@admin.com");
    await page.locator("#password").fill("wrongpassword");
    await page.locator('button[type="submit"]').click();

    await expect(page.getByText("邮箱或密码错误")).toBeVisible();
    expect(page.url()).toContain("/login");
  });

  test("邮箱格式错误时浏览器阻止提交", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#email").fill("not-an-email");
    await page.locator("#password").fill("admin123");
    await page.locator('button[type="submit"]').click();

    // HTML5 validation 阻止提交，仍在登录页
    expect(page.url()).toContain("/login");
  });

  test("正确账密登录后跳转仪表盘", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#email").fill("admin@admin.com");
    await page.locator("#password").fill("admin123");
    await page.locator('button[type="submit"]').click();

    await page.waitForURL("/dashboard");
    await expect(page.getByRole("heading", { name: "欢迎回来" })).toBeVisible();
  });

  test("登录后可以退出登录", async ({ page }) => {
    // 先登录
    await page.goto("/login");
    await page.locator("#email").fill("admin@admin.com");
    await page.locator("#password").fill("admin123");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL("/dashboard");

    // 点击退出（侧边栏按钮）
    await page.getByRole("button", { name: "退出登录" }).click();
    await page.waitForURL("/login");
    // 登录页的提交按钮
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });
});
