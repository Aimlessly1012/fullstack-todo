import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 开始初始化数据...");

  // 1. 创建部门
  const techDept = await prisma.department.upsert({
    where: { id: "tech-dept-id" },
    update: {},
    create: {
      id: "tech-dept-id",
      name: "技术部",
      description: "负责技术研发",
      sort: 1,
    },
  });

  const productDept = await prisma.department.upsert({
    where: { id: "product-dept-id" },
    update: {},
    create: {
      id: "product-dept-id",
      name: "产品部",
      description: "负责产品规划",
      sort: 2,
    },
  });

  console.log("✅ 创建了 2 个部门：技术部 / 产品部");

  // 2. 创建权限
  const permissions = await Promise.all([
    // 菜单权限
    prisma.permission.upsert({
      where: { name: "menu:dashboard" },
      update: {},
      create: {
        name: "menu:dashboard",
        description: "仪表盘",
        type: "menu",
        module: "dashboard",
        action: "read",
        path: "/dashboard",
        icon: "LayoutDashboard",
        sort: 1,
      },
    }),
    prisma.permission.upsert({
      where: { name: "menu:user" },
      update: {},
      create: {
        name: "menu:user",
        description: "用户管理菜单",
        type: "menu",
        module: "user",
        action: "read",
        path: "/users",
        icon: "Users",
        sort: 2,
      },
    }),
    prisma.permission.upsert({
      where: { name: "menu:role" },
      update: {},
      create: {
        name: "menu:role",
        description: "角色管理菜单",
        type: "menu",
        module: "role",
        action: "read",
        path: "/roles",
        icon: "Shield",
        sort: 3,
      },
    }),
    prisma.permission.upsert({
      where: { name: "menu:dept" },
      update: {},
      create: {
        name: "menu:dept",
        description: "部门管理菜单",
        type: "menu",
        module: "dept",
        action: "read",
        path: "/departments",
        icon: "Building",
        sort: 4,
      },
    }),

    // 用户模块按钮权限
    prisma.permission.upsert({
      where: { name: "user:create" },
      update: {},
      create: {
        name: "user:create",
        description: "新增用户",
        type: "button",
        module: "user",
        action: "create",
      },
    }),
    prisma.permission.upsert({
      where: { name: "user:read" },
      update: {},
      create: {
        name: "user:read",
        description: "查看用户",
        type: "button",
        module: "user",
        action: "read",
      },
    }),
    prisma.permission.upsert({
      where: { name: "user:update" },
      update: {},
      create: {
        name: "user:update",
        description: "编辑用户",
        type: "button",
        module: "user",
        action: "update",
      },
    }),
    prisma.permission.upsert({
      where: { name: "user:delete" },
      update: {},
      create: {
        name: "user:delete",
        description: "删除用户",
        type: "button",
        module: "user",
        action: "delete",
      },
    }),

    // 角色模块按钮权限
    prisma.permission.upsert({
      where: { name: "role:create" },
      update: {},
      create: {
        name: "role:create",
        description: "新增角色",
        type: "button",
        module: "role",
        action: "create",
      },
    }),
    prisma.permission.upsert({
      where: { name: "role:read" },
      update: {},
      create: {
        name: "role:read",
        description: "查看角色",
        type: "button",
        module: "role",
        action: "read",
      },
    }),
    prisma.permission.upsert({
      where: { name: "role:update" },
      update: {},
      create: {
        name: "role:update",
        description: "编辑角色",
        type: "button",
        module: "role",
        action: "update",
      },
    }),
    prisma.permission.upsert({
      where: { name: "role:delete" },
      update: {},
      create: {
        name: "role:delete",
        description: "删除角色",
        type: "button",
        module: "role",
        action: "delete",
      },
    }),

    // 项目模块菜单 + 按钮权限
    prisma.permission.upsert({
      where: { name: "menu:project" },
      update: {},
      create: {
        name: "menu:project",
        description: "项目管理菜单",
        type: "menu",
        module: "project",
        action: "read",
        path: "/projects",
        icon: "FolderKanban",
        sort: 5,
      },
    }),
    prisma.permission.upsert({
      where: { name: "project:create" },
      update: {},
      create: {
        name: "project:create",
        description: "新增项目",
        type: "button",
        module: "project",
        action: "create",
      },
    }),
    prisma.permission.upsert({
      where: { name: "project:read" },
      update: {},
      create: {
        name: "project:read",
        description: "查看项目",
        type: "button",
        module: "project",
        action: "read",
      },
    }),
    prisma.permission.upsert({
      where: { name: "project:update" },
      update: {},
      create: {
        name: "project:update",
        description: "编辑项目",
        type: "button",
        module: "project",
        action: "update",
      },
    }),
    prisma.permission.upsert({
      where: { name: "project:delete" },
      update: {},
      create: {
        name: "project:delete",
        description: "删除项目",
        type: "button",
        module: "project",
        action: "delete",
      },
    }),
  ]);

  console.log(`✅ 创建了 ${permissions.length} 个权限`);

  // 3. 创建部门角色（技术部）
  const techAdminRole = await prisma.departmentRole.upsert({
    where: {
      departmentId_name: { departmentId: techDept.id, name: "技术主管" },
    },
    update: {},
    create: {
      name: "技术主管",
      description: "技术部主管，拥有所有技术相关权限",
      departmentId: techDept.id,
    },
  });

  const techDevRole = await prisma.departmentRole.upsert({
    where: {
      departmentId_name: { departmentId: techDept.id, name: "开发工程师" },
    },
    update: {},
    create: {
      name: "开发工程师",
      description: "技术部开发人员",
      departmentId: techDept.id,
    },
  });

  // 创建部门角色（产品部）
  const productManagerRole = await prisma.departmentRole.upsert({
    where: {
      departmentId_name: { departmentId: productDept.id, name: "产品经理" },
    },
    update: {},
    create: {
      name: "产品经理",
      description: "产品部经理",
      departmentId: productDept.id,
    },
  });

  console.log("✅ 创建了部门角色：技术主管 / 开发工程师 / 产品经理");

  // 4. 技术主管绑定所有权限
  for (const perm of permissions) {
    await prisma.departmentRolePermission.upsert({
      where: {
        departmentRoleId_permissionId: {
          departmentRoleId: techAdminRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: { departmentRoleId: techAdminRole.id, permissionId: perm.id },
    });
  }

  // 开发工程师绑定部分权限
  const devPerms = permissions.filter((p) =>
    [
      "menu:dashboard",
      "menu:user",
      "menu:project",
      "user:read",
      "project:read",
      "project:update",
    ].includes(p.name),
  );
  for (const perm of devPerms) {
    await prisma.departmentRolePermission.upsert({
      where: {
        departmentRoleId_permissionId: {
          departmentRoleId: techDevRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: { departmentRoleId: techDevRole.id, permissionId: perm.id },
    });
  }

  // 产品经理绑定权限
  const pmPerms = permissions.filter((p) =>
    [
      "menu:dashboard",
      "menu:project",
      "project:create",
      "project:read",
      "project:update",
    ].includes(p.name),
  );
  for (const perm of pmPerms) {
    await prisma.departmentRolePermission.upsert({
      where: {
        departmentRoleId_permissionId: {
          departmentRoleId: productManagerRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        departmentRoleId: productManagerRole.id,
        permissionId: perm.id,
      },
    });
  }

  console.log("✅ 部门角色权限绑定完成");

  // 5. 创建管理员账号（属于技术部）
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@admin.com" },
    update: {},
    create: {
      email: "admin@admin.com",
      password: hashedPassword,
      name: "技术主管",
      departmentId: techDept.id, // 属于技术部
      accounts: {
        create: {
          provider: "credentials",
          providerAccountId: "admin@admin.com",
        },
      },
    },
  });

  // 6. 给管理员分配技术主管角色
  await prisma.userDepartmentRole.upsert({
    where: {
      userId_departmentId_departmentRoleId: {
        userId: adminUser.id,
        departmentId: techDept.id,
        departmentRoleId: techAdminRole.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      departmentId: techDept.id,
      departmentRoleId: techAdminRole.id,
    },
  });

  // 7. 创建测试项目
  const testProject = await prisma.project.create({
    data: {
      name: "RBAC 系统开发",
      description: "权限管理系统项目",
      status: "active",
      ownerDepartmentId: techDept.id, // 所属技术部
      ownerId: adminUser.id,
      departments: {
        create: [
          { departmentId: techDept.id }, // 技术部使用
          { departmentId: productDept.id }, // 产品部使用
        ],
      },
    },
  });

  console.log("✅ 管理员账号创建完成");
  console.log("   邮箱: admin@admin.com");
  console.log("   密码: admin123");
  console.log("   部门: 技术部");
  console.log("   角色: 技术主管");
  console.log("✅ 测试项目创建完成");
  console.log("   项目: RBAC 系统开发");
  console.log("   所属部门: 技术部");
  console.log("   使用部门: 技术部、产品部");
  console.log("🎉 初始化完成！");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
