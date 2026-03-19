import { NextRequest, NextResponse } from "next/server";
import { getUserPermissions } from "@/lib/permissions";
import { getUserIdFromRequest } from "@/lib/auth-helpers";

// GET /api/debug/permissions - 调试：查看当前用户权限
export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);

  if (!userId) {
    return NextResponse.json({ error: "未登录", userId: null }, { status: 401 });
  }

  try {
    const permissions = await getUserPermissions(userId);
    return NextResponse.json({
      userId,
      permissionCount: permissions.length,
      permissions: permissions.map((p) => p.name),
    });
  } catch (error) {
    console.error("Get permissions error:", error);
    return NextResponse.json(
      { error: "获取权限失败", details: String(error) },
      { status: 500 }
    );
  }
}
