import { NextRequest, NextResponse } from "next/server";
import { userHasPermission, userHasAnyPermission } from "./permissions";

/**
 * 从请求头获取用户 ID
 */
export function getUserIdFromRequest(req: NextRequest): string | null {
  return req.headers.get("x-user-id");
}

/**
 * 从请求头获取用户邮箱
 */
export function getUserEmailFromRequest(req: NextRequest): string | null {
  return req.headers.get("x-user-email");
}

/**
 * 权限检查中间件辅助函数
 * 在 API 路由中使用，检查用户是否有指定权限
 */
export async function requirePermission(
  req: NextRequest,
  permissionName: string
): Promise<NextResponse | null> {
  const userId = getUserIdFromRequest(req);

  if (!userId) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const hasPermission = await userHasPermission(userId, permissionName);

  if (!hasPermission) {
    return NextResponse.json(
      { error: "权限不足", required: permissionName },
      { status: 403 }
    );
  }

  return null; // 返回 null 表示通过检查
}

/**
 * 权限检查中间件辅助函数（任一权限即可）
 */
export async function requireAnyPermission(
  req: NextRequest,
  permissionNames: string[]
): Promise<NextResponse | null> {
  const userId = getUserIdFromRequest(req);

  if (!userId) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const hasPermission = await userHasAnyPermission(userId, permissionNames);

  if (!hasPermission) {
    return NextResponse.json(
      { error: "权限不足", required: permissionNames },
      { status: 403 }
    );
  }

  return null;
}

/**
 * 使用示例：
 *
 * export async function DELETE(req: NextRequest) {
 *   // 检查权限
 *   const permissionError = await requirePermission(req, "user:delete");
 *   if (permissionError) return permissionError;
 *
 *   // 执行业务逻辑
 *   // ...
 * }
 */
