"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Shield, Building, Activity, ArrowRight } from "lucide-react";
import Link from "next/link";

const statConfig = [
  {
    key: "users",
    title: "用户总数",
    icon: Users,
    iconBg: "bg-blue-50 dark:bg-blue-950/50",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  {
    key: "roles",
    title: "角色数量",
    icon: Shield,
    iconBg: "bg-emerald-50 dark:bg-emerald-950/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    key: "departments",
    title: "部门数量",
    icon: Building,
    iconBg: "bg-orange-50 dark:bg-orange-950/50",
    iconColor: "text-orange-600 dark:text-orange-400",
  },
  {
    key: "permissions",
    title: "权限数量",
    icon: Activity,
    iconBg: "bg-violet-50 dark:bg-violet-950/50",
    iconColor: "text-violet-600 dark:text-violet-400",
  },
] as const;

const quickLinks = [
  {
    title: "用户管理",
    description: "管理系统用户账号及状态",
    href: "/users",
    icon: Users,
    iconBg: "bg-blue-50 dark:bg-blue-950/50",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  {
    title: "角色管理",
    description: "配置角色与权限分配",
    href: "/roles",
    icon: Shield,
    iconBg: "bg-emerald-50 dark:bg-emerald-950/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "部门管理",
    description: "维护组织架构和部门",
    href: "/departments",
    icon: Building,
    iconBg: "bg-orange-50 dark:bg-orange-950/50",
    iconColor: "text-orange-600 dark:text-orange-400",
  },
  {
    title: "项目管理",
    description: "跟踪项目进度与成员",
    href: "/projects",
    icon: Activity,
    iconBg: "bg-violet-50 dark:bg-violet-950/50",
    iconColor: "text-violet-600 dark:text-violet-400",
  },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => {
        if (d.data) {
          setStats(d.data);
          setLoaded(true);
        }
      })
      .catch(() => {
        // 获取统计数据失败（可能未登录），heartbeat 会处理跳转
      });
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="rounded-xl bg-primary px-6 py-5 text-primary-foreground">
        <h1 className="text-xl font-bold">欢迎回来</h1>
        <p className="text-primary-foreground/65 text-sm mt-0.5">
          这里是 RBAC 权限管理系统控制台，您可以在此管理用户、角色和权限。
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statConfig.map((stat) => (
          <Card key={stat.key} className="shadow-xs">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <div className="text-3xl font-bold mt-1 tabular-nums">
                    {loaded ? (
                      stats[stat.key] ?? 0
                    ) : (
                      <Skeleton className="h-8 w-14 mt-1" />
                    )}
                  </div>
                </div>
                <div
                  className={`h-12 w-12 rounded-xl ${stat.iconBg} flex items-center justify-center flex-shrink-0`}
                >
                  <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick links */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          快速入口
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="shadow-xs hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`h-9 w-9 rounded-lg ${link.iconBg} flex items-center justify-center`}>
                      <link.icon className={`h-4 w-4 ${link.iconColor}`} />
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="font-medium text-sm">{link.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    {link.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
