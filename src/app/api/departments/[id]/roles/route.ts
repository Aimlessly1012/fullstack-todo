import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/departments/[id]/roles - 获取部门下的所有角色
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const permError = await requirePermission(req, "role:read");
  if (permError) return permError;

  const { id: departmentId } = await params;

  try {
    const roles = await prisma.departmentRole.findMany({
      where: { departmentId },
      select: {
        id: true,
        name: true,
        description: true,
        departmentId: true,
        createdAt: true,
        _count: { select: { userRoles: true } }, // 统计该角色下的用户数
        rolePermissions: {
          select: {
            permission: {
              select: { id: true, name: true, type: true, module: true },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ data: roles });
  } catch (error) {
    console.error("Get department roles error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

// POST /api/departments/[id]/roles - 创建部门角色
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const permError = await requirePermission(req, "role:create");
  if (permError) return permError;

  const { id: departmentId } = await params;

  try {
    const { name, description, permissionIds } = await req.json();

    if (!name) {
      return NextResponse.json({ error: "角色名称必填" }, { status: 400 });
    }

    // 检查该部门下是否已存在同名角色
    const existing = await prisma.departmentRole.findUnique({
      where: {
        departmentId_name: { departmentId, name },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "该部门下角色名已存在" },
        { status: 409 }
      );
    }

    // 验证部门是否存在
    const department = await prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      return NextResponse.json({ error: "部门不存在" }, { status: 404 });
    }

    const role = await prisma.departmentRole.create({
      data: {
        name,
        description,
        departmentId,
        rolePermissions: permissionIds?.length
          ? {
              create: permissionIds.map((permissionId: string) => ({
                permissionId,
              })),
            }
          : undefined,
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

    return NextResponse.json({ data: role }, { status: 201 });
  } catch (error) {
    console.error("Create department role error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
