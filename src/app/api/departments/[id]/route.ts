import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/departments/:id
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "menu:dept");
  if (permError) return permError;

  const { id } = await params;

  const dept = await prisma.department.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      description: true,
      parentId: true,
      sort: true,
      createdAt: true,
      _count: { select: { users: true } },
      children: { select: { id: true, name: true } },
    },
  });

  if (!dept) return NextResponse.json({ error: "部门不存在" }, { status: 404 });
  return NextResponse.json({ data: dept });
}

// PATCH /api/departments/:id
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "menu:dept");
  if (permError) return permError;

  try {
    const { id } = await params;
    const { name, description, parentId, sort } = await req.json();

    // 防止把自己设为自己的父节点
    if (parentId === id) {
      return NextResponse.json({ error: "不能将自身设为父部门" }, { status: 400 });
    }

    const dept = await prisma.department.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(parentId !== undefined && { parentId: parentId || null }),
        ...(sort !== undefined && { sort }),
      },
    });

    return NextResponse.json({ data: dept });
  } catch (error) {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

// DELETE /api/departments/:id
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "menu:dept");
  if (permError) return permError;

  try {
    const { id } = await params;

    // 检查是否有子部门
    const children = await prisma.department.count({ where: { parentId: id } });
    if (children > 0) {
      return NextResponse.json(
        { error: "请先删除子部门" },
        { status: 400 },
      );
    }

    // 检查是否有用户
    const users = await prisma.user.count({ where: { departmentId: id } });
    if (users > 0) {
      return NextResponse.json(
        { error: "部门下还有用户，无法删除" },
        { status: 400 },
      );
    }

    await prisma.department.delete({ where: { id } });
    return NextResponse.json({ message: "删除成功" });
  } catch (error) {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
