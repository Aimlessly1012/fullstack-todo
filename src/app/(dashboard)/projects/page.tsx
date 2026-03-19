"use client";

import { useEffect, useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Search, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDelete } from "@/components/confirm-delete";

type ProjectStatus = "planning" | "active" | "completed" | "archived";

const STATUS_LABELS: Record<
  ProjectStatus,
  { label: string; variant: "default" | "secondary" | "outline" | "destructive" }
> = {
  planning: { label: "规划中", variant: "secondary" },
  active: { label: "进行中", variant: "default" },
  completed: { label: "已完成", variant: "outline" },
  archived: { label: "已归档", variant: "destructive" },
};

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  ownerDepartment: { id: string; name: string } | null;
  departments: { department: { id: string; name: string } }[];
  owner: { id: string; name: string; avatar: string | null };
  _count: { members: number; departments: number };
}

interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

interface Department {
  id: string;
  name: string;
  depth?: number;
}

function flattenDepts(
  items: any[],
  depth = 0
): (Department & { depth: number })[] {
  return items.flatMap((item: any) => [
    { id: item.id, name: item.name, depth },
    ...flattenDepts(item.children ?? [], depth + 1),
  ]);
}

const EMPTY_FORM = {
  name: "",
  description: "",
  status: "planning" as ProjectStatus,
  startDate: "",
  endDate: "",
  ownerDepartmentId: "",
  departmentIds: [] as string[],
  ownerId: "",
  memberIds: [] as string[],
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<
    (Department & { depth: number })[]
  >([]);

  async function fetchProjects() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "10",
        ...(keyword && { keyword }),
        ...(statusFilter && { status: statusFilter }),
      });
      const res = await fetch(`/api/projects?${params}`);
      const data = await res.json();
      setProjects(data.data);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProjects();
  }, [page, keyword, statusFilter]);

  useEffect(() => {
    fetch("/api/users?pageSize=200")
      .then((r) => r.json())
      .then((d) => setUsers(d.data ?? []));
    fetch("/api/departments")
      .then((r) => r.json())
      .then((d) => setDepartments(flattenDepts(d.data ?? [])));
  }, []);

  useEffect(() => {
    if (editProject) {
      setForm({
        name: editProject.name,
        description: editProject.description ?? "",
        status: editProject.status,
        startDate: editProject.startDate
          ? editProject.startDate.slice(0, 10)
          : "",
        endDate: editProject.endDate ? editProject.endDate.slice(0, 10) : "",
        ownerDepartmentId: editProject.ownerDepartment?.id ?? "",
        departmentIds: editProject.departments.map((d) => d.department.id),
        ownerId: editProject.owner.id,
        memberIds: [],
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError("");
  }, [editProject, dialogOpen]);

  function toggleDepartment(deptId: string) {
    setForm((f) => ({
      ...f,
      departmentIds: f.departmentIds.includes(deptId)
        ? f.departmentIds.filter((id) => id !== deptId)
        : [...f.departmentIds, deptId],
    }));
  }

  function toggleMember(userId: string) {
    setForm((f) => ({
      ...f,
      memberIds: f.memberIds.includes(userId)
        ? f.memberIds.filter((id) => id !== userId)
        : [...f.memberIds, userId],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("项目名称不能为空");
      return;
    }
    if (!form.ownerId) {
      setError("请选择项目负责人");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const url = editProject ? `/api/projects/${editProject.id}` : "/api/projects";
      const method = editProject ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          startDate: form.startDate || null,
          endDate: form.endDate || null,
          ownerDepartmentId: form.ownerDepartmentId || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "操作失败");
        setSaving(false);
        return;
      }

      toast.success(editProject ? "项目更新成功" : "项目创建成功");
      setDialogOpen(false);
      setEditProject(null);
      fetchProjects();
    } catch {
      setError("网络错误");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "删除失败");
        return;
      }

      toast.success("项目删除成功");
      fetchProjects();
      setDeleteTarget(null);
    } catch {
      toast.error("网络错误");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">项目管理</h1>
          <p className="text-sm text-muted-foreground mt-1">
            管理项目信息、成员和部门
          </p>
        </div>
        <Button
          onClick={() => {
            setEditProject(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" />
          新建项目
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索项目名称..."
                className="pl-9"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">全部状态</SelectItem>
                {Object.entries(STATUS_LABELS).map(([value, { label }]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground">共 {total} 条</span>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              暂无项目
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>项目名称</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>所属部门</TableHead>
                  <TableHead>使用部门</TableHead>
                  <TableHead>负责人</TableHead>
                  <TableHead>成员</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{project.name}</div>
                        {project.description && (
                          <div className="text-sm text-muted-foreground">
                            {project.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_LABELS[project.status].variant}>
                        {STATUS_LABELS[project.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {project.ownerDepartment ? (
                        <Badge variant="outline">
                          {project.ownerDepartment.name}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {project.departments.length > 0 ? (
                        <div className="flex gap-1 flex-wrap">
                          {project.departments.map((pd) => (
                            <Badge key={pd.department.id} variant="secondary">
                              {pd.department.name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={project.owner.avatar ?? undefined} />
                          <AvatarFallback>
                            {project.owner.name?.[0]?.toUpperCase() ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{project.owner.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {project._count.members} 人
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(project.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditProject(project);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(project)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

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

      {/* 创建/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editProject ? "编辑项目" : "新建项目"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">项目名称 *</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="项目名称"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">状态</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) =>
                    setForm({ ...form, status: v as ProjectStatus })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_LABELS).map(([value, { label }]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">项目描述</Label>
              <Input
                id="description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="项目描述"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">开始日期</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">结束日期</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={(e) =>
                    setForm({ ...form, endDate: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>所属部门</Label>
              <Select
                value={form.ownerDepartmentId || "none"}
                onValueChange={(v) =>
                  setForm({
                    ...form,
                    ownerDepartmentId: v === "none" ? "" : v,
                  })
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
              <Label>使用部门（可多选）</Label>
              <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                {departments.map((dept) => (
                  <div key={dept.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`dept-${dept.id}`}
                      checked={form.departmentIds.includes(dept.id)}
                      onCheckedChange={() => toggleDepartment(dept.id)}
                    />
                    <Label
                      htmlFor={`dept-${dept.id}`}
                      className="cursor-pointer"
                    >
                      {"　".repeat(dept.depth)}
                      {dept.depth > 0 ? "└ " : ""}
                      {dept.name}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>项目负责人 *</Label>
              <Select
                value={form.ownerId}
                onValueChange={(v) => setForm({ ...form, ownerId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择负责人" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>项目成员（可多选）</Label>
              <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`user-${user.id}`}
                      checked={form.memberIds.includes(user.id)}
                      onCheckedChange={() => toggleMember(user.id)}
                    />
                    <Label
                      htmlFor={`user-${user.id}`}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={user.avatar ?? undefined} />
                        <AvatarFallback>
                          {user.name?.[0]?.toUpperCase() ?? "?"}
                        </AvatarFallback>
                      </Avatar>
                      <span>{user.name || user.email}</span>
                    </Label>
                  </div>
                ))}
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
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editProject ? "保存" : "创建"}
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
        title="确认删除项目"
        description={
          deleteTarget
            ? `确定要删除项目 "${deleteTarget.name}" 吗？此操作无法撤销。`
            : ""
        }
      />
    </div>
  );
}
