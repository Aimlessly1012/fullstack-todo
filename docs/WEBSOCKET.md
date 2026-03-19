# WebSocket 心跳检测说明

## 架构

本项目使用自定义 Node.js 服务器（`server.ts`）来同时支持：
- Next.js 应用服务
- WebSocket 心跳检测（`ws://host/api/ws/heartbeat`）

## 关于 HMR WebSocket 警告

在开发模式下，你可能会在浏览器控制台看到如下警告：
```
WebSocket connection to 'ws://localhost:3000/_next/webpack-hmr' failed
```

### 这是正常的！

使用自定义服务器后，Next.js 的热模块重载（HMR）WebSocket 默认不可用。但这**不影响**：
- ✅ 页面功能正常运行
- ✅ WebSocket 心跳正常工作
- ✅ 代码修改后手动刷新页面即可看到更新
- ✅ Fast Refresh 仍然通过轮询模式工作

### 如果想完全隐藏这个警告

在 `.env.local` 中添加：
```bash
# 使用轮询模式代替 WebSocket
WATCHPACK_POLLING=true
```

或者在浏览器控制台中过滤掉 WebSocket 相关警告。

## WebSocket 心跳工作原理

1. **连接建立**：客户端访问 `/dashboard` 时，`HeartbeatProvider` 自动建立 WebSocket 连接
2. **认证验证**：服务端从 Cookie 读取 JWT token 并验证
3. **定时心跳**：每 30 秒发送一次 `ping` 消息
4. **状态检测**：服务端返回 `pong` 消息，包含用户信息
5. **自动跳转**：若 token 失效，自动跳转到登录页
6. **自动重连**：连接断开后 5 秒自动重连

## 消息协议

### 客户端 → 服务端
```json
{ "type": "ping" }
```

### 服务端 → 客户端（成功）
```json
{
  "type": "pong",
  "status": "ok",
  "userId": "xxx",
  "email": "user@example.com",
  "timestamp": 1234567890
}
```

### 服务端 → 客户端（失败）
```json
{
  "type": "pong",
  "status": "error",
  "error": "token 无效或已过期"
}
```

## 测试

运行 WebSocket 心跳测试：
```bash
pnpm test tests/e2e/09-heartbeat.spec.ts
```

覆盖场景：
- ✅ 有效登录态连接
- ✅ 未登录连接被拒绝
- ✅ 无效 token 被拒绝
- ✅ Ping/Pong 消息
- ✅ 自动跳转登录页
- ✅ 自动重连机制
