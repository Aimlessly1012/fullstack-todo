import { execSync } from "child_process";
import * as dotenv from "dotenv";
import path from "path";

export default async function globalSetup() {
  // 确保 .env.test 已加载
  dotenv.config({ path: path.resolve(__dirname, "../.env.test"), override: true });

  console.log("\n🔧 初始化测试数据库...");
  console.log(`   DB: ${process.env.DATABASE_URL}`);

  const env = { ...process.env };

  // 先创建测试数据库（忽略已存在的错误）
  try {
    const dbUrl = new URL(process.env.DATABASE_URL!);
    const dbName = dbUrl.pathname.replace("/", "");
    const baseUrl = `${dbUrl.protocol}//${dbUrl.username ? dbUrl.username + "@" : ""}${dbUrl.host}/postgres`;
    execSync(`psql "${baseUrl}" -c "CREATE DATABASE ${dbName};" 2>/dev/null || true`, {
      env,
      stdio: "pipe",
    });
  } catch {
    // 数据库已存在，忽略
  }

  // 运行 migrations
  execSync("npx prisma migrate deploy", {
    env,
    stdio: "inherit",
    cwd: path.resolve(__dirname, ".."),
  });

  // 清空旧数据再 seed（保证测试幂等）
  execSync(
    `npx ts-node --compiler-options '{"module":"CommonJS"}' tests/helpers/reset-db.ts`,
    {
      env,
      stdio: "inherit",
      cwd: path.resolve(__dirname, ".."),
    },
  );

  // 运行 seed 初始化基础数据
  execSync(
    `npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts`,
    {
      env,
      stdio: "inherit",
      cwd: path.resolve(__dirname, ".."),
    },
  );

  console.log("✅ 测试数据库准备完毕\n");
}
