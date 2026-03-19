import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/departments - 部门列表（树形结构）
export async function GET(req: NextRequest) {
  const permError = await requirePermission(req, "menu:dept");
  if (permError) return permError;
  const departments = await prisma.department.findMany({
    orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      parentId: true,
      sort: true,
      createdAt: true,
      _count: { select: { users: true } },
    },
  });

  const tree = buildTree(departments);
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

// POST /api/departments - 新增部门
export async function POST(req: NextRequest) {
  const permError = await requirePermission(req, "menu:dept");
  if (permError) return permError;

  try {
    const { name, description, parentId, sort } = await req.json();

    if (!name) {
      return NextResponse.json({ error: "部门名称必填" }, { status: 400 });
    }

    const dept = await prisma.department.create({
      data: {
        name,
        description,
        parentId: parentId || null,
        sort: sort ?? 0,
      },
    });

    return NextResponse.json({ data: dept }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
