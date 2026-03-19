import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface Department {
  id: string;
  name: string;
  description: string | null;
  parentId: string | null;
  createdAt: string;
  _count?: { users: number; roles: number };
}

/**
 * 获取部门列表（带缓存）
 */
export function useDepartments() {
  return useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await fetch('/api/departments');
      if (!res.ok) throw new Error('获取部门列表失败');
      const data = await res.json();
      return data.data;
    },
  });
}

/**
 * 删除部门（带自动刷新）
 */
export function useDeleteDepartment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (departmentId: string) => {
      const res = await fetch(`/api/departments/${departmentId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('删除失败');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: ['roles'] });  // 部门删除后角色也需要刷新
    },
  });
}

/**
 * 创建或更新部门
 */
export function useSaveDepartment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id?: string;
      data: {
        name: string;
        description?: string;
        parentId?: string;
      };
    }) => {
      const url = id ? `/api/departments/${id}` : '/api/departments';
      const method = id ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error(id ? '更新失败' : '创建失败');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });
}
