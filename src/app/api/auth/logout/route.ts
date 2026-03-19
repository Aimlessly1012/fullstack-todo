import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ message: "已退出登录" });
  response.cookies.delete("token");
  return response;
}

// 支持 GET 方式访问（侧边栏 Link 跳转）
export async function GET() {
  const response = NextResponse.redirect(
    new URL("/login", process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"),
  );
  response.cookies.delete("token");
  return response;
}
