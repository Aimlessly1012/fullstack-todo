import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { WebSocketServer, WebSocket } from "ws";
import { jwtVerify } from "jose";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  // 创建 WebSocket 服务器（不干扰 Next.js HMR）
  const wss = new WebSocketServer({
    noServer: true, // 改为 noServer 模式，手动处理升级
  });

  // 手动处理 WebSocket 升级请求
  server.on("upgrade", (req, socket, head) => {
    const { pathname } = parse(req.url || "", true);

    // 只处理我们的心跳 WebSocket 路径
    if (pathname === "/api/ws/heartbeat") {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    }
    // 其他路径（如 HMR）不处理，让 socket 保持打开
    // Next.js 在开发模式下会尝试自己处理，但由于我们用了自定义服务器
    // HMR 可能不会完全工作，这是正常的
  });

  console.log(`> WebSocket server ready on ws://${hostname}:${port}/api/ws/heartbeat`);

  wss.on("connection", (ws: WebSocket, req) => {
    console.log("[WS] Client connected");

    // 从 Cookie 中获取 token 进行验证
    const cookies = parseCookies(req.headers.cookie || "");
    const token = cookies.token;

    let isAuthenticated = false;
    let userId: string | undefined;
    let userEmail: string | undefined;

    // 验证初始连接
    if (token) {
      verifyToken(token)
        .then((payload) => {
          isAuthenticated = true;
          userId = payload.userId as string;
          userEmail = payload.email as string;

          ws.send(JSON.stringify({
            type: "auth",
            status: "ok",
            userId,
            email: userEmail
          }));

          console.log(`[WS] User authenticated: ${userEmail}`);
        })
        .catch(() => {
          ws.send(JSON.stringify({
            type: "auth",
            status: "error",
            error: "token 无效或已过期"
          }));
          ws.close();
        });
    } else {
      ws.send(JSON.stringify({
        type: "auth",
        status: "error",
        error: "未登录"
      }));
      ws.close();
      return;
    }

    // 心跳检测
    ws.on("message", async (message) => {
      try {
        const data = JSON.parse(message.toString());

        if (data.type === "ping") {
          // 验证 token 是否仍然有效
          if (token) {
            try {
              const payload = await verifyToken(token);
              ws.send(JSON.stringify({
                type: "pong",
                status: "ok",
                userId: payload.userId,
                email: payload.email,
                timestamp: Date.now()
              }));
            } catch {
              ws.send(JSON.stringify({
                type: "pong",
                status: "error",
                error: "token 无效或已过期"
              }));
              ws.close();
            }
          } else {
            ws.send(JSON.stringify({
              type: "pong",
              status: "error",
              error: "未登录"
            }));
            ws.close();
          }
        }
      } catch (error) {
        console.error("[WS] Message parse error:", error);
      }
    });

    ws.on("close", () => {
      console.log(`[WS] Client disconnected${userEmail ? `: ${userEmail}` : ""}`);
    });

    ws.on("error", (error) => {
      console.error("[WS] WebSocket error:", error);
    });
  });

  server.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});

// 辅助函数：解析 Cookie
function parseCookies(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  cookieHeader.split(";").forEach((cookie) => {
    const [name, ...rest] = cookie.split("=");
    const value = rest.join("=").trim();
    if (name) {
      cookies[name.trim()] = decodeURIComponent(value);
    }
  });
  return cookies;
}

// 辅助函数：验证 JWT
async function verifyToken(token: string) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
  const { payload } = await jwtVerify(token, secret);
  return payload;
}
