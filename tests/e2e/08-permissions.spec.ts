import { test, expect } from "@playwright/test";

// 使用固定名称，避免 worker 重载后 Date.now() 值不一致
const menuName = "menu:e2e_pw_test";
const buttonName = "e2e:create_pw_test";
const apiName = "api:e2e:list_pw_test";

test.describe("权限配置", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/permissions");
    await expect(page.getByRole("heading", { name: "权限配置" })).toBeVisible();
  });

  // ── 页面结构 ──────────────────────────────────────────────────────────────

  test("显示 4 个 Tab 标签", async ({ page }) => {
    await expect(page.getByRole("button").filter({ hasText: "菜单权限" })).toBeVisible();
    await expect(page.getByRole("button").filter({ hasText: "页面权限" })).toBeVisible();
    await expect(page.getByRole("button").filter({ hasText: "按钮权限" })).toBeVisible();
    await expect(page.getByRole("button").filter({ hasText: "API 权限" })).toBeVisible();
  });

  test("菜单权限 Tab 显示预置菜单", async ({ page }) => {
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByText("menu:dashboard")).toBeVisible();
  });

  test("按钮权限 Tab 显示预置按钮", async ({ page }) => {
    await page.getByRole("button").filter({ hasText: "按钮权限" }).click();
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByText("user:create")).toBeVisible();
  });

  // ── 菜单权限 CRUD ─────────────────────────────────────────────────────────

  test("新增菜单权限", async ({ page }) => {
    await page.getByRole("button", { name: "新增权限" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("权限唯一标识").fill(menuName);
    await dialog.getByPlaceholder("权限说明").fill("E2E 测试菜单");
    await dialog.getByPlaceholder("如：user, role, dept, project").fill("e2e");
    await dialog.getByPlaceholder("/users").fill("/e2e-page");

    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(menuName)).toBeVisible();
  });

  test("编辑菜单权限描述", async ({ page }) => {
    const row = page.locator("tr", { hasText: menuName });
    await row.getByRole("button").first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // 标识符编辑时 disabled
    await expect(dialog.getByPlaceholder("权限唯一标识")).toBeDisabled();

    await dialog.getByPlaceholder("权限说明").fill("E2E 更新后的描述");
    await dialog.getByRole("button", { name: "保存" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText("E2E 更新后的描述")).toBeVisible();
  });

  test("重复权限标识报错", async ({ page }) => {
    await page.getByRole("button", { name: "新增权限" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("权限唯一标识").fill(menuName); // 已存在
    await dialog.getByPlaceholder("如：user, role, dept, project").fill("e2e");
    await dialog.getByRole("button", { name: "创建" }).click();

    await expect(dialog.getByText("权限标识已存在")).toBeVisible();
    await dialog.getByRole("button", { name: "取消" }).click();
  });

  // ── 按钮权限 CRUD ─────────────────────────────────────────────────────────

  test("新增按钮权限", async ({ page }) => {
    await page.getByRole("button").filter({ hasText: "按钮权限" }).click();
    await page.getByRole("button", { name: "新增权限" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("权限唯一标识").fill(buttonName);
    await dialog.getByPlaceholder("权限说明").fill("E2E 按钮权限");
    await dialog.getByPlaceholder("如：user, role, dept, project").fill("e2e");

    // 操作类型 select，切换为 create
    await dialog.getByRole("combobox").click();
    await page.getByRole("option", { name: "create" }).click();

    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(buttonName)).toBeVisible();
  });

  test("按钮权限表格显示模块和操作类型", async ({ page }) => {
    await page.getByRole("button").filter({ hasText: "按钮权限" }).click();
    const row = page.locator("tr", { hasText: buttonName });
    await expect(row.getByText("e2e", { exact: true })).toBeVisible();
    await expect(row.getByText("create", { exact: true })).toBeVisible();
  });

  // ── API 权限 CRUD ─────────────────────────────────────────────────────────

  test("新增 API 权限", async ({ page }) => {
    await page.getByRole("button").filter({ hasText: "API 权限" }).click();
    await page.getByRole("button", { name: "新增权限" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder("权限唯一标识").fill(apiName);
    await dialog.getByPlaceholder("权限说明").fill("E2E API 权限");
    await dialog.getByPlaceholder("如：user, role, dept, project").fill("e2e");
    await dialog.getByPlaceholder("/api/users").fill("/api/e2e/list");

    await dialog.getByRole("button", { name: "创建" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByText(apiName)).toBeVisible();
  });

  test("API 权限表格显示 API 路径", async ({ page }) => {
    await page.getByRole("button").filter({ hasText: "API 权限" }).click();
    const row = page.locator("tr", { hasText: apiName });
    await expect(row.getByText("/api/e2e/list")).toBeVisible();
  });

  // ── 删除 ──────────────────────────────────────────────────────────────────

  test("删除菜单权限", async ({ page }) => {
    const row = page.locator("tr", { hasText: menuName });
    await row.getByRole("button").last().click();

    const confirmDialog = page.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();

    await expect(page.locator("tr", { hasText: menuName })).not.toBeVisible();
  });

  test("删除按钮权限", async ({ page }) => {
    await page.getByRole("button").filter({ hasText: "按钮权限" }).click();

    const row = page.locator("tr", { hasText: buttonName });
    await row.getByRole("button").last().click();

    const confirmDialog = page.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();

    await expect(page.locator("tr", { hasText: buttonName })).not.toBeVisible();
  });

  test("删除 API 权限", async ({ page }) => {
    await page.getByRole("button").filter({ hasText: "API 权限" }).click();

    const row = page.locator("tr", { hasText: apiName });
    await row.getByRole("button").last().click();

    const confirmDialog = page.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "删除" }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();

    await expect(page.locator("tr", { hasText: apiName })).not.toBeVisible();
  });
});
