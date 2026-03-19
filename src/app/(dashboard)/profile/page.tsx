"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Loader2, UserCircle2, KeyRound, Shield, Building } from "lucide-react";

interface ProfileUser {
  id: string;
  name: string | null;
  email: string | null;
  avatar: string | null;
  status: boolean;
  createdAt: string;
  department: { id: string; name: string } | null;
  userRoles: { role: { id: string; name: string } }[];
}

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setUser(d.data);
        setName(d.data?.name ?? "");
        setLoading(false);
      });
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    const res = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    setSavingProfile(false);
    if (res.ok) {
      setUser((u) => (u ? { ...u, name: data.data.name } : u));
      toast.success("个人信息已更新");
    } else {
      toast.error(data.error ?? "更新失败");
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pwForm.next !== pwForm.confirm) {
      toast.error("两次密码不一致");
      return;
    }
    if (pwForm.next.length < 6) {
      toast.error("新密码至少 6 位");
      return;
    }
    setSavingPw(true);
    const res = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pwForm.current, password: pwForm.next }),
    });
    const data = await res.json();
    setSavingPw(false);
    if (res.ok) {
      setPwForm({ current: "", next: "", confirm: "" });
      toast.success("密码已修改");
    } else {
      toast.error(data.error ?? "密码修改失败");
    }
  }

  const initials =
    user?.name?.[0]?.toUpperCase() ?? user?.email?.[0]?.toUpperCase() ?? "?";

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">个人中心</h1>
        <p className="text-muted-foreground text-sm mt-1">管理您的个人信息和账号安全</p>
      </div>

      {/* 用户概览 */}
      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-5 w-40" />
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-2xl font-bold text-primary">{initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-lg">{user?.name || "未设置"}</p>
                  <Badge variant={user?.status ? "default" : "destructive"} className="text-xs">
                    {user?.status ? "正常" : "禁用"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">{user?.email}</p>
                <div className="flex gap-1.5 flex-wrap mt-2">
                  {user?.userRoles?.map((ur) => (
                    <Badge key={ur.role.id} variant="secondary" className="text-xs gap-1">
                      <Shield className="h-3 w-3" />
                      {ur.role.name}
                    </Badge>
                  ))}
                  {user?.department && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <Building className="h-3 w-3" />
                      {user.department.name}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  注册时间：{user?.createdAt ? new Date(user.createdAt).toLocaleDateString("zh-CN") : "—"}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 基本信息 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <UserCircle2 className="h-4 w-4 text-primary" />
            基本信息
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-6">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-email">邮箱</Label>
              <Input id="profile-email" value={user?.email ?? ""} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-name">姓名</Label>
              <Input
                id="profile-name"
                placeholder="请输入姓名"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={savingProfile || loading}>
                {savingProfile && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                保存信息
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 修改密码 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            修改密码
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-6">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pw-current">当前密码</Label>
              <Input
                id="pw-current"
                type="password"
                placeholder="输入当前密码"
                value={pwForm.current}
                onChange={(e) => setPwForm((f) => ({ ...f, current: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pw-new">新密码</Label>
              <Input
                id="pw-new"
                type="password"
                placeholder="至少 6 位"
                value={pwForm.next}
                onChange={(e) => setPwForm((f) => ({ ...f, next: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pw-confirm">确认新密码</Label>
              <Input
                id="pw-confirm"
                type="password"
                placeholder="再次输入新密码"
                value={pwForm.confirm}
                onChange={(e) => setPwForm((f) => ({ ...f, confirm: e.target.value }))}
                required
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={savingPw}>
                {savingPw && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                修改密码
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
