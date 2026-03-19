import { test, expect } from "@playwright/test";

const uid = Date.now();
const testEmail = `test_${uid}@example.com`;
const testName = `测试用户_${uid}`;

test.describe("用户管理", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/users");
    await expect(page.getByRole("heading", { name: "用户管理" })).toBeVisible();
  });

  test("显示用户列表，包含 admin 用户及其部门角色", async ({ page }) => {
    const table = page.getByRole("table");
    await expect(table.getByText("技术主管").first()).toBeVisible(); // 更新为部门角色
    await expect(table.getByText("admin@admin.com")).toBeVisible();
    await expect(table.getByText("技术部").first()).toBeVisible(); // 显示部门
  });

  test("搜索用户", async ({ page }) => {
    const table = page.getByRole("table");
    await page.getByPlaceholder("搜索用户名/邮箱...").fill("admin");
    await expect(table.getByText("admin@admin.com")).toBeVisible();

    await page.getByPlaceholder("搜索用户名/邮箱...").fill("不存在的用户xyz");
    await expect(table.getByText("admin@admin.com")).not.toBeVisible();
  });

  test("新增用户", async ({ page }) => {
    await page.getByRole("button", { name: "新增用户" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // 使用 id 精确定位 dialog 内的输入框
    await dialog.locator("#user-email").fill(testEmail);
    await dialog.locator("#user-name").fill(testName);
    await dialog.locator("#user-password").fill("password123");
    await dialog.getByRole("button", { name: "创建" }).click();

    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(testEmail)).toBeVisible();
  });

  test("编辑用户姓名", async ({ page }) => {
    const row = page.locator("tr", { hasText: testEmail });
    await row.getByRole("button").first().click();

    const dialog = page.getByRole("dialog");
    const newName = `${testName}_edited`;
    await dialog.locator("#user-name").fill(newName);
    await dialog.getByRole("button", { name: "保存" }).click();

    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(newName)).toBeVisible();
  });

  test("切换用户状态", async ({ page }) => {
    const row = page.locator("tr", { hasText: testEmail });
    const statusBadge = row.getByText("正常");
    await expect(statusBadge).toBeVisible();

    await statusBadge.click();
    await expect(row.getByText("禁用")).toBeVisible();

    // 还原
    await row.getByText("禁用").click();
    await expect(row.getByText("正常")).toBeVisible();
  });

  test("删除用户", async ({ page }) => {
    const row = page.locator("tr", { hasText: testEmail });
    await row.getByRole("button").last().click();

    // ConfirmDelete AlertDialog
    const confirmDialog = page.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();

    await expect(page.locator("tr", { hasText: testEmail })).not.toBeVisible();
  });
});
