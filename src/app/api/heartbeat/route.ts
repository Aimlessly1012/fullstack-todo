import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

/**
 * WebSocket 心跳检测接口
 * GET /api/heartbeat
 *
 * 验证用户登录态是否有效
 * - 成功返回 200 { status: "ok", userId, email }
 * - 失败返回 401 { error: "未登录" | "token 无效或已过期" }
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);

    return NextResponse.json({
      status: "ok",
      userId: payload.userId,
      email: payload.email,
    });
  } catch {
    return NextResponse.json({ error: "token 无效或已过期" }, { status: 401 });
  }
}
