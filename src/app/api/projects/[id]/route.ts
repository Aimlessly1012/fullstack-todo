import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/projects/:id
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "project:read");
  if (permError) return permError;

  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      startDate: true,
      endDate: true,
      ownerDepartmentId: true,
      createdAt: true,
      updatedAt: true,
      ownerDepartment: { select: { id: true, name: true } }, // 所属部门
      departments: {
        // 使用部门
        select: {
          department: { select: { id: true, name: true } },
        },
      },
      owner: { select: { id: true, name: true, avatar: true } },
      members: {
        select: {
          role: true,
          user: { select: { id: true, name: true, avatar: true } },
        },
      },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "项目不存在" }, { status: 404 });
  }

  return NextResponse.json({ data: project });
}

// PATCH /api/projects/:id
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "project:update");
  if (permError) return permError;

  try {
    const { id } = await params;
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

    const project = await prisma.project.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(status && { status }),
        ...(startDate !== undefined && {
          startDate: startDate ? new Date(startDate) : null,
        }),
        ...(endDate !== undefined && {
          endDate: endDate ? new Date(endDate) : null,
        }),
        ...(ownerDepartmentId !== undefined && {
          ownerDepartmentId: ownerDepartmentId || null,
        }),
        ...(ownerId && { ownerId }),
        ...(departmentIds && {
          departments: {
            deleteMany: {},
            create: departmentIds.map((deptId: string) => ({
              departmentId: deptId,
            })),
          },
        }),
        ...(memberIds && {
          members: {
            deleteMany: {},
            create: memberIds.map((userId: string) => ({
              userId,
              role: userId === (ownerId ?? undefined) ? "owner" : "member",
            })),
          },
        }),
      },
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        startDate: true,
        endDate: true,
        updatedAt: true,
        ownerDepartment: { select: { id: true, name: true } },
        departments: {
          select: { department: { select: { id: true, name: true } } },
        },
        owner: { select: { id: true, name: true } },
        _count: { select: { members: true, departments: true } },
      },
    });

    return NextResponse.json({ data: project });
  } catch (error) {
    console.error("Update project error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

// DELETE /api/projects/:id
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permError = await requirePermission(req, "project:delete");
  if (permError) return permError;

  try {
    const { id } = await params;
    // Prisma 会通过 onDelete: Cascade 自动删除关联数据
    // 包括 ProjectMember, ProjectDepartment 等
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ message: "删除成功" });
  } catch (error) {
    console.error("Delete project error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
