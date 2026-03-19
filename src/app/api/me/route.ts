import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserPermissions } from "@/lib/permissions";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const [user, permissions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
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
    }),
    getUserPermissions(userId),
  ]);

  return NextResponse.json({
    data: {
      ...user,
      permissions: permissions.map((p) => ({
        id: p.id,
        name: p.name,
        type: p.type,
        module: p.module,
        action: p.action,
      })),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json();
  const { name, currentPassword, password } = body;

  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;

  if (password) {
    if (!currentPassword) {
      return NextResponse.json({ error: "请提供当前密码" }, { status: 400 });
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });
    if (!user?.password) {
      return NextResponse.json({ error: "该账号不支持密码修改" }, { status: 400 });
    }
    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) {
      return NextResponse.json({ error: "当前密码错误" }, { status: 400 });
    }
    updateData.password = await bcrypt.hash(password, 10);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: { id: true, name: true, email: true, avatar: true },
  });

  return NextResponse.json({ data: updated });
}
