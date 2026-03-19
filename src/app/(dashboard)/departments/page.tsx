"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Loader2, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDelete } from "@/components/confirm-delete";

interface Department {
  id: string;
  name: string;
  description: string | null;
  parentId: string | null;
  sort: number;
  createdAt: string;
  _count: { users: number };
  children?: Department[];
}

function flattenTree(items: Department[], depth = 0): (Department & { depth: number })[] {
  return items.flatMap((item) => [
    { ...item, depth },
    ...flattenTree(item.children ?? [], depth + 1),
  ]);
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [flatList, setFlatList] = useState<(Department & { depth: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDept, setEditDept] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    parentId: "",
    sort: "0",
  });

  async function fetchDepartments() {
    setLoading(true);
    try {
      const res = await fetch("/api/departments");
      const data = await res.json();
      setDepartments(data.data);
      setFlatList(flattenTree(data.data));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (editDept) {
      setForm({
        name: editDept.name,
        description: editDept.description ?? "",
        parentId: editDept.parentId ?? "",
        sort: String(editDept.sort),
      });
    } else {
      setForm({ name: "", description: "", parentId: "", sort: "0" });
    }
    setError("");
  }, [editDept, dialogOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const url = editDept ? `/api/departments/${editDept.id}` : "/api/departments";
      const method = editDept ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          description: form.description || null,
          parentId: form.parentId || null,
          sort: Number(form.sort),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      fetchDepartments();
      setDialogOpen(false);
      toast.success(editDept ? "部门已更新" : "部门创建成功");
    } catch {
      setError("网络错误");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/departments/${deleteTarget.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "删除失败，请重试");
      setDeleteTarget(null);
      return;
    }
    toast.success(`部门「${deleteTarget.name}」已删除`);
    fetchDepartments();
    setDeleteTarget(null);
  }

  // 编辑时排除自身及其子孙节点作为父部门选项
  function getParentOptions(excludeId?: string): (Department & { depth: number })[] {
    if (!excludeId) return flatList;
    // 收集要排除的 id（自身及所有子孙）
    function collectIds(depts: Department[], targetId: string): Set<string> {
      const ids = new Set<string>();
      function traverse(items: Department[]) {
        for (const item of items) {
          if (item.id === targetId || ids.has(item.id)) {
            ids.add(item.id);
            traverse(item.children ?? []);
          } else {
            traverse(item.children ?? []);
          }
        }
      }
      traverse(depts);
      return ids;
    }
    const excludeIds = collectIds(departments, excludeId);
    return flatList.filter((d) => !excludeIds.has(d.id));
  }

  const parentOptions = getParentOptions(editDept?.id);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">部门管理</h1>
        <Button
          onClick={() => {
            setEditDept(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          新增部门
        </Button>
      </div>

      <Card>
        <CardHeader />
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>部门名称</TableHead>
                <TableHead>描述</TableHead>
                <TableHead>人员数</TableHead>
                <TableHead>排序</TableHead>
                <TableHead>创建时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-12 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                : flatList.length === 0
                ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        暂无部门数据
                      </TableCell>
                    </TableRow>
                  )
                : flatList.map((dept) => (
                    <TableRow key={dept.id}>
                      <TableCell>
                        <div
                          className="flex items-center gap-1"
                          style={{ paddingLeft: dept.depth * 20 }}
                        >
                          {dept.depth > 0 && (
                            <ChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                          )}
                          <span className="font-medium">{dept.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {dept.description ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{dept._count.users} 人</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{dept.sort}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(dept.createdAt).toLocaleDateString("zh-CN")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditDept(dept);
                              setDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(dept)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ConfirmDelete
        open={!!deleteTarget}
        title="删除部门"
        description={`确定要删除部门「${deleteTarget?.name}」吗？此操作不可撤销。`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editDept ? "编辑部门" : "新增部门"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>部门名称 *</Label>
              <Input
                placeholder="如：技术部"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>描述</Label>
              <Input
                placeholder="部门描述"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>上级部门</Label>
              <Select
                value={form.parentId || "none"}
                onValueChange={(v) => setForm((f) => ({ ...f, parentId: v === "none" ? "" : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="无（顶级部门）" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">无（顶级部门）</SelectItem>
                  {parentOptions.map((d) => (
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
              <Label>排序</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.sort}
                onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editDept ? "保存" : "创建"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
