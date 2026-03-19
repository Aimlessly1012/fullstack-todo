import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface User {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  status: boolean;
  departmentId: string | null;
  createdAt: string;
  department: { id: string; name: string } | null;
  userDepartmentRoles: {
    departmentId: string;
    departmentRole: {
      id: string;
      name: string;
      description: string;
      department: { id: string; name: string };
    };
  }[];
}

interface UsersResponse {
  data: User[];
  total: number;
}

/**
 * 获取用户列表（带缓存）
 *
 * ✅ 自动缓存数据，减少重复请求
 * ✅ 相同参数的请求会共享缓存
 * ✅ 数据在 1 分钟内保持新鲜
 */
export function useUsers(page: number, keyword: string) {
  return useQuery<UsersResponse>({
    queryKey: ['users', page, keyword],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '10',
        ...(keyword && { keyword }),
      });
      const res = await fetch(`/api/users?${params}`);
      if (!res.ok) throw new Error('获取用户列表失败');
      return res.json();
    },
  });
}

/**
 * 删除用户（带自动刷新）
 *
 * ✅ 删除成功后自动刷新用户列表
 * ✅ 处理加载和错误状态
 */
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('删除失败');
      return res.json();
    },
    onSuccess: () => {
      // 删除成功后，使所有用户列表缓存失效，触发重新获取
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

/**
 * 切换用户状态（带乐观更新）
 *
 * ✅ 立即更新 UI，无需等待服务器响应
 * ✅ 如果失败，自动回滚到之前的状态
 * ✅ 成功后重新验证数据确保一致性
 */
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
    // 乐观更新：在请求发送前立即更新 UI
    onMutate: async ({ userId, status }) => {
      // 取消所有进行中的查询，避免覆盖我们的乐观更新
      await queryClient.cancelQueries({ queryKey: ['users'] });

      // 保存当前数据快照，以便失败时回滚
      const previousData = queryClient.getQueriesData({ queryKey: ['users'] });

      // 乐观更新：立即修改缓存中的用户状态
      queryClient.setQueriesData({ queryKey: ['users'] }, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((user: User) =>
            user.id === userId ? { ...user, status } : user
          ),
        };
      });

      // 返回快照用于回滚
      return { previousData };
    },
    // 如果失败，回滚到之前的状态
    onError: (err, variables, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    // 无论成功还是失败，都重新验证数据
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
