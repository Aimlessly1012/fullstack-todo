import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PATCH /api/permissions/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json();
  const { description, module, action, path, icon, sort, parentId } = body;

  const permission = await prisma.permission.update({
    where: { id },
    data: {
      ...(description !== undefined && { description: description || null }),
      ...(module && { module }),
      ...(action && { action }),
      ...(path !== undefined && { path: path || null }),
      ...(icon !== undefined && { icon: icon || null }),
      ...(sort !== undefined && { sort: Number(sort) }),
      ...(parentId !== undefined && { parentId: parentId || null }),
    },
  });

  return NextResponse.json({ data: permission });
}

// DELETE /api/permissions/[id]
export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const perm = await prisma.permission.findUnique({
    where: { id },
    include: { children: true },
  });

  if (!perm) {
    return NextResponse.json({ error: "权限不存在" }, { status: 404 });
  }

  if (perm.children.length > 0) {
    return NextResponse.json({ error: "请先删除子权限" }, { status: 400 });
  }

  await prisma.permission.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
