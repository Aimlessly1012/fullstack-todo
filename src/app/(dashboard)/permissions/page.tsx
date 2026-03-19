"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDelete } from "@/components/confirm-delete";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  ChevronRight,
  LayoutDashboard,
  FileText,
  MousePointerClick,
  Server,
} from "lucide-react";

type PermType = "menu" | "page" | "button" | "api";

interface Permission {
  id: string;
  name: string;
  description: string | null;
  type: PermType;
  module: string;
  action: string;
  path: string | null;
  icon: string | null;
  sort: number;
  parentId: string | null;
  children?: Permission[];
  _count?: { rolePermissions: number };
}

function flattenTree(
  items: Permission[],
  depth = 0,
): (Permission & { depth: number })[] {
  return items.flatMap((item) => [
    { ...item, depth },
    ...flattenTree(item.children ?? [], depth + 1),
  ]);
}

function buildMenuTree(items: Permission[]): Permission[] {
  const map = new Map(items.map((i) => [i.id, { ...i, children: [] as Permission[] }]));
  const roots: Permission[] = [];
  map.forEach((item) => {
    if (item.parentId && map.has(item.parentId)) {
      map.get(item.parentId)!.children!.push(item);
    } else {
      roots.push(item);
    }
  });
  return roots;
}

const TABS: { key: PermType; label: string; icon: React.ElementType }[] = [
  { key: "menu", label: "菜单权限", icon: LayoutDashboard },
  { key: "page", label: "页面权限", icon: FileText },
  { key: "button", label: "按钮权限", icon: MousePointerClick },
  { key: "api", label: "API 权限", icon: Server },
];

const ACTION_OPTIONS = ["create", "read", "update", "delete", "manage", "export"];

const TYPE_BADGE: Record<PermType, string> = {
  menu: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300",
  page: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300",
  button: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300",
  api: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300",
};

const EMPTY_FORM = {
  name: "",
  description: "",
  module: "",
  action: "read",
  path: "",
  icon: "",
  sort: "0",
  parentId: "",
};

export default function PermissionsPage() {
  const [allPerms, setAllPerms] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PermType>("menu");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<PermType>("menu");
  const [editPerm, setEditPerm] = useState<Permission | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Permission | null>(null);

  async function fetchPerms() {
    setLoading(true);
    try {
      const res = await fetch("/api/permissions");
      const data = await res.json();
      function flatten(items: any[]): Permission[] {
        return items.flatMap((item: any) => [item, ...flatten(item.children ?? [])]);
      }
      setAllPerms(flatten(data.data));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPerms();
  }, []);

  useEffect(() => {
    if (editPerm) {
      setForm({
        name: editPerm.name,
        description: editPerm.description ?? "",
        module: editPerm.module,
        action: editPerm.action,
        path: editPerm.path ?? "",
        icon: editPerm.icon ?? "",
        sort: String(editPerm.sort),
        parentId: editPerm.parentId ?? "",
      });
    } else {
      setForm({ ...EMPTY_FORM });
    }
    setFormError("");
  }, [editPerm, dialogOpen]);

  function openCreate(type: PermType) {
    setEditPerm(null);
    setDialogType(type);
    setDialogOpen(true);
  }

  function openEdit(perm: Permission) {
    setEditPerm(perm);
    setDialogType(perm.type);
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const url = editPerm ? `/api/permissions/${editPerm.id}` : "/api/permissions";
      const method = editPerm ? "PATCH" : "POST";
      const body: Record<string, unknown> = {
        description: form.description || null,
        module: form.module,
        action: form.action,
        path: form.path || null,
        icon: form.icon || null,
        sort: Number(form.sort),
        parentId: form.parentId || null,
      };
      if (!editPerm) {
        body.name = form.name;
        body.type = dialogType;
      }
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error);
        return;
      }
      fetchPerms();
      setDialogOpen(false);
      toast.success(editPerm ? "权限已更新" : "权限创建成功");
    } catch {
      setFormError("网络错误");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/permissions/${deleteTarget.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "删除失败");
      setDeleteTarget(null);
      return;
    }
    toast.success(`权限「${deleteTarget.name}」已删除`);
    fetchPerms();
    setDeleteTarget(null);
  }

  const byType = (type: PermType) => allPerms.filter((p) => p.type === type);
  const menuFlat = flattenTree(buildMenuTree(byType("menu")));
  const menuParentOptions = byType("menu");

  // Skeleton rows
  const skeletonRows = Array.from({ length: 4 }).map((_, i) => (
    <TableRow key={i}>
      {Array.from({ length: 5 }).map((_, j) => (
        <TableCell key={j}>
          <Skeleton className="h-4 w-full" />
        </TableCell>
      ))}
    </TableRow>
  ));

  // Whether the form needs path / icon / sort / parentId (menu & page types)
  const isNavType = dialogType === "menu" || dialogType === "page";
  const isCodeType = dialogType === "button" || dialogType === "api";

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">权限配置</h1>
        <p className="text-muted-foreground text-sm mt-1">管理系统菜单、页面、按钮及 API 权限</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-0 border-b mb-6">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
                activeTab === tab.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30",
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                ({byType(tab.key).length})
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {TABS.map(
        (tab) =>
          activeTab === tab.key && (
            <Card key={tab.key}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    共 {byType(tab.key).length} 条记录
                  </span>
                  <Button size="sm" onClick={() => openCreate(tab.key)}>
                    <Plus className="mr-2 h-4 w-4" />
                    新增权限
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* MENU — tree table */}
                {tab.key === "menu" && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>名称</TableHead>
                        <TableHead>标识符</TableHead>
                        <TableHead>路径</TableHead>
                        <TableHead>图标</TableHead>
                        <TableHead>排序</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading
                        ? skeletonRows
                        : menuFlat.length === 0
                          ? (
                              <TableRow>
                                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                                  暂无数据
                                </TableCell>
                              </TableRow>
                            )
                          : menuFlat.map((perm) => (
                              <TableRow key={perm.id}>
                                <TableCell>
                                  <div
                                    className="flex items-center gap-1"
                                    style={{ paddingLeft: perm.depth * 20 }}
                                  >
                                    {perm.depth > 0 && (
                                      <ChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                    )}
                                    <span className="font-medium">
                                      {perm.description || perm.name}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                    {perm.name}
                                  </code>
                                </TableCell>
                                <TableCell className="text-muted-foreground text-sm">
                                  {perm.path ?? "—"}
                                </TableCell>
                                <TableCell className="text-muted-foreground text-sm">
                                  {perm.icon ?? "—"}
                                </TableCell>
                                <TableCell className="text-muted-foreground">{perm.sort}</TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => openEdit(perm)}>
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="text-destructive hover:text-destructive"
                                      onClick={() => setDeleteTarget(perm)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                    </TableBody>
                  </Table>
                )}

                {/* PAGE — flat table */}
                {tab.key === "page" && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>描述</TableHead>
                        <TableHead>标识符</TableHead>
                        <TableHead>路径</TableHead>
                        <TableHead>排序</TableHead>
                        <TableHead>已授角色</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading
                        ? skeletonRows
                        : byType("page").length === 0
                          ? (
                              <TableRow>
                                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                                  暂无数据
                                </TableCell>
                              </TableRow>
                            )
                          : byType("page").map((perm) => (
                              <TableRow key={perm.id}>
                                <TableCell className="font-medium">
                                  {perm.description || "—"}
                                </TableCell>
                                <TableCell>
                                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                    {perm.name}
                                  </code>
                                </TableCell>
                                <TableCell className="text-muted-foreground text-sm">
                                  {perm.path ?? "—"}
                                </TableCell>
                                <TableCell className="text-muted-foreground">{perm.sort}</TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className="text-xs">
                                    {perm._count?.rolePermissions ?? 0} 个角色
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => openEdit(perm)}>
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="text-destructive hover:text-destructive"
                                      onClick={() => setDeleteTarget(perm)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                    </TableBody>
                  </Table>
                )}

                {/* BUTTON — flat table */}
                {tab.key === "button" && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>描述</TableHead>
                        <TableHead>标识符</TableHead>
                        <TableHead>模块</TableHead>
                        <TableHead>操作类型</TableHead>
                        <TableHead>已授角色</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading
                        ? skeletonRows
                        : byType("button").length === 0
                          ? (
                              <TableRow>
                                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                                  暂无数据
                                </TableCell>
                              </TableRow>
                            )
                          : byType("button").map((perm) => (
                              <TableRow key={perm.id}>
                                <TableCell className="font-medium">
                                  {perm.description || "—"}
                                </TableCell>
                                <TableCell>
                                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                    {perm.name}
                                  </code>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">
                                    {perm.module}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <span
                                    className={cn(
                                      "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
                                      TYPE_BADGE.button,
                                    )}
                                  >
                                    {perm.action}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className="text-xs">
                                    {perm._count?.rolePermissions ?? 0} 个角色
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => openEdit(perm)}>
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="text-destructive hover:text-destructive"
                                      onClick={() => setDeleteTarget(perm)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                    </TableBody>
                  </Table>
                )}

                {/* API — flat table */}
                {tab.key === "api" && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>描述</TableHead>
                        <TableHead>标识符</TableHead>
                        <TableHead>模块</TableHead>
                        <TableHead>操作类型</TableHead>
                        <TableHead>API 路径</TableHead>
                        <TableHead>已授角色</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading
                        ? skeletonRows
                        : byType("api").length === 0
                          ? (
                              <TableRow>
                                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                                  暂无数据
                                </TableCell>
                              </TableRow>
                            )
                          : byType("api").map((perm) => (
                              <TableRow key={perm.id}>
                                <TableCell className="font-medium">
                                  {perm.description || "—"}
                                </TableCell>
                                <TableCell>
                                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                    {perm.name}
                                  </code>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">
                                    {perm.module}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <span
                                    className={cn(
                                      "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
                                      TYPE_BADGE.api,
                                    )}
                                  >
                                    {perm.action}
                                  </span>
                                </TableCell>
                                <TableCell className="text-muted-foreground text-sm font-mono">
                                  {perm.path ?? "—"}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className="text-xs">
                                    {perm._count?.rolePermissions ?? 0} 个角色
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => openEdit(perm)}>
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="text-destructive hover:text-destructive"
                                      onClick={() => setDeleteTarget(perm)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          ),
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editPerm ? "编辑权限" : `新增${TABS.find((t) => t.key === dialogType)?.label}`}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 标识符 */}
            <div className="space-y-2">
              <Label>
                权限标识 *
                <span className="ml-2 text-xs text-muted-foreground font-normal">
                  {dialogType === "menu" && "如：menu:user"}
                  {dialogType === "page" && "如：page:user-list"}
                  {dialogType === "button" && "如：user:create"}
                  {dialogType === "api" && "如：api:users:list"}
                </span>
              </Label>
              <Input
                placeholder="权限唯一标识"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                disabled={!!editPerm}
                required={!editPerm}
              />
            </div>

            {/* 描述 */}
            <div className="space-y-2">
              <Label>描述</Label>
              <Input
                placeholder="权限说明"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            {/* 模块 */}
            <div className="space-y-2">
              <Label>模块 *</Label>
              <Input
                placeholder="如：user, role, dept, project"
                value={form.module}
                onChange={(e) => setForm((f) => ({ ...f, module: e.target.value }))}
                required
              />
            </div>

            {/* 操作类型（button / api） */}
            {isCodeType && (
              <div className="space-y-2">
                <Label>操作类型 *</Label>
                <Select
                  value={form.action}
                  onValueChange={(v) => setForm((f) => ({ ...f, action: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_OPTIONS.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 路径（menu / page / api） */}
            {(isNavType || dialogType === "api") && (
              <div className="space-y-2">
                <Label>路径</Label>
                <Input
                  placeholder={dialogType === "api" ? "/api/users" : "/users"}
                  value={form.path}
                  onChange={(e) => setForm((f) => ({ ...f, path: e.target.value }))}
                />
              </div>
            )}

            {/* 图标（menu only） */}
            {dialogType === "menu" && (
              <div className="space-y-2">
                <Label>图标名称</Label>
                <Input
                  placeholder="如：Users, Shield, Building"
                  value={form.icon}
                  onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                />
              </div>
            )}

            {/* 排序（menu / page） */}
            {isNavType && (
              <div className="space-y-2">
                <Label>排序</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.sort}
                  onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))}
                />
              </div>
            )}

            {/* 父菜单（menu / page） */}
            {isNavType && (
              <div className="space-y-2">
                <Label>父菜单</Label>
                <Select
                  value={form.parentId || "none"}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, parentId: v === "none" ? "" : v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="无（顶级）" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">无（顶级）</SelectItem>
                    {menuParentOptions
                      .filter((p) => p.id !== editPerm?.id)
                      .map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.description || p.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {formError && <p className="text-sm text-destructive">{formError}</p>}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editPerm ? "保存" : "创建"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDelete
        open={!!deleteTarget}
        title="删除权限"
        description={`确定要删除权限「${deleteTarget?.name}」吗？关联的角色授权也将一并解除。`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
