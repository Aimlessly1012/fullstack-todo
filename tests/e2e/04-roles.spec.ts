import { test, expect } from "@playwright/test";

const uid = Date.now();
const roleName = `测试角色_${uid}`;

test.describe("部门角色管理", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/roles");
    await expect(
      page.getByRole("heading", { name: "角色管理" })
    ).toBeVisible();
  });

  test("默认选中第一个部门并显示部门角色", async ({ page }) => {
    // 等待部门选择器加载
    const deptSelect = page.locator('button[role="combobox"]').first();
    await expect(deptSelect).toBeVisible();

    // 应该显示技术部的预置角色
    await expect(page.getByText("技术主管")).toBeVisible();
    await expect(page.getByText("开发工程师")).toBeVisible();
  });

  test("切换部门查看不同的角色", async ({ page }) => {
    // 等待部门选择器加载
    const deptSelect = page.locator('button[role="combobox"]').first();
    await expect(deptSelect).toBeVisible();

    // 切换到产品部
    await deptSelect.click();
    await page.getByRole("option", { name: "产品部" }).click();

    // 应该显示产品部的预置角色
    await expect(page.getByText("产品经理")).toBeVisible();
  });

  test("在部门下新增角色", async ({ page }) => {
    // 确保选中了技术部
    const deptSelect = page.locator('button[role="combobox"]').first();
    await expect(deptSelect).toBeVisible();

    await page.getByRole("button", { name: "新建角色" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder(/例如/).fill(roleName);
    await dialog.getByPlaceholder("角色描述").fill("E2E 测试部门角色");

    // 等待权限列表加载，勾选一些权限
    const firstCheckbox = dialog.getByRole("checkbox").first();
    await expect(firstCheckbox).toBeVisible();
    await firstCheckbox.check();

    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(roleName)).toBeVisible();
  });

  test("编辑部门角色", async ({ page }) => {
    const row = page.locator("tr", { hasText: roleName });
    await row.getByRole("button").first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("角色描述").fill("已修改的部门角色描述");
    await dialog.getByRole("button", { name: "保存" }).click();

    await expect(dialog).not.toBeVisible();
    await expect(page.getByText("已修改的部门角色描述")).toBeVisible();
  });

  test("同一部门下重复角色名报错", async ({ page }) => {
    await page.getByRole("button", { name: "新建角色" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // 使用已存在的角色名
    await dialog.getByPlaceholder(/例如/).fill("技术主管");
    await dialog.getByRole("button", { name: "创建" }).click();

    await expect(
      dialog.getByText(/该部门下角色名已存在/)
    ).toBeVisible();
    await dialog.getByRole("button", { name: "取消" }).click();
  });

  test("删除部门角色", async ({ page }) => {
    const row = page.locator("tr", { hasText: roleName });
    await row.getByRole("button").last().click();

    // ConfirmDelete AlertDialog
    const confirmDialog = page.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();

    await expect(
      page.locator("tr", { hasText: roleName })
    ).not.toBeVisible();
  });

  test("不同部门可以有同名角色", async ({ page }) => {
    const sameName = `通用角色_${Date.now()}`;

    // 在技术部创建角色
    await page.getByRole("button", { name: "新建角色" }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder(/例如/).fill(sameName);
    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();

    // 切换到产品部
    const deptSelect = page.locator('button[role="combobox"]').first();
    await deptSelect.click();
    await page.getByRole("option", { name: "产品部" }).click();

    // 在产品部创建同名角色（应该成功）
    await page.getByRole("button", { name: "新建角色" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder(/例如/).fill(sameName);
    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();

    // 应该能看到同名角色
    await expect(page.getByText(sameName)).toBeVisible();
  });
});
