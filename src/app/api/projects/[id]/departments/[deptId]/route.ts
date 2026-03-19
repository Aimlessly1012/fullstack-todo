import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// DELETE /api/projects/[id]/departments/[deptId] - 移除使用部门
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; deptId: string }> }
) {
  const { id: projectId, deptId: departmentId } = await params;

  try {
    // 验证关系是否存在
    const existing = await prisma.projectDepartment.findUnique({
      where: {
        projectId_departmentId: { projectId, departmentId },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "该部门未添加到此项目" },
        { status: 404 }
      );
    }

    // 移除使用部门
    await prisma.projectDepartment.delete({
      where: {
        projectId_departmentId: { projectId, departmentId },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Remove project department error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
