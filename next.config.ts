import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,

  // 自定义服务器模式下禁用 HMR WebSocket，使用 polling
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer) {
      // 替换 HMR 客户端为 polling 模式
      config.watchOptions = {
        poll: 1000, // 每秒检查一次文件变化
        aggregateTimeout: 300,
      };
    }
    return config;
  },
};

export default nextConfig;
