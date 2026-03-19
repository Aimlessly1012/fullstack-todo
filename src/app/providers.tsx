"use client";

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * React Query Provider
 * 提供全局数据缓存和状态管理
 */
export function Providers({ children }: { children: React.ReactNode }) {
  // 使用 useState 确保每个客户端会话有独立的 QueryClient 实例
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 数据在 1 分钟内被认为是"新鲜"的，不会重新获取
            staleTime: 60 * 1000,
            // 数据在缓存中保留 5 分钟
            gcTime: 5 * 60 * 1000,
            // 窗口重新获得焦点时，重新获取数据
            refetchOnWindowFocus: true,
            // 网络重新连接时，重新获取数据
            refetchOnReconnect: true,
            // 失败后重试 1 次
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
