import { test, expect } from "@playwright/test";

const uid = Date.now();
const projectName = `测试项目_${uid}`;

test.describe("项目管理", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/projects");
    await expect(page.getByRole("heading", { name: "项目管理" })).toBeVisible();
  });

  test("显示项目列表页面及预置项目", async ({ page }) => {
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByPlaceholder("搜索项目名称...")).toBeVisible();

    // 应该显示 seed 创建的测试项目
    await expect(page.getByText("RBAC 系统开发")).toBeVisible();
    await expect(page.getByText("技术部")).toBeVisible(); // 所属部门/使用部门
  });

  test("新增项目（包含所属部门和使用部门）", async ({ page }) => {
    await page.getByRole("button", { name: "新建项目" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("项目名称").fill(projectName);
    await dialog.getByPlaceholder("项目描述").fill("E2E 测试项目描述");

    // 选择负责人（最后一个 combobox）
    const selects = dialog.getByRole("combobox");
    const ownerSelect = selects.last();
    await ownerSelect.click();
    await page.getByRole("option", { name: /技术主管|admin/ }).click();

    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(projectName)).toBeVisible();
  });

  test("项目状态显示正确", async ({ page }) => {
    const row = page.locator("tr", { hasText: projectName });
    await expect(row.getByText("规划中")).toBeVisible();
  });

  test("按状态筛选项目", async ({ page }) => {
    // 筛选「进行中」，新创建项目是规划中，应不可见
    const statusFilter = page.getByRole("combobox").filter({ hasText: /全部状态/ });
    await statusFilter.click();
    await page.getByRole("option", { name: "进行中" }).click();
    await expect(page.getByText(projectName)).not.toBeVisible();

    // 切回全部
    await page.getByRole("combobox").filter({ hasText: /进行中/ }).click();
    await page.getByRole("option", { name: "全部状态" }).click();
    await expect(page.getByText(projectName)).toBeVisible();
  });

  test("搜索项目", async ({ page }) => {
    await page.getByPlaceholder("搜索项目名称...").fill(projectName);
    await expect(page.getByText(projectName)).toBeVisible();

    await page.getByPlaceholder("搜索项目名称...").fill("不存在的项目xyz");
    await expect(page.getByText(projectName)).not.toBeVisible();
  });

  test("编辑项目状态", async ({ page }) => {
    const row = page.locator("tr", { hasText: projectName });
    await row.getByRole("button").first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // 改状态为「进行中」
    const statusSelect = dialog.getByRole("combobox").first();
    await statusSelect.click();
    await page.getByRole("option", { name: "进行中" }).click();

    await dialog.getByRole("button", { name: "保存" }).click();
    await expect(dialog).not.toBeVisible();

    await expect(
      page.locator("tr", { hasText: projectName }).getByText("进行中"),
    ).toBeVisible();
  });

  test("删除项目", async ({ page }) => {
    const row = page.locator("tr", { hasText: projectName });
    await row.getByRole("button").last().click();

    // ConfirmDelete AlertDialog
    const confirmDialog = page.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();

    await expect(page.locator("tr", { hasText: projectName })).not.toBeVisible();
  });
});
