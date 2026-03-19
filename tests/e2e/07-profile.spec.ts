import { test, expect } from "@playwright/test";

test.describe("个人中心", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "个人中心" })).toBeVisible();
  });

  test("展示当前用户基本信息", async ({ page }) => {
    await expect(page.getByText("技术主管").first()).toBeVisible();
    await expect(page.getByText("admin@admin.com").first()).toBeVisible();
    await expect(page.getByText("技术部").first()).toBeVisible();
  });

  test("邮箱字段不可编辑", async ({ page }) => {
    await expect(page.locator("#profile-email")).toBeDisabled();
  });

  test("修改姓名成功", async ({ page }) => {
    const input = page.locator("#profile-name");
    await input.clear();
    await input.fill("已更新姓名");
    await page.getByRole("button", { name: "保存信息" }).click();
    await expect(page.getByText("个人信息已更新")).toBeVisible();

    // 概览卡片同步更新
    await expect(page.locator(".text-lg.font-semibold")).toHaveText("已更新姓名");

    // 恢复原名
    await input.clear();
    await input.fill("超级管理员");
    await page.getByRole("button", { name: "保存信息" }).click();
    await expect(page.getByText("个人信息已更新")).toBeVisible();
  });

  test("当前密码错误时报错", async ({ page }) => {
    await page.locator("#pw-current").fill("wrongpassword");
    await page.locator("#pw-new").fill("newpassword123");
    await page.locator("#pw-confirm").fill("newpassword123");
    await page.getByRole("button", { name: "修改密码" }).click();
    await expect(page.getByText("当前密码错误")).toBeVisible();
  });

  test("两次密码不一致时前端拦截", async ({ page }) => {
    await page.locator("#pw-current").fill("admin123");
    await page.locator("#pw-new").fill("newpass123");
    await page.locator("#pw-confirm").fill("differentpass");
    await page.getByRole("button", { name: "修改密码" }).click();
    await expect(page.getByText("两次密码不一致")).toBeVisible();
  });

  test("新密码过短前端拦截", async ({ page }) => {
    await page.locator("#pw-current").fill("admin123");
    await page.locator("#pw-new").fill("abc");
    await page.locator("#pw-confirm").fill("abc");
    await page.getByRole("button", { name: "修改密码" }).click();
    await expect(page.getByText("新密码至少 6 位")).toBeVisible();
  });
});
