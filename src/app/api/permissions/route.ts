import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/permissions - 权限列表（树形结构）
export async function GET() {
  const permissions = await prisma.permission.findMany({
    orderBy: [{ module: "asc" }, { sort: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      type: true,
      module: true,
      action: true,
      path: true,
      icon: true,
      sort: true,
      parentId: true,
      _count: { select: { departmentRolePermissions: true } },
    },
  });

  const tree = buildTree(permissions);
  return NextResponse.json({ data: tree });
}

function buildTree(items: any[], parentId: string | null = null): any[] {
  return items
    .filter((item) => item.parentId === parentId)
    .map((item) => ({
      ...item,
      children: buildTree(items, item.id),
    }));
}

// POST /api/permissions - 创建权限
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, description, type, module, action, path, icon, sort, parentId } = body;

  if (!name || !type || !module || !action) {
    return NextResponse.json({ error: "缺少必填字段" }, { status: 400 });
  }

  const existing = await prisma.permission.findUnique({ where: { name } });
  if (existing) {
    return NextResponse.json({ error: "权限标识已存在" }, { status: 409 });
  }

  const permission = await prisma.permission.create({
    data: {
      name,
      description: description || null,
      type,
      module,
      action,
      path: path || null,
      icon: icon || null,
      sort: sort ?? 0,
      parentId: parentId || null,
    },
  });

  return NextResponse.json({ data: permission }, { status: 201 });
}
