"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Plus, X } from "lucide-react";

interface Department {
  id: string;
  name: string;
  parentId: string | null;
  depth?: number;
}

interface DepartmentRole {
  id: string;
  name: string;
  description: string;
}

interface User {
  id: string;
  email: string;
  name: string;
  status: boolean;
  departmentId: string | null;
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

interface UserDialogProps {
  open: boolean;
  user?: User | null;
  onClose: () => void;
  onSuccess: () => void;
}

function flattenDepts(
  items: any[],
  depth = 0
): (Department & { depth: number })[] {
  return items.flatMap((item: any) => [
    { ...item, depth },
    ...flattenDepts(item.children ?? [], depth + 1),
  ]);
}

export function UserDialog({ open, user, onClose, onSuccess }: UserDialogProps) {
  const isEdit = !!user;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [departments, setDepartments] = useState<
    (Department & { depth: number })[]
  >([]);
  const [departmentRoles, setDepartmentRoles] = useState<
    Record<string, DepartmentRole[]>
  >({});
  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    departmentId: "",
    departmentRoles: [] as { departmentId: string; roleId: string }[],
  });

  // 用于添加新的部门角色
  const [newDeptRole, setNewDeptRole] = useState({
    departmentId: "",
    roleId: "",
  });

  useEffect(() => {
    fetch("/api/departments")
      .then((r) => r.json())
      .then((d) => setDepartments(flattenDepts(d.data)));
  }, []);

  // 获取指定部门的角色
  async function fetchDepartmentRoles(deptId: string) {
    if (departmentRoles[deptId]) return; // 已缓存

    const res = await fetch(`/api/departments/${deptId}/roles`);
    const data = await res.json();
    setDepartmentRoles((prev) => ({ ...prev, [deptId]: data.data }));
  }

  useEffect(() => {
    if (user) {
      setForm({
        email: user.email,
        password: "",
        name: user.name,
        departmentId: user.departmentId ?? "",
        departmentRoles: user.userDepartmentRoles.map((udr) => ({
          departmentId: udr.departmentId,
          roleId: udr.departmentRole.id,
        })),
      });

      // 预加载用户已分配角色的部门
      user.userDepartmentRoles.forEach((udr) => {
        fetchDepartmentRoles(udr.departmentId);
      });
    } else {
      setForm({
        email: "",
        password: "",
        name: "",
        departmentId: "",
        departmentRoles: [],
      });
    }
    setError("");
    setNewDeptRole({ departmentId: "", roleId: "" });
  }, [user, open]);

  // 添加部门角色
  function addDepartmentRole() {
    if (!newDeptRole.departmentId || !newDeptRole.roleId) {
      setError("请选择部门和角色");
      return;
    }

    // 检查是否已添加相同的部门角色
    const exists = form.departmentRoles.some(
      (dr) =>
        dr.departmentId === newDeptRole.departmentId &&
        dr.roleId === newDeptRole.roleId
    );

    if (exists) {
      setError("该部门角色已添加");
      return;
    }

    setForm((f) => ({
      ...f,
      departmentRoles: [...f.departmentRoles, newDeptRole],
    }));
    setNewDeptRole({ departmentId: "", roleId: "" });
    setError("");
  }

  // 移除部门角色
  function removeDepartmentRole(index: number) {
    setForm((f) => ({
      ...f,
      departmentRoles: f.departmentRoles.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const url = isEdit ? `/api/users/${user.id}` : "/api/users";
      const method = isEdit ? "PATCH" : "POST";
      const body = isEdit
        ? {
            name: form.name,
            departmentId: form.departmentId || null,
            departmentRoles: form.departmentRoles,
          }
        : {
            email: form.email,
            password: form.password,
            name: form.name,
            departmentId: form.departmentId || null,
            departmentRoles: form.departmentRoles,
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }

      onSuccess();
      onClose();
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  }

  // 获取部门名称
  function getDeptName(deptId: string) {
    return departments.find((d) => d.id === deptId)?.name ?? deptId;
  }

  // 获取角色名称
  function getRoleName(deptId: string, roleId: string) {
    return departmentRoles[deptId]?.find((r) => r.id === roleId)?.name ?? roleId;
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "编辑用户" : "新增用户"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEdit && (
            <div className="space-y-2">
              <Label htmlFor="user-email">邮箱 *</Label>
              <Input
                id="user-email"
                type="email"
                placeholder="user@example.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="user-name">姓名</Label>
            <Input
              id="user-name"
              placeholder="用户姓名"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          {!isEdit && (
            <div className="space-y-2">
              <Label htmlFor="user-password">密码 *</Label>
              <Input
                id="user-password"
                type="password"
                placeholder="至少 6 位"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                required
                minLength={6}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>主要部门</Label>
            <Select
              value={form.departmentId || "none"}
              onValueChange={(v) =>
                setForm((f) => ({
                  ...f,
                  departmentId: v === "none" ? "" : v,
                }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="不指定" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">不指定</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {"　".repeat(d.depth)}
                    {d.depth > 0 ? "└ " : ""}
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>部门角色分配</Label>

            {/* 已分配的部门角色 */}
            {form.departmentRoles.length > 0 && (
              <div className="space-y-2 border rounded-lg p-3">
                {form.departmentRoles.map((dr, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-2 bg-muted/50 rounded px-3 py-2"
                  >
                    <div className="flex-1">
                      <Badge variant="secondary" className="mr-2">
                        {getDeptName(dr.departmentId)}
                      </Badge>
                      <span className="text-sm">{getRoleName(dr.departmentId, dr.roleId)}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeDepartmentRole(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* 添加新的部门角色 */}
            <div className="border rounded-lg p-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Select
                    value={newDeptRole.departmentId}
                    onValueChange={(v) => {
                      setNewDeptRole((n) => ({ ...n, departmentId: v, roleId: "" }));
                      fetchDepartmentRoles(v);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择部门" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {"　".repeat(d.depth)}
                          {d.depth > 0 ? "└ " : ""}
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Select
                    value={newDeptRole.roleId}
                    onValueChange={(v) =>
                      setNewDeptRole((n) => ({ ...n, roleId: v }))
                    }
                    disabled={!newDeptRole.departmentId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择角色" />
                    </SelectTrigger>
                    <SelectContent>
                      {(departmentRoles[newDeptRole.departmentId] ?? []).map(
                        (role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.name}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={addDepartmentRole}
              >
                <Plus className="h-4 w-4 mr-2" />
                添加部门角色
              </Button>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? "保存" : "创建"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
