import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/projects - 项目列表（分页 + 搜索）
export async function GET(req: NextRequest) {
  const permError = await requirePermission(req, "project:read");
  if (permError) return permError;
  const { searchParams } = req.nextUrl;
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 10);
  const keyword = searchParams.get("keyword") ?? "";
  const status = searchParams.get("status") ?? "";

  const where: any = {};
  if (keyword) {
    where.OR = [
      { name: { contains: keyword } },
      { description: { contains: keyword } },
    ];
  }
  if (status) {
    where.status = status;
  }

  const [total, projects] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        ownerDepartment: { select: { id: true, name: true } }, // 所属部门
        departments: {
          // 使用部门
          select: {
            department: { select: { id: true, name: true } },
          },
        },
        owner: { select: { id: true, name: true, avatar: true } },
        _count: { select: { members: true, departments: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    data: projects,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}

// POST /api/projects - 创建项目
export async function POST(req: NextRequest) {
  const permError = await requirePermission(req, "project:create");
  if (permError) return permError;

  try {
    const {
      name,
      description,
      status,
      startDate,
      endDate,
      ownerDepartmentId,
      departmentIds,
      ownerId,
      memberIds,
    } = await req.json();

    if (!name) {
      return NextResponse.json({ error: "项目名称必填" }, { status: 400 });
    }
    if (!ownerId) {
      return NextResponse.json({ error: "项目负责人必填" }, { status: 400 });
    }

    const project = await prisma.project.create({
      data: {
        name,
        description,
        status: status ?? "planning",
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        ownerDepartmentId: ownerDepartmentId || null, // 所属部门
        ownerId,
        departments: departmentIds?.length
          ? {
              create: departmentIds.map((deptId: string) => ({
                departmentId: deptId,
              })),
            }
          : undefined, // 使用部门
        members: memberIds?.length
          ? {
              create: memberIds.map((userId: string) => ({
                userId,
                role: userId === ownerId ? "owner" : "member",
              })),
            }
          : undefined,
      },
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        ownerDepartment: { select: { id: true, name: true } },
        departments: {
          select: { department: { select: { id: true, name: true } } },
        },
        owner: { select: { id: true, name: true } },
        _count: { select: { members: true, departments: true } },
      },
    });

    return NextResponse.json({ data: project }, { status: 201 });
  } catch (error) {
    console.error("Create project error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
