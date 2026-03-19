/**
 * 清空测试数据库中的业务数据，保留 migration 记录
 * 执行顺序遵循外键依赖关系
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🧹 清空测试数据...");

  await prisma.projectMember.deleteMany();
  await prisma.projectDepartment.deleteMany();
  await prisma.project.deleteMany();
  await prisma.userDepartmentRole.deleteMany();
  await prisma.departmentRolePermission.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
  await prisma.departmentRole.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.department.deleteMany();

  console.log("✅ 清空完毕");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
