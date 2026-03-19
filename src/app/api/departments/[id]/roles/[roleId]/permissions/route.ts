import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/departments/[id]/roles/[roleId]/permissions - 批量分配权限
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; roleId: string }> }
) {
  const { id: departmentId, roleId } = await params;

  try {
    const { permissionIds } = await req.json();

    if (!Array.isArray(permissionIds)) {
      return NextResponse.json(
        { error: "permissionIds 必须是数组" },
        { status: 400 }
      );
    }

    // 验证角色是否存在且属于该部门
    const role = await prisma.departmentRole.findFirst({
      where: {
        id: roleId,
        departmentId,
      },
    });

    if (!role) {
      return NextResponse.json({ error: "角色不存在" }, { status: 404 });
    }

    // 删除旧权限，创建新权限
    await prisma.$transaction([
      prisma.departmentRolePermission.deleteMany({
        where: { departmentRoleId: roleId },
      }),
      ...(permissionIds.length > 0
        ? [
            prisma.departmentRolePermission.createMany({
              data: permissionIds.map((permissionId: string) => ({
                departmentRoleId: roleId,
                permissionId,
              })),
            }),
          ]
        : []),
    ]);

    // 返回更新后的角色权限
    const updatedRole = await prisma.departmentRole.findUnique({
      where: { id: roleId },
      select: {
        id: true,
        name: true,
        rolePermissions: {
          select: {
            permission: {
              select: { id: true, name: true, type: true, module: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ data: updatedRole });
  } catch (error) {
    console.error("Assign role permissions error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
