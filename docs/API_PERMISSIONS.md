# API 权限验证配置

## 已添加权限验证的 API 路由

### 用户管理 API
**文件**: `src/app/api/users/route.ts`
- `GET /api/users` - 需要权限: `user:read`
- `POST /api/users` - 需要权限: `user:create`

**文件**: `src/app/api/users/[id]/route.ts`
- `GET /api/users/:id` - 需要权限: `user:read`
- `PATCH /api/users/:id` - 需要权限: `user:update`
- `DELETE /api/users/:id` - 需要权限: `user:delete`

### 角色管理 API
**文件**: `src/app/api/departments/[id]/roles/route.ts`
- `GET /api/departments/:id/roles` - 需要权限: `role:read`
- `POST /api/departments/:id/roles` - 需要权限: `role:create`

**文件**: `src/app/api/departments/[id]/roles/[roleId]/route.ts`
- `GET /api/departments/:id/roles/:roleId` - 需要权限: `role:read`
- `PATCH /api/departments/:id/roles/:roleId` - 需要权限: `role:update`
- `DELETE /api/departments/:id/roles/:roleId` - 需要权限: `role:delete`

### 项目管理 API
**文件**: `src/app/api/projects/route.ts`
- `GET /api/projects` - 需要权限: `project:read`
- `POST /api/projects` - 需要权限: `project:create`

**文件**: `src/app/api/projects/[id]/route.ts`
- `GET /api/projects/:id` - 需要权限: `project:read`
- `PATCH /api/projects/:id` - 需要权限: `project:update`
- `DELETE /api/projects/:id` - 需要权限: `project:delete`

### 部门管理 API
**文件**: `src/app/api/departments/route.ts`
- `GET /api/departments` - 需要权限: `menu:dept`
- `POST /api/departments` - 需要权限: `menu:dept`

**文件**: `src/app/api/departments/[id]/route.ts`
- `GET /api/departments/:id` - 需要权限: `menu:dept`
- `PATCH /api/departments/:id` - 需要权限: `menu:dept`
- `DELETE /api/departments/:id` - 需要权限: `menu:dept`

### 统计数据 API
**文件**: `src/app/api/stats/route.ts`
- `GET /api/stats` - 需要权限: `menu:dashboard`

## 权限验证实现方式

所有 API 路由都使用统一的权限检查助手函数：

```typescript
import { requirePermission } from "@/lib/auth-helpers";

export async function GET(req: NextRequest) {
  const permError = await requirePermission(req, "user:read");
  if (permError) return permError;

  // 业务逻辑...
}
```

## 权限检查流程

1. **提取用户信息**: 从请求头 `x-user-id` 获取当前登录用户 ID
2. **验证权限**: 调用 `userHasPermission(userId, permissionName)` 检查用户是否拥有指定权限
3. **返回结果**:
   - 未登录: 返回 `401 Unauthorized`
   - 无权限: 返回 `403 Forbidden` 并包含所需权限信息
   - 有权限: 返回 `null`，继续执行业务逻辑

## 未添加权限验证的 API

以下 API 暂未添加权限验证（可根据需要添加）:

- `/api/auth/*` - 认证相关接口（登录、注册等）
- `/api/me` - 获取当前用户信息（已在 middleware 中验证登录状态）
- `/api/permissions/*` - 权限管理接口
- `/api/ws/*` - WebSocket 接口

## 后续优化建议

1. **细粒度权限控制**
   - 数据范围权限：如 `user:read:own`（只能查看自己）、`user:read:dept`（只能查看本部门）
   - 字段级权限：敏感字段需要更高权限才能访问

2. **基于项目的权限**
   - 项目 API 可以根据用户在项目使用部门中的角色进行权限检查
   - 使用 `getUserProjectPermissions(userId, projectId)` 进行更精细的控制

3. **权限缓存**
   - 考虑缓存用户权限列表以提高性能
   - 在角色权限变更时清除相关缓存

4. **审计日志**
   - 记录敏感操作的权限检查结果
   - 便于安全审计和问题追踪

## 参考文档

- [权限配置指南](./PERMISSIONS_GUIDE.md) - 详细的权限配置和最佳实践
- [auth-helpers.ts](../src/lib/auth-helpers.ts) - 权限检查辅助函数实现
- [permissions.ts](../src/lib/permissions.ts) - 权限查询函数实现
