import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { requirePermission } from "@/lib/auth-helpers";

// GET /api/users - 获取用户列表
export async function GET(req: NextRequest) {
  const permError = await requirePermission(req, "user:read");
  if (permError) return permError;
  const { searchParams } = req.nextUrl;
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("pageSize") ?? 10);
  const keyword = searchParams.get("keyword") ?? "";

  const where = keyword
    ? {
        OR: [{ name: { contains: keyword } }, { email: { contains: keyword } }],
      }
    : {};

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        status: true,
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
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    data: users,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}

// POST /api/users - 创建用户
export async function POST(req: NextRequest) {
  const permError = await requirePermission(req, "user:create");
  if (permError) return permError;

  try {
    const { email, password, name, departmentId, departmentRoles } =
      await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "邮箱和密码必填" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "邮箱已存在" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        departmentId: departmentId || null,
        accounts: {
          create: { provider: "credentials", providerAccountId: email },
        },
        userDepartmentRoles: departmentRoles?.length
          ? {
              create: departmentRoles.map(
                (dr: { departmentId: string; roleId: string }) => ({
                  departmentId: dr.departmentId,
                  departmentRoleId: dr.roleId,
                })
              ),
            }
          : undefined,
      },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        createdAt: true,
        department: { select: { id: true, name: true } },
        userDepartmentRoles: {
          select: {
            departmentRole: {
              select: {
                id: true,
                name: true,
                department: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ data: user }, { status: 201 });
  } catch (error) {
    console.error("Create user error:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
