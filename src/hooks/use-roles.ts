import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface Permission {
  id: string;
  name: string;
  description: string;
  type: string;
  module: string;
  children?: Permission[];
}

interface DepartmentRole {
  id: string;
  name: string;
  description: string;
  departmentId: string;
  createdAt: string;
  _count: { userRoles: number };
  rolePermissions: {
    permission: { id: string; name: string; type: string; module: string };
  }[];
}

/**
 * 获取角色列表（带缓存）
 */
export function useRoles(departmentId: string | null) {
  return useQuery<DepartmentRole[]>({
    queryKey: ['roles', departmentId],
    queryFn: async () => {
      if (!departmentId) return [];
      const res = await fetch(`/api/departments/${departmentId}/roles`);
      if (!res.ok) throw new Error('获取角色列表失败');
      const data = await res.json();
      return data.data;
    },
    enabled: !!departmentId,  // 只在有部门ID时才查询
  });
}

/**
 * 获取权限列表（带缓存，展开树形结构）
 */
export function usePermissions() {
  return useQuery<Permission[]>({
    queryKey: ['permissions'],
    queryFn: async () => {
      const res = await fetch('/api/permissions');
      if (!res.ok) throw new Error('获取权限列表失败');
      const data = await res.json();

      // 展开树形结构为平铺列表
      function flatten(items: Permission[]): Permission[] {
        return items.flatMap((item) => [
          item,
          ...flatten(item.children || []),
        ]);
      }

      return flatten(data.data);
    },
  });
}

/**
 * 删除角色（带自动刷新）
 */
export function useDeleteRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ departmentId, roleId }: { departmentId: string; roleId: string }) => {
      const res = await fetch(`/api/departments/${departmentId}/roles/${roleId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '删除失败');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

/**
 * 创建或更新角色
 */
export function useSaveRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      departmentId,
      data,
    }: {
      id?: string;
      departmentId: string;
      data: {
        name: string;
        description: string;
        permissionIds: string[];
      };
    }) => {
      const url = id
        ? `/api/departments/${departmentId}/roles/${id}`
        : `/api/departments/${departmentId}/roles`;
      const method = id ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || (id ? '更新失败' : '创建失败'));
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}
