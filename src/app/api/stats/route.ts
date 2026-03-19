import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/stats - 仪表盘统计数据
export async function GET(req: NextRequest) {
  const permError = await requirePermission(req, "menu:dashboard");
  if (permError) return permError;
  const [userCount, roleCount, deptCount, permCount] = await Promise.all([
    prisma.user.count(),
    prisma.departmentRole.count(),
    prisma.department.count(),
    prisma.permission.count(),
  ]);

  return NextResponse.json({
    data: {
      users: userCount,
      roles: roleCount,
      departments: deptCount,
      permissions: permCount,
    },
  });
}
