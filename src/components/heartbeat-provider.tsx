"use client";

import { useHeartbeat } from "@/hooks/use-heartbeat";

interface HeartbeatProviderProps {
  children: React.ReactNode;
  /**
   * 心跳间隔（毫秒），默认 30 秒
   */
  interval?: number;
}

/**
 * 心跳检测提供者组件
 *
 * 通过 WebSocket 长连接包裹在需要登录态保护的布局中
 * 自动定期检测登录态，失效时跳转登录页
 * 支持自动重连机制
 */
export function HeartbeatProvider({
  children,
  interval = 30000,
}: HeartbeatProviderProps) {
  useHeartbeat({ interval });
  return <>{children}</>;
}
