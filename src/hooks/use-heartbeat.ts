"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface UseHeartbeatOptions {
  /**
   * 心跳间隔（毫秒），默认 30 秒
   */
  interval?: number;
  /**
   * 是否启用，默认 true
   */
  enabled?: boolean;
}

/**
 * WebSocket 心跳检测 Hook
 *
 * 通过 WebSocket 持久连接定期验证登录态
 * 若服务端返回未授权，自动跳转到登录页
 *
 * @example
 * ```tsx
 * export default function DashboardLayout({ children }) {
 *   useHeartbeat(); // 默认 30s 间隔
 *   return <>{children}</>;
 * }
 * ```
 */
export function useHeartbeat(options: UseHeartbeatOptions = {}) {
  const { interval = 30000, enabled = true } = options;
  const router = useRouter();
  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let isConnecting = false;

    function connect() {
      if (isConnecting || wsRef.current?.readyState === WebSocket.OPEN) {
        return;
      }

      isConnecting = true;

      // 构建 WebSocket URL（自动处理 http/https -> ws/wss）
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/ws/heartbeat`;

      console.log("[Heartbeat] Connecting to WebSocket...");
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("[Heartbeat] WebSocket connected");
        isConnecting = false;

        // 开始定时发送心跳
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }

        timerRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, interval);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          // 处理认证响应
          if (data.type === "auth") {
            if (data.status === "error") {
              console.warn("[Heartbeat] 认证失败:", data.error);
              ws.close();
              router.push("/login");
            } else if (data.status === "ok") {
              console.log("[Heartbeat] 认证成功:", data.email);
            }
          }

          // 处理心跳响应
          if (data.type === "pong") {
            if (data.status === "error") {
              console.warn("[Heartbeat] 登录态失效:", data.error);
              ws.close();
              router.push("/login");
            } else {
              console.log("[Heartbeat] Pong received");
            }
          }
        } catch (error) {
          console.error("[Heartbeat] 消息解析失败:", error);
        }
      };

      ws.onerror = (error) => {
        console.error("[Heartbeat] WebSocket error:", error);
        isConnecting = false;
      };

      ws.onclose = (event) => {
        console.log("[Heartbeat] WebSocket closed:", event.code, event.reason);
        isConnecting = false;

        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }

        // 尝试重连（5秒后）
        if (enabled) {
          reconnectTimerRef.current = setTimeout(() => {
            console.log("[Heartbeat] Attempting to reconnect...");
            connect();
          }, 5000);
        }
      };
    }

    // 初始连接
    connect();

    // 清理函数
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [enabled, interval, router]);
}
