# 权限配置指南

## 当前权限粒度

### 权限类型
- **menu**: 菜单权限（控制侧边栏菜单显示）
- **page**: 页面权限（控制页面访问）
- **button**: 按钮权限（控制页面内操作按钮）
- **api**: API 权限（控制 API 访问）

### 现有权限列表

#### 菜单权限
- `menu:dashboard` - 仪表盘菜单
- `menu:user` - 用户管理菜单
- `menu:role` - 角色管理菜单
- `menu:dept` - 部门管理菜单
- `menu:project` - 项目管理菜单

#### 按钮权限
**用户模块**:
- `user:create` - 新增用户
- `user:read` - 查看用户
- `user:update` - 编辑用户
- `user:delete` - 删除用户

**角色模块**:
- `role:create` - 新增角色
- `role:read` - 查看角色
- `role:update` - 编辑角色
- `role:delete` - 删除角色

**项目模块**:
- `project:create` - 新增项目
- `project:read` - 查看项目
- `project:update` - 编辑项目
- `project:delete` - 删除项目

## 权限粒度调整建议

### 1. 细粒度权限（推荐用于敏感操作）

适用于需要精细控制的场景，例如：

```typescript
// 用户模块细粒度权限
user:create          // 创建用户
user:read:basic      // 查看基本信息
user:read:full       // 查看完整信息（包含敏感数据）
user:update:basic    // 修改基本信息
user:update:role     // 修改用户角色
user:update:status   // 启用/禁用用户
user:delete          // 删除用户
user:export          // 导出用户数据
```

### 2. 粗粒度权限（推荐用于简单场景）

适用于权限需求简单的场景：

```typescript
// 简化的权限
user:manage    // 用户管理（包含所有操作）
user:view      // 用户查看（只读）
```

### 3. 数据范围权限

根据数据范围控制访问：

```typescript
// 数据范围
user:read:own        // 只能查看自己的数据
user:read:dept       // 可以查看本部门数据
user:read:all        // 可以查看所有数据
```

### 4. 项目级权限

基于项目的权限控制：

```typescript
// 项目权限
project:member:view      // 查看项目成员
project:member:add       // 添加项目成员
project:member:remove    // 移除项目成员
project:dept:add         // 添加使用部门
project:dept:remove      // 移除使用部门
```

## 如何添加新权限

### 1. 更新 seed 数据

编辑 `prisma/seed.ts`，添加新权限：

```typescript
await prisma.permission.upsert({
  where: { name: "user:export" },
  update: {},
  create: {
    name: "user:export",
    description: "导出用户数据",
    type: "button",
    module: "user",
    action: "export",
  },
}),
```

### 2. 分配权限给角色

在 seed.ts 中将新权限分配给相应角色：

```typescript
// 技术主管拥有导出权限
const exportPerm = permissions.find(p => p.name === "user:export");
if (exportPerm) {
  await prisma.departmentRolePermission.upsert({
    where: {
      departmentRoleId_permissionId: {
        departmentRoleId: techAdminRole.id,
        permissionId: exportPerm.id,
      },
    },
    update: {},
    create: {
      departmentRoleId: techAdminRole.id,
      permissionId: exportPerm.id,
    },
  });
}
```

### 3. 在代码中使用权限

**前端检查**:
```typescript
// 在页面中获取用户权限
const { data: user } = await fetch("/api/me").then(r => r.json());
const hasExportPerm = user.permissions.some(p => p.name === "user:export");

// 条件渲染按钮
{hasExportPerm && (
  <Button onClick={handleExport}>导出</Button>
)}
```

**后端检查**:
```typescript
import { requirePermission } from "@/lib/auth-helpers";

export async function GET(req: NextRequest) {
  // 检查权限
  const permError = await requirePermission(req, "user:export");
  if (permError) return permError;

  // 执行导出逻辑
  // ...
}
```

## 权限最佳实践

### 1. 遵循最小权限原则
- 默认不授予任何权限
- 只授予用户完成工作所需的最小权限
- 定期审查和清理不必要的权限

### 2. 使用描述性命名
- 格式：`模块:操作[:范围]`
- 例如：`user:update:own`（更新自己的用户信息）

### 3. 权限分组
- 按模块分组管理
- 使用 module 字段进行分类
- 便于在 UI 中展示和管理

### 4. 权限继承
- 部门角色之间可以设计继承关系
- 例如：主管角色 = 普通员工角色 + 额外权限

### 5. 审计日志
考虑添加权限使用审计：
```typescript
// 记录敏感操作
await prisma.auditLog.create({
  data: {
    userId,
    action: "user:delete",
    targetId: deletedUserId,
    timestamp: new Date(),
  },
});
```

## 常见权限场景

### 场景 1: 部门经理
```typescript
// 可以管理本部门的用户
permissions: [
  "menu:dashboard",
  "menu:user",
  "user:read:dept",    // 查看部门用户
  "user:update:dept",  // 编辑部门用户
  "user:create",       // 创建用户
]
```

### 场景 2: 项目成员
```typescript
// 只能查看和更新自己参与的项目
permissions: [
  "menu:project",
  "project:read:own",   // 查看自己的项目
  "project:update:own", // 更新自己的项目
]
```

### 场景 3: 系统管理员
```typescript
// 拥有所有权限
permissions: ["*"] // 或者列出所有权限
```

## 权限测试

创建测试用例验证权限控制：

```typescript
test("用户无权限时不能导出数据", async ({ page }) => {
  // 以普通用户登录
  await login(page, "normal@user.com", "password");

  await page.goto("/users");

  // 导出按钮应该不可见
  await expect(page.getByRole("button", { name: "导出" })).not.toBeVisible();
});

test("用户有权限时可以导出数据", async ({ page }) => {
  // 以管理员登录
  await login(page, "admin@admin.com", "admin123");

  await page.goto("/users");

  // 导出按钮应该可见
  await expect(page.getByRole("button", { name: "导出" })).toBeVisible();
});
```
