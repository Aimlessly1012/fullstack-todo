import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/users/:id - 获取单个用户
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "user:read");
  if (permError) return permError;

  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      status: true,
      departmentId: true,
      createdAt: true,
      department: { select: { id: true, name: true } },
      userDepartmentRoles: {
        select: {
          departmentId: true,
          departmentRole: {
            select: {
              id: true,
              name: true,
              description: true,
              department: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  return NextResponse.json({ data: user });
}

// PATCH /api/users/:id - 更新用户
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "user:update");
  if (permError) return permError;

  try {
    const { id } = await params;
    const { name, status, departmentId, departmentRoles } = await req.json();

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(status !== undefined && { status }),
        ...(departmentId !== undefined && { departmentId }),
        ...(departmentRoles && {
          userDepartmentRoles: {
            deleteMany: {},
            create: departmentRoles.map(
              (dr: { departmentId: string; roleId: string }) => ({
                departmentId: dr.departmentId,
                departmentRoleId: dr.roleId,
              })
            ),
          },
        }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        departmentId: true,
        updatedAt: true,
        department: { select: { id: true, name: true } },
        userDepartmentRoles: {
          select: {
            departmentRole: {
              select: {
                id: true,
                name: true,
                department: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ data: user });
  } catch (error) {
    console.error("Update user error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

// DELETE /api/users/:id - 删除用户
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "user:delete");
  if (permError) return permError;

  try {
    const { id } = await params;

    // Prisma 会通过 onDelete: Cascade 自动删除关联数据
    // 包括 Account, UserDepartmentRole, ProjectMember 等
    await prisma.user.delete({ where: { id } });

    return NextResponse.json({ message: "删除成功" });
  } catch (error) {
    console.error("Delete user error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
