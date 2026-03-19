import { test, expect } from "@playwright/test";

const uid = Date.now();
const deptName = `测试部门_${uid}`;
const childDeptName = `子部门_${uid}`;

test.describe("部门管理", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/departments");
    await expect(page.getByRole("heading", { name: "部门管理" })).toBeVisible();
  });

  test("空数据时显示占位文本或表格", async ({ page }) => {
    await expect(page.getByRole("table")).toBeVisible();
  });

  test("新增顶级部门", async ({ page }) => {
    await page.getByRole("button", { name: "新增部门" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("如：技术部").fill(deptName);
    await dialog.getByPlaceholder("部门描述").fill("E2E 测试部门");
    await dialog.getByRole("button", { name: "创建" }).click();

    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(deptName)).toBeVisible();
  });

  test("新增子部门", async ({ page }) => {
    await page.getByRole("button", { name: "新增部门" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("如：技术部").fill(childDeptName);

    // 选择上级部门
    await dialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: deptName }).click();

    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(childDeptName)).toBeVisible();
  });

  test("编辑部门信息", async ({ page }) => {
    const row = page.locator("tr", { hasText: deptName }).first();
    await row.getByRole("button").first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("部门描述").fill("已更新的描述");
    await dialog.getByRole("button", { name: "保存" }).click();

    await expect(dialog).not.toBeVisible();
    await expect(page.getByText("已更新的描述")).toBeVisible();
  });

  test("有子部门时不能删除父部门", async ({ page }) => {
    const row = page.locator("tr", { hasText: deptName }).first();
    await row.getByRole("button").last().click();

    // ConfirmDelete AlertDialog 出现
    const confirmDialog = page.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "删除" }).click();

    // API 返回错误，toast.error 显示
    await expect(page.getByText("请先删除子部门")).toBeVisible();
  });

  test("先删除子部门再删父部门", async ({ page }) => {
    // 删除子部门
    const childRow = page.locator("tr", { hasText: childDeptName });
    await expect(childRow).toBeVisible();
    await childRow.getByRole("button").last().click();

    const confirmDialog1 = page.getByRole("alertdialog");
    await expect(confirmDialog1).toBeVisible();
    await confirmDialog1.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();
    await expect(page.locator("tr", { hasText: childDeptName })).not.toBeVisible();

    // 再删父部门
    const parentRow = page.locator("tr", { hasText: deptName });
    await expect(parentRow).toBeVisible();
    await parentRow.getByRole("button").last().click();

    const confirmDialog2 = page.getByRole("alertdialog");
    await expect(confirmDialog2).toBeVisible();
    await confirmDialog2.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();
    await expect(page.locator("tr", { hasText: deptName })).not.toBeVisible();
  });
});
