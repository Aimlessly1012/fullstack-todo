"use client";

import { usePathname } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";

const ROUTE_NAMES: Record<string, string> = {
  "/dashboard": "仪表盘",
  "/users": "用户管理",
  "/roles": "角色管理",
  "/departments": "部门管理",
  "/projects": "项目管理",
  "/permissions": "权限配置",
  "/profile": "个人中心",
};

export function DashboardHeader() {
  const pathname = usePathname();
  const pageName = ROUTE_NAMES[pathname];

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-1 h-4" />
      <nav className="flex items-center gap-1.5 text-sm">
        <span className="text-muted-foreground">权限管理系统</span>
        {pageName && (
          <>
            <span className="text-muted-foreground/40">/</span>
            <span className="font-medium text-foreground">{pageName}</span>
          </>
        )}
      </nav>
    </header>
  );
}
