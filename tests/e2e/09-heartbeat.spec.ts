import { test, expect } from "@playwright/test";

test.describe("WebSocket 心跳检测", () => {
  test("有效登录态 - WebSocket 连接成功并收到认证消息", async ({ page }) => {
    // 使用默认登录态（auth.setup.ts 保存的 cookie）
    await page.goto("/dashboard");

    // 在浏览器上下文中测试 WebSocket 连接
    const result = await page.evaluate(() => {
      return new Promise<{
        connected: boolean;
        authMessage: any;
      }>((resolve, reject) => {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/api/ws/heartbeat`;
        const ws = new WebSocket(wsUrl);

        const timeout = setTimeout(() => {
          ws.close();
          reject(new Error("连接超时"));
        }, 5000);

        ws.onopen = () => {
          console.log("[Test] WebSocket opened");
        };

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "auth") {
            clearTimeout(timeout);
            ws.close();
            resolve({
              connected: true,
              authMessage: data,
            });
          }
        };

        ws.onerror = (error) => {
          clearTimeout(timeout);
          reject(error);
        };

        ws.onclose = () => {
          clearTimeout(timeout);
        };
      });
    });

    expect(result.connected).toBe(true);
    expect(result.authMessage.status).toBe("ok");
    expect(result.authMessage.email).toBe("admin@admin.com");
  });

  test("未登录 - WebSocket 连接被拒绝", async ({ browser }) => {
    // 创建无登录态的上下文
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();

    await page.goto("/login");

    // 测试无登录态的 WebSocket 连接
    const result = await page.evaluate(() => {
      return new Promise<{
        authError: string | null;
        closed: boolean;
      }>((resolve) => {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/api/ws/heartbeat`;
        const ws = new WebSocket(wsUrl);

        let authError: string | null = null;

        const timeout = setTimeout(() => {
          ws.close();
          resolve({ authError, closed: true });
        }, 5000);

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "auth" && data.status === "error") {
            authError = data.error;
          }
        };

        ws.onclose = () => {
          clearTimeout(timeout);
          resolve({ authError, closed: true });
        };
      });
    });

    expect(result.authError).toBe("未登录");
    expect(result.closed).toBe(true);

    await context.close();
  });

  test("token 无效 - WebSocket 连接被拒绝", async ({ browser }) => {
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();

    // 设置一个无效的 token
    await context.addCookies([
      {
        name: "token",
        value: "invalid.jwt.token",
        domain: "localhost",
        path: "/",
      },
    ]);

    await page.goto("/login");

    const result = await page.evaluate(() => {
      return new Promise<{
        authError: string | null;
        closed: boolean;
      }>((resolve) => {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/api/ws/heartbeat`;
        const ws = new WebSocket(wsUrl);

        let authError: string | null = null;

        const timeout = setTimeout(() => {
          ws.close();
          resolve({ authError, closed: true });
        }, 5000);

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "auth" && data.status === "error") {
            authError = data.error;
          }
        };

        ws.onclose = () => {
          clearTimeout(timeout);
          resolve({ authError, closed: true });
        };
      });
    });

    expect(result.authError).toBe("token 无效或已过期");
    expect(result.closed).toBe(true);

    await context.close();
  });

  test("Ping/Pong 心跳消息测试", async ({ page }) => {
    await page.goto("/dashboard");

    // 测试 ping/pong 消息
    const result = await page.evaluate(() => {
      return new Promise<{
        pongReceived: boolean;
        pongData: any;
      }>((resolve, reject) => {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/api/ws/heartbeat`;
        const ws = new WebSocket(wsUrl);

        const timeout = setTimeout(() => {
          ws.close();
          reject(new Error("Pong 响应超时"));
        }, 5000);

        ws.onopen = () => {
          // 发送 ping
          ws.send(JSON.stringify({ type: "ping" }));
        };

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "pong") {
            clearTimeout(timeout);
            ws.close();
            resolve({
              pongReceived: true,
              pongData: data,
            });
          }
        };

        ws.onerror = (error) => {
          clearTimeout(timeout);
          reject(error);
        };
      });
    });

    expect(result.pongReceived).toBe(true);
    expect(result.pongData.status).toBe("ok");
    expect(result.pongData.email).toBe("admin@admin.com");
    expect(result.pongData.timestamp).toBeDefined();
  });

  test("登录态失效后自动跳转登录页", async ({ browser }) => {
    // 创建无登录态的新上下文
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();

    // 直接访问需要登录的页面（dashboard）
    // HeartbeatProvider 会在 mount 时自动建立 WebSocket 连接
    // 发现未登录后跳转
    await page.goto("/dashboard");

    // 等待自动跳转到登录页
    await page.waitForURL("/login", { timeout: 10000 });

    // 验证已在登录页
    await expect(page.locator('button[type="submit"]')).toBeVisible();

    await context.close();
  });

  test("WebSocket 重连机制测试", async ({ page }) => {
    await page.goto("/dashboard");

    // 测试重连逻辑
    const result = await page.evaluate(() => {
      return new Promise<{
        initialConnected: boolean;
        reconnected: boolean;
      }>((resolve, reject) => {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/api/ws/heartbeat`;
        let ws = new WebSocket(wsUrl);
        let initialConnected = false;
        let reconnectAttempted = false;

        const timeout = setTimeout(() => {
          if (ws) ws.close();
          reject(new Error("重连测试超时"));
        }, 15000);

        ws.onopen = () => {
          initialConnected = true;
          // 立即关闭连接模拟断线
          setTimeout(() => {
            ws.close();
          }, 100);
        };

        ws.onclose = () => {
          if (!reconnectAttempted) {
            reconnectAttempted = true;
            // 模拟重连（5秒后）
            setTimeout(() => {
              const ws2 = new WebSocket(wsUrl);
              ws2.onopen = () => {
                clearTimeout(timeout);
                ws2.close();
                resolve({
                  initialConnected,
                  reconnected: true,
                });
              };
              ws2.onerror = () => {
                clearTimeout(timeout);
                reject(new Error("重连失败"));
              };
            }, 5500);
          }
        };
      });
    });

    expect(result.initialConnected).toBe(true);
    expect(result.reconnected).toBe(true);
  });
});
