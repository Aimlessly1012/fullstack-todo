import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/departments/[id]/roles/[roleId] - 获取单个角色详情
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; roleId: string }> }
) {
  const permError = await requirePermission(req, "role:read");
  if (permError) return permError;

  const { id: departmentId, roleId } = await params;

  try {
    const role = await prisma.departmentRole.findFirst({
      where: {
        id: roleId,
        departmentId,
      },
      select: {
        id: true,
        name: true,
        description: true,
        departmentId: true,
        createdAt: true,
        _count: { select: { userRoles: true } },
        rolePermissions: {
          select: {
            permission: {
              select: { id: true, name: true, type: true, module: true },
            },
          },
        },
      },
    });

    if (!role) {
      return NextResponse.json({ error: "角色不存在" }, { status: 404 });
    }

    return NextResponse.json({ data: role });
  } catch (error) {
    console.error("Get department role error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

// PATCH /api/departments/[id]/roles/[roleId] - 更新角色
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; roleId: string }> }
) {
  const permError = await requirePermission(req, "role:update");
  if (permError) return permError;

  const { id: departmentId, roleId } = await params;

  try {
    const { name, description, permissionIds } = await req.json();

    // 验证角色是否存在且属于该部门
    const existing = await prisma.departmentRole.findFirst({
      where: {
        id: roleId,
        departmentId,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "角色不存在" }, { status: 404 });
    }

    // 如果修改了名称，检查新名称是否冲突
    if (name && name !== existing.name) {
      const nameConflict = await prisma.departmentRole.findUnique({
        where: {
          departmentId_name: { departmentId, name },
        },
      });

      if (nameConflict) {
        return NextResponse.json(
          { error: "该部门下角色名已存在" },
          { status: 409 }
        );
      }
    }

    // 更新角色
    const role = await prisma.departmentRole.update({
      where: { id: roleId },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(permissionIds && {
          rolePermissions: {
            deleteMany: {}, // 先删除所有旧权限
            create: permissionIds.map((permissionId: string) => ({
              permissionId,
            })),
          },
        }),
      },
      select: {
        id: true,
        name: true,
        description: true,
        departmentId: true,
        createdAt: true,
        rolePermissions: {
          select: {
            permission: {
              select: { id: true, name: true, type: true, module: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ data: role });
  } catch (error) {
    console.error("Update department role error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

// DELETE /api/departments/[id]/roles/[roleId] - 删除角色
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; roleId: string }> }
) {
  const permError = await requirePermission(req, "role:delete");
  if (permError) return permError;

  const { id: departmentId, roleId } = await params;

  try {
    // 验证角色是否存在且属于该部门
    const existing = await prisma.departmentRole.findFirst({
      where: {
        id: roleId,
        departmentId,
      },
      include: {
        _count: { select: { userRoles: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "角色不存在" }, { status: 404 });
    }

    // 检查是否有用户正在使用该角色
    if (existing._count.userRoles > 0) {
      return NextResponse.json(
        { error: `该角色下还有 ${existing._count.userRoles} 个用户，无法删除` },
        { status: 400 }
      );
    }

    await prisma.departmentRole.delete({
      where: { id: roleId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete department role error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
