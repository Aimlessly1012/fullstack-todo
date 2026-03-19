import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// 不需要登录就能访问的路由
const PUBLIC_ROUTES = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/auth/github",
  "/api/auth/github/callback",
  "/api/heartbeat", // 心跳检测端点（内部自行验证 token）
  "/login",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 公开路由直接放行
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // 只拦截 /api 路由
  if (!pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  // 读取 Cookie 里的 token
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  try {
    // 验证 JWT
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);

    // 把用户信息注入请求头，供后续 API 使用
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-user-id", payload.userId as string);
    requestHeaders.set("x-user-email", payload.email as string);

    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch (error) {
    return NextResponse.json({ error: "token 无效或已过期" }, { status: 401 });
  }
}

export const config = {
  matcher: ["/api/:path*"],
};
