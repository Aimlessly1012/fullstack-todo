"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDelete } from "@/components/confirm-delete";
import { useDepartments } from "@/hooks/use-departments";
import { useRoles, usePermissions, useDeleteRole, useSaveRole } from "@/hooks/use-roles";

interface Permission {
  id: string;
  name: string;
  description: string;
  type: string;
  module: string;
}

interface Department {
  id: string;
  name: string;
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

export default function RolesPage() {
  const [selectedDeptId, setSelectedDeptId] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRole, setEditRole] = useState<DepartmentRole | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DepartmentRole | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    permissionIds: [] as string[],
  });

  // ✅ 使用 TanStack Query 获取数据（带缓存）
  const { data: departments, isLoading: loadingDepts } = useDepartments();
  const { data: roles, isLoading: loadingRoles } = useRoles(selectedDeptId);
  const { data: permissions } = usePermissions();
  const deleteRole = useDeleteRole();
  const saveRole = useSaveRole();

  // 设置默认选中第一个部门
  useEffect(() => {
    if (departments && departments.length > 0 && !selectedDeptId) {
      setSelectedDeptId(departments[0].id);
    }
  }, [departments, selectedDeptId]);

  const isLoading = loadingDepts || loadingRoles;

  useEffect(() => {
    if (editRole) {
      setForm({
        name: editRole.name,
        description: editRole.description ?? "",
        permissionIds: editRole.rolePermissions.map((rp) => rp.permission.id),
      });
    } else {
      setForm({ name: "", description: "", permissionIds: [] });
    }
    setError("");
  }, [editRole, dialogOpen]);

  function togglePermission(id: string) {
    setForm((f) => ({
      ...f,
      permissionIds: f.permissionIds.includes(id)
        ? f.permissionIds.filter((p) => p !== id)
        : [...f.permissionIds, id],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("角色名称不能为空");
      return;
    }
    if (!selectedDeptId) {
      setError("请先选择部门");
      return;
    }

    setError("");

    try {
      // ✅ 使用 TanStack Query mutation（自动刷新）
      await saveRole.mutateAsync({
        id: editRole?.id,
        departmentId: selectedDeptId,
        data: {
          name: form.name,
          description: form.description,
          permissionIds: form.permissionIds,
        },
      });

      toast.success(editRole ? "角色更新成功" : "角色创建成功");
      setDialogOpen(false);
      setEditRole(null);
    } catch (err: any) {
      setError(err.message || "操作失败");
    }
  }

  async function handleDelete() {
    if (!deleteTarget || !selectedDeptId) return;

    try {
      // ✅ 使用 TanStack Query mutation（自动刷新）
      await deleteRole.mutateAsync({
        departmentId: selectedDeptId,
        roleId: deleteTarget.id,
      });

      toast.success(`角色「${deleteTarget.name}」已删除`);
    } catch (err: any) {
      toast.error(err.message || "删除失败");
    } finally {
      setDeleteTarget(null);
    }
  }

  // 按模块分组权限
  const permissionsByModule = (permissions || []).reduce(
    (acc, p) => {
      if (!acc[p.module]) acc[p.module] = [];
      acc[p.module].push(p);
      return acc;
    },
    {} as Record<string, Permission[]>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">角色管理</h1>
          <p className="text-sm text-muted-foreground mt-1">
            管理部门角色和权限分配
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Select value={selectedDeptId} onValueChange={setSelectedDeptId}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="选择部门" />
            </SelectTrigger>
            <SelectContent>
              {(departments || []).map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={() => {
              setEditRole(null);
              setDialogOpen(true);
            }}
            disabled={!selectedDeptId}
          >
            <Plus className="h-4 w-4 mr-2" />
            新建角色
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (roles || []).length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {selectedDeptId
                ? "该部门暂无角色"
                : "请先选择部门"}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>角色名称</TableHead>
                  <TableHead>描述</TableHead>
                  <TableHead>权限数</TableHead>
                  <TableHead>用户数</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(roles || []).map((role) => (
                  <TableRow key={role.id}>
                    <TableCell className="font-medium">{role.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {role.description || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {role.rolePermissions.length} 个权限
                      </Badge>
                    </TableCell>
                    <TableCell>{role._count.userRoles} 人</TableCell>
                    <TableCell>
                      {new Date(role.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditRole(role);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(role)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 创建/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editRole ? "编辑角色" : "新建角色"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">角色名称 *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="例如：技术主管"
              />
            </div>

            <div>
              <Label htmlFor="description">描述</Label>
              <Input
                id="description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="角色描述"
              />
            </div>

            <div>
              <Label>权限分配</Label>
              <div className="mt-2 space-y-4 border rounded-lg p-4 max-h-96 overflow-y-auto">
                {Object.entries(permissionsByModule).map(
                  ([module, perms]) => (
                    <div key={module}>
                      <h4 className="font-medium mb-2">{module}</h4>
                      <div className="space-y-2 pl-4">
                        {perms.map((p) => (
                          <div key={p.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={p.id}
                              checked={form.permissionIds.includes(p.id)}
                              onCheckedChange={() => togglePermission(p.id)}
                            />
                            <Label htmlFor={p.id} className="flex-1 cursor-pointer">
                              <span className="font-medium">{p.description}</span>
                              <span className="text-xs text-muted-foreground ml-2">
                                ({p.name})
                              </span>
                            </Label>
                            <Badge variant="outline" className="text-xs">
                              {p.type}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                取消
              </Button>
              <Button type="submit" disabled={saveRole.isPending}>
                {saveRole.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editRole ? "保存" : "创建"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <ConfirmDelete
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="确认删除角色"
        description={
          deleteTarget
            ? `确定要删除角色 "${deleteTarget.name}" 吗？此操作无法撤销。`
            : ""
        }
      />
    </div>
  );
}
