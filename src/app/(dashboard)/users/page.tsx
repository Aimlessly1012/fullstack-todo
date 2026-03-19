"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { UserDialog } from "@/components/users/user-dialog";
import { ConfirmDelete } from "@/components/confirm-delete";
import { useDebounce } from "@/hooks/use-debounce";
import { useUsers, useDeleteUser, useToggleUserStatus } from "@/hooks/use-users";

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

export default function UsersPage() {
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  // ✅ 优化 1: 使用防抖，500ms 后才触发搜索
  const debouncedKeyword = useDebounce(keyword, 500);

  // ✅ 优化 2: 使用 TanStack Query 获取数据（带缓存）
  const { data, isLoading, refetch } = useUsers(page, debouncedKeyword);
  const deleteUser = useDeleteUser();
  const toggleStatus = useToggleUserStatus();

  const users = data?.data || [];
  const total = data?.total || 0;

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteUser.mutateAsync(deleteTarget.id);
      toast.success(`用户「${deleteTarget.name || deleteTarget.email}」已删除`);
    } catch {
      toast.error("删除失败，请重试");
    }
    setDeleteTarget(null);
  }

  async function handleToggleStatus(user: User) {
    try {
      // ✅ 优化 3: 乐观更新，立即响应无需等待
      await toggleStatus.mutateAsync({
        userId: user.id,
        status: !user.status,
      });
      toast.success(`用户已${!user.status ? "启用" : "禁用"}`);
    } catch {
      toast.error("操作失败");
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">用户管理</h1>
        <Button
          onClick={() => {
            setEditUser(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          新增用户
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索用户名/邮箱..."
                className="pl-9"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <span className="text-sm text-muted-foreground">共 {total} 条</span>
          </div>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>用户</TableHead>
                <TableHead>邮箱</TableHead>
                <TableHead>角色</TableHead>
                <TableHead>部门</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>创建时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-8 w-8 rounded-full" />
                          <Skeleton className="h-4 w-20" />
                        </div>
                      </TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-12 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                : users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={user.avatar ?? undefined} />
                            <AvatarFallback>
                              {user.name?.[0]?.toUpperCase() ?? "?"}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{user.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {user.email}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {user.userDepartmentRoles.length > 0 ? (
                            user.userDepartmentRoles.map((udr) => (
                              <Badge key={udr.departmentRole.id} variant="secondary">
                                {udr.departmentRole.name}
                                <span className="ml-1 text-xs opacity-60">
                                  ({udr.departmentRole.department.name})
                                </span>
                              </Badge>
                            ))
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{user.department?.name ?? "—"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={user.status ? "default" : "destructive"}
                          className="cursor-pointer select-none"
                          title={user.status ? "点击禁用" : "点击启用"}
                          onClick={() => handleToggleStatus(user)}
                        >
                          {user.status ? "正常" : "禁用"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(user.createdAt).toLocaleDateString("zh-CN")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditUser(user);
                              setDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(user)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>

          {/* 分页 */}
          {total > 10 && (
            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                上一页
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page * 10 >= total}
                onClick={() => setPage((p) => p + 1)}
              >
                下一页
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <UserDialog
        open={dialogOpen}
        user={editUser}
        onClose={() => setDialogOpen(false)}
        onSuccess={() => {
          refetch();  // ✅ 重新获取数据
          toast.success(editUser ? "用户信息已更新" : "用户创建成功");
        }}
      />

      <ConfirmDelete
        open={!!deleteTarget}
        title="删除用户"
        description={`确定要删除用户「${deleteTarget?.name || deleteTarget?.email}」吗？此操作不可撤销。`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
