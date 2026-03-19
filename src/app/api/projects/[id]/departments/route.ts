import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/projects/[id]/departments - 添加使用部门
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;

  try {
    const { departmentId } = await req.json();

    if (!departmentId) {
      return NextResponse.json({ error: "部门 ID 必填" }, { status: 400 });
    }

    // 验证项目是否存在
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json({ error: "项目不存在" }, { status: 404 });
    }

    // 验证部门是否存在
    const department = await prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      return NextResponse.json({ error: "部门不存在" }, { status: 404 });
    }

    // 检查是否已添加
    const existing = await prisma.projectDepartment.findUnique({
      where: {
        projectId_departmentId: { projectId, departmentId },
      },
    });

    if (existing) {
      return NextResponse.json({ error: "该部门已添加" }, { status: 409 });
    }

    // 添加使用部门
    await prisma.projectDepartment.create({
      data: {
        projectId,
        departmentId,
      },
    });

    // 返回更新后的项目
    const updatedProject = await prisma.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        departments: {
          select: {
            department: { select: { id: true, name: true } },
          },
        },
      },
    });

    return NextResponse.json({ data: updatedProject });
  } catch (error) {
    console.error("Add project department error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
