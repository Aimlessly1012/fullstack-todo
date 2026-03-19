# 后端优化计划

## 优化目标

全面提升后端架构、性能、代码质量和可观测性。

## 优化阶段

### 阶段 1: 架构改进 (Architecture)

#### 1.1 分层架构
- [ ] **Service Layer** - 业务逻辑层
  - 创建 `src/services/` 目录
  - 抽象核心业务逻辑：UserService, RoleService, PermissionService, ProjectService
  - 从 API routes 中分离业务逻辑

- [ ] **Repository Pattern** - 数据访问层
  - 创建 `src/repositories/` 目录
  - 封装 Prisma 查询逻辑
  - 提供统一的数据访问接口

- [ ] **DTO (Data Transfer Objects)** - 数据传输对象
  - 创建 `src/dto/` 目录
  - 定义请求/响应的数据结构
  - 使用 Zod 进行运行时验证

#### 1.2 依赖注入
- [ ] 创建服务容器 `src/lib/container.ts`
- [ ] 实现简单的 DI 系统
- [ ] 便于测试和模块解耦

### 阶段 2: 性能优化 (Performance)

#### 2.1 权限缓存
- [ ] **Redis 集成**
  - 安装 `ioredis`
  - 创建 Redis 客户端 `src/lib/redis.ts`
  - 配置连接池

- [ ] **权限缓存策略**
  - 缓存用户权限列表（TTL: 5分钟）
  - 缓存角色权限映射（TTL: 10分钟）
  - 实现缓存失效机制（角色/权限变更时）

#### 2.2 数据库优化
- [ ] **索引优化**
  - 分析慢查询
  - 添加复合索引
  - 优化外键索引

- [ ] **查询优化**
  - 解决 N+1 查询问题
  - 使用 `select` 减少字段传输
  - 批量查询优化

- [ ] **连接池配置**
  - 优化 Prisma 连接池设置
  - 监控连接使用情况

#### 2.3 响应优化
- [ ] **分页优化**
  - 游标分页（cursor-based）
  - 总数缓存

- [ ] **响应压缩**
  - Gzip/Brotli 压缩
  - 条件压缩配置

### 阶段 3: 代码质量 (Code Quality)

#### 3.1 错误处理
- [ ] **统一错误处理**
  - 创建 `src/lib/errors.ts`
  - 定义错误类型：AppError, ValidationError, AuthError, NotFoundError
  - 创建全局错误处理中间件

- [ ] **错误响应标准化**
  ```typescript
  {
    error: {
      code: "USER_NOT_FOUND",
      message: "用户不存在",
      details?: {...}
    }
  }
  ```

#### 3.2 参数验证
- [ ] **Zod Schema**
  - 创建 `src/schemas/` 目录
  - 为所有 API 定义验证 schema
  - 创建验证中间件

- [ ] **类型安全**
  - 确保端到端类型安全
  - 从 schema 推导 TypeScript 类型

#### 3.3 代码规范
- [ ] **工具配置**
  - ESLint 规则强化
  - Prettier 配置
  - Git hooks (husky + lint-staged)

- [ ] **代码组织**
  - 统一文件命名规范
  - 清晰的目录结构
  - 导出规范

### 阶段 4: 可观测性 (Observability)

#### 4.1 结构化日志
- [ ] **日志系统**
  - 集成 `pino` 日志库
  - 创建 `src/lib/logger.ts`
  - 定义日志级别和格式

- [ ] **日志内容**
  - 请求日志（HTTP method, path, duration, status）
  - 错误日志（stack trace, context）
  - 业务日志（重要操作记录）

#### 4.2 性能监控
- [ ] **APM 集成**
  - 响应时间跟踪
  - 慢查询监控
  - 内存使用监控

- [ ] **自定义指标**
  - API 调用次数
  - 权限检查耗时
  - 缓存命中率

#### 4.3 健康检查
- [ ] **健康检查端点**
  - `GET /api/health` - 基础健康检查
  - `GET /api/health/ready` - 就绪探针
  - `GET /api/health/live` - 存活探针

- [ ] **检查项**
  - 数据库连接
  - Redis 连接
  - 内存使用
  - 磁盘空间

#### 4.4 审计日志
- [ ] **操作审计**
  - 记录敏感操作（CRUD）
  - 用户行为追踪
  - 数据变更记录

## 实施顺序

1. **第一批**（核心架构）
   - Service Layer
   - Repository Pattern
   - 统一错误处理
   - 参数验证

2. **第二批**（性能提升）
   - Redis 缓存
   - 权限缓存
   - 数据库索引优化

3. **第三批**（可观测性）
   - 结构化日志
   - 健康检查
   - 性能监控

4. **第四批**（完善）
   - 审计日志
   - 响应压缩
   - 高级监控指标

## 预期收益

- **架构**: 代码更清晰、易测试、易维护
- **性能**: 响应时间降低 50%+，吞吐量提升 2-3x
- **质量**: 减少 bug，提升开发效率
- **可观测性**: 问题快速定位，性能瓶颈可见

## 评估指标

- API 平均响应时间
- P95/P99 响应时间
- 错误率
- 缓存命中率
- 代码覆盖率
- 测试通过率
