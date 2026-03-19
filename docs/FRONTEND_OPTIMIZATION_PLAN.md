# 前端组件交互优化计划

> 基于已安装技能：react、react-expert、react-best-practices、react-performance、nextjs-expert、ui-ux-pro-max

## 📊 当前问题分析

### 1. 性能问题 (react-performance)

#### ❌ 问题
- **重复数据请求**: Dashboard 和 Sidebar 独立获取用户数据
- **缺少数据缓存**: 没有使用 TanStack Query 或 SWR
- **过度客户端渲染**: 所有页面都是 Client Components
- **搜索无防抖**: 每次按键都触发 API 请求

#### ✅ 优化方案
1. 引入 **TanStack Query** 进行数据缓存和状态同步
2. 使用 **防抖（debounce）** 优化搜索输入
3. 转换为 **Server Components**（数据获取）+ Client Components（交互）
4. 使用 **Suspense** 边界实现流式渲染

---

### 2. 状态管理问题 (react-expert)

#### ❌ 问题
- **状态分散**: 每个组件独立管理数据
- **无全局状态**: 用户信息重复获取
- **无乐观更新**: 操作后需要等待服务器响应

#### ✅ 优化方案
1. 引入 **Zustand** 管理全局状态（用户信息、权限）
2. 实现 **乐观更新** 提升交互响应速度
3. 使用 **React Context** 共享认证状态

---

### 3. Next.js 架构问题 (nextjs-expert)

#### ❌ 问题
```tsx
// 当前：过度使用 'use client'
"use client";  // ❌ 整个页面都是客户端组件
export default function DashboardPage() {
  const [stats, setStats] = useState<Record<string, number>>({});
  useEffect(() => {
    fetch("/api/stats")  // ❌ 客户端数据获取
      .then((r) => r.json())
      .then((d) => setStats(d.data));
  }, []);
  // ...
}
```

#### ✅ 优化方案
```tsx
// 优化后：Server Component + Client Component 分离
// app/(dashboard)/dashboard/page.tsx (Server Component)
export default async function DashboardPage() {
  const stats = await fetch('/api/stats').then(r => r.json());  // ✅ 服务端获取

  return <DashboardContent initialStats={stats.data} />;  // ✅ 传递给客户端组件
}

// components/dashboard-content.tsx (Client Component)
"use client";
export function DashboardContent({ initialStats }) {
  // 只处理交互逻辑
}
```

---

### 4. 用户体验问题 (ui-ux-pro-max)

#### ❌ 问题
- 加载状态跳动（Skeleton 突然出现/消失）
- 无流畅过渡动画
- 错误处理不友好
- 无离线提示

#### ✅ 优化方案
1. 使用 **Framer Motion** 添加过渡动画
2. 实现 **错误边界**和友好错误提示
3. 添加 **加载进度指示器**
4. 实现 **骨架屏渐进式显示**

---

### 5. React 最佳实践问题 (react-best-practices)

#### ❌ 问题
```tsx
// 1. useEffect 依赖问题
useEffect(() => {
  fetchUsers();
}, [page, keyword]);  // ❌ keyword 变化立即触发

// 2. 内联函数创建
{users.map((user) => (
  <Button onClick={() => handleEdit(user)}>  // ❌ 每次渲染创建新函数
))}

// 3. 未使用 React 19 新特性
const [data, setData] = useState(null);
useEffect(() => {
  fetch('/api/data').then(r => r.json()).then(setData);
}, []);
```

#### ✅ 优化方案
```tsx
// 1. 使用防抖 hook
const debouncedKeyword = useDebounce(keyword, 500);
useEffect(() => {
  fetchUsers();
}, [page, debouncedKeyword]);  // ✅ 防抖后的关键词

// 2. 使用 useCallback 缓存函数
const handleEdit = useCallback((user: User) => {
  setEditUser(user);
  setDialogOpen(true);
}, []);

// 3. 使用 React 19 的 use() hook
const data = use(fetchData());  // ✅ 简化异步数据获取
```

---

## 🚀 优化实施计划

### Phase 1: 数据层优化（高优先级）

#### 1.1 安装依赖
```bash
pnpm add @tanstack/react-query zustand
```

#### 1.2 创建 Query Client Provider
```tsx
// app/providers.tsx
"use client";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,  // 1分钟
      cacheTime: 5 * 60 * 1000,  // 5分钟
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

#### 1.3 创建 Zustand Store
```tsx
// lib/stores/user-store.ts
import { create } from 'zustand';

interface UserStore {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
}

export const useUserStore = create<UserStore>((set) => ({
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),
}));
```

#### 1.4 创建自定义 Hooks
```tsx
// hooks/use-users.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useUsers(page: number, keyword: string) {
  return useQuery({
    queryKey: ['users', page, keyword],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '10',
        ...(keyword && { keyword }),
      });
      const res = await fetch(`/api/users?${params}`);
      return res.json();
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('删除失败');
      return res.json();
    },
    onSuccess: () => {
      // 自动刷新用户列表
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useToggleUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: boolean }) => {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('操作失败');
      return res.json();
    },
    onMutate: async ({ userId, status }) => {
      // 乐观更新
      await queryClient.cancelQueries({ queryKey: ['users'] });
      const previousUsers = queryClient.getQueryData(['users']);

      queryClient.setQueryData(['users'], (old: any) => ({
        ...old,
        data: old.data.map((user: User) =>
          user.id === userId ? { ...user, status } : user
        ),
      }));

      return { previousUsers };
    },
    onError: (err, variables, context) => {
      // 回滚
      if (context?.previousUsers) {
        queryClient.setQueryData(['users'], context.previousUsers);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
```

---

### Phase 2: 组件层优化（中优先级）

#### 2.1 优化 Dashboard 页面
```tsx
// app/(dashboard)/dashboard/page.tsx
import { Suspense } from 'react';
import { DashboardStats } from '@/components/dashboard/stats';
import { QuickLinks } from '@/components/dashboard/quick-links';

async function fetchStats() {
  const res = await fetch('http://localhost:3000/api/stats', {
    cache: 'no-store',  // 或使用 revalidate
  });
  return res.json();
}

export default async function DashboardPage() {
  const stats = await fetchStats();

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-primary px-6 py-5 text-primary-foreground">
        <h1 className="text-xl font-bold">欢迎回来</h1>
        <p className="text-primary-foreground/65 text-sm mt-0.5">
          这里是 RBAC 权限管理系统控制台
        </p>
      </div>

      <Suspense fallback={<StatsLoading />}>
        <DashboardStats initialStats={stats.data} />
      </Suspense>

      <QuickLinks />
    </div>
  );
}
```

#### 2.2 优化 Users 页面
```tsx
// app/(dashboard)/users/page.tsx
"use client";

import { useState } from 'react';
import { useUsers, useDeleteUser, useToggleUserStatus } from '@/hooks/use-users';
import { useDebounce } from '@/hooks/use-debounce';
import { toast } from 'sonner';

export default function UsersPage() {
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const debouncedKeyword = useDebounce(keyword, 500);  // ✅ 防抖

  const { data, isLoading } = useUsers(page, debouncedKeyword);  // ✅ TanStack Query
  const deleteUser = useDeleteUser();
  const toggleStatus = useToggleUserStatus();

  const handleDelete = async (userId: string) => {
    try {
      await deleteUser.mutateAsync(userId);
      toast.success('用户已删除');
    } catch {
      toast.error('删除失败');
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      await toggleStatus.mutateAsync({
        userId: user.id,
        status: !user.status,
      });
      toast.success(`用户已${!user.status ? '启用' : '禁用'}`);
    } catch {
      toast.error('操作失败');
    }
  };

  // ... rest of component
}
```

#### 2.3 创建 useDebounce Hook
```tsx
// hooks/use-debounce.ts
import { useEffect, useState } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
```

---

### Phase 3: UI/UX 增强（低优先级）

#### 3.1 添加过渡动画
```bash
pnpm add framer-motion
```

```tsx
// components/users/user-row.tsx
"use client";

import { motion } from 'framer-motion';

export function UserRow({ user }: { user: User }) {
  return (
    <motion.tr
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.2 }}
    >
      {/* ... */}
    </motion.tr>
  );
}
```

#### 3.2 添加错误边界
```tsx
// components/error-boundary.tsx
"use client";

import { Component, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
          <AlertTriangle className="h-12 w-12 text-destructive" />
          <h2 className="text-xl font-bold">出错了</h2>
          <p className="text-muted-foreground text-sm">
            {this.state.error?.message || '发生未知错误'}
          </p>
          <Button onClick={() => this.setState({ hasError: false, error: null })}>
            重试
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

---

## 📈 预期收益

### 性能提升
- ⚡ **减少 60% 的 API 请求**（通过缓存）
- ⚡ **减少 40% 的初始加载时间**（Server Components）
- ⚡ **减少 80% 的搜索请求**（防抖）

### 用户体验
- ✨ **即时反馈**（乐观更新）
- ✨ **流畅动画**（Framer Motion）
- ✨ **更好的加载状态**（Suspense + Skeleton）

### 代码质量
- 📦 **更好的关注点分离**（Server/Client Components）
- 📦 **更少的样板代码**（TanStack Query）
- 📦 **更易维护**（自定义 Hooks）

---

## 🎯 实施优先级

1. **Phase 1** (1-2天) - 数据层优化 ⭐⭐⭐⭐⭐
   - 最大性能提升
   - 改善用户体验

2. **Phase 2** (2-3天) - 组件层优化 ⭐⭐⭐⭐
   - 提升代码质量
   - 减少重复代码

3. **Phase 3** (1天) - UI/UX 增强 ⭐⭐⭐
   - 锦上添花
   - 提升视觉体验

---

## 📝 技能应用总结

| 技能 | 应用场景 |
|------|----------|
| **react-performance** | TanStack Query缓存、防抖、乐观更新 |
| **react-expert** | 自定义Hooks、状态管理、组件分离 |
| **react-best-practices** | useCallback、useMemo、防抖模式 |
| **nextjs-expert** | Server Components、Suspense、数据获取 |
| **ui-ux-pro-max** | 动画、加载状态、错误处理 |
| **react** | React 19特性、现代化模式 |
