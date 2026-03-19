import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";

export default async function Home() {
  // 检查登录状态
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (token) {
    try {
      // 验证 token 是否有效
      const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
      await jwtVerify(token, secret);

      // token 有效，重定向到 dashboard
      redirect("/dashboard");
    } catch {
      // token 无效，继续重定向到 login
      redirect("/login");
    }
  }

  // 没有 token，重定向到登录页
  redirect("/login");
}
