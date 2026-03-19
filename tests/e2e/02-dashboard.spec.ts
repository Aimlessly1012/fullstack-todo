import { test, expect } from "@playwright/test";

test.describe("仪表盘", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "欢迎回来" })).toBeVisible();
  });

  test("显示 4 个统计卡片", async ({ page }) => {
    await expect(page.getByText("用户总数")).toBeVisible();
    await expect(page.getByText("角色数量")).toBeVisible();
    await expect(page.getByText("部门数量")).toBeVisible();
    await expect(page.getByText("权限数量")).toBeVisible();
  });

  test("统计数字加载后为真实数值", async ({ page }) => {
    // Skeleton 消失后，数字不为 0（seed 至少创建了 1 个用户、3 个角色）
    const userCard = page.locator("text=用户总数").locator("../..").locator(".text-3xl");
    await expect(userCard).not.toHaveText("0");
  });

  test("显示快速入口", async ({ page }) => {
    await expect(page.getByText("管理系统用户账号及状态")).toBeVisible();
    await expect(page.getByText("配置角色与权限分配")).toBeVisible();
    await expect(page.getByText("维护组织架构和部门")).toBeVisible();
    await expect(page.getByText("跟踪项目进度与成员")).toBeVisible();
  });

  test("侧边栏包含所有导航菜单", async ({ page }) => {
    await expect(page.getByRole("link", { name: "仪表盘", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "用户管理", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "角色管理", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "部门管理", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "项目管理", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "权限配置", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "个人中心", exact: true })).toBeVisible();
  });
});
