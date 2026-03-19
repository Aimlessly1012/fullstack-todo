import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface Project {
  id: string;
  name: string;
  description: string | null;
  departmentId: string | null;
  status: string;
  createdAt: string;
  department: { id: string; name: string } | null;
  _count?: { members: number };
}

interface ProjectsResponse {
  data: Project[];
  total: number;
}

/**
 * 获取项目列表（带缓存和分页）
 */
export function useProjects(page: number, keyword: string) {
  return useQuery<ProjectsResponse>({
    queryKey: ['projects', page, keyword],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '10',
        ...(keyword && { keyword }),
      });
      const res = await fetch(`/api/projects?${params}`);
      if (!res.ok) throw new Error('获取项目列表失败');
      return res.json();
    },
  });
}

/**
 * 删除项目（带自动刷新）
 */
export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (projectId: string) => {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('删除失败');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/**
 * 更新项目状态（带乐观更新）
 */
export function useUpdateProjectStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      status,
    }: {
      projectId: string;
      status: string;
    }) => {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('操作失败');
      return res.json();
    },
    onMutate: async ({ projectId, status }) => {
      await queryClient.cancelQueries({ queryKey: ['projects'] });
      const previousData = queryClient.getQueriesData({ queryKey: ['projects'] });

      queryClient.setQueriesData({ queryKey: ['projects'] }, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((project: Project) =>
            project.id === projectId ? { ...project, status } : project
          ),
        };
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/**
 * 创建或更新项目
 */
export function useSaveProject() {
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
        departmentId?: string;
        status?: string;
      };
    }) => {
      const url = id ? `/api/projects/${id}` : '/api/projects';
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
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
