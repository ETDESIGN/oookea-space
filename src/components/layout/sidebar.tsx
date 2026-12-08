"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useT, type TKey } from "@/lib/i18n";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  LayoutDashboard,
  SwatchBook,
  BookOpen,
  TrendingUp,
  FolderKanban,
  FileText,
  FileIcon,
  MessageSquare,
  Blocks,
  Settings,
  ChevronLeft,
  LogOut,
  X,
  Users,
  HardDrive,
  ArrowLeft,
  Package,
  Gauge,
  LayoutGrid,
  ListChecks,
  FileHeart,
  Siren,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface NavItem {
  labelKey: TKey;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const clientNavItems: NavItem[] = [
  { labelKey: "shell.nav.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { labelKey: "shell.nav.deliverables", href: "/deliverables", icon: Package },
  { labelKey: "shell.nav.projects", href: "/projects", icon: FolderKanban },
  { labelKey: "shell.nav.caseStudies", href: "/case-studies", icon: BookOpen },
  { labelKey: "shell.nav.brandKit", href: "/brand-kit", icon: SwatchBook },
  { labelKey: "shell.nav.invoices", href: "/invoices", icon: FileText },
  { labelKey: "shell.nav.fileVault", href: "/files", icon: FileIcon },
  { labelKey: "shell.nav.messages", href: "/messages", icon: MessageSquare },
  { labelKey: "shell.nav.modules", href: "/modules", icon: Blocks },
];

const adminNavItems: NavItem[] = [
  { labelKey: "shell.nav.admin.missionControl", href: "/admin/mission-control", icon: Gauge },
  { labelKey: "shell.nav.admin.fleet", href: "/admin/mission-control/fleet", icon: LayoutGrid },
  { labelKey: "shell.nav.admin.commitments", href: "/admin/mission-control/commitments", icon: ListChecks },
  { labelKey: "shell.nav.admin.valueReports", href: "/admin/reports", icon: FileHeart },
  { labelKey: "shell.nav.admin.incidents", href: "/admin/incidents", icon: Siren },
  { labelKey: "shell.nav.admin.adminDashboard", href: "/admin", icon: LayoutDashboard },
  { labelKey: "shell.nav.admin.analytics", href: "/admin/analytics", icon: TrendingUp },
  { labelKey: "shell.nav.admin.clients", href: "/admin/clients", icon: Users },
  { labelKey: "shell.nav.admin.allProjects", href: "/admin/projects", icon: FolderKanban },
  { labelKey: "shell.nav.admin.allInvoices", href: "/admin/invoices", icon: FileText },
  { labelKey: "shell.nav.admin.fileManager", href: "/admin/uploads", icon: HardDrive },
  { labelKey: "shell.nav.admin.messages", href: "/admin/messages", icon: MessageSquare },
  { labelKey: "shell.nav.admin.backToPortal", href: "/dashboard", icon: ArrowLeft },
];

const bottomItems: NavItem[] = [
  { labelKey: "shell.nav.settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t } = useT();
  const isAdmin = user?.role === "admin";

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  const renderNavItems = (items: NavItem[], exact = false) =>
    items.map((item) => {
      const isActive = exact ? pathname === item.href : pathname.startsWith(item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onMobileClose}
          className={cn(
            "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
            isActive
              ? "bg-[#6366F1] text-white shadow-lg shadow-[#6366F1]/25"
              : "text-[#94A3B8] hover:bg-[#1E293B] hover:text-white"
          )}
        >
          <item.icon className={cn("h-5 w-5 shrink-0", isActive ? "text-white" : "text-[#64748B] group-hover:text-white")} />
          {!collapsed && <span>{t(item.labelKey)}</span>}
        </Link>
      );
    });

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F172A]">
      {/* Brand — co-branded lockup (client × OookeA) */}
      <div className="flex h-16 items-center justify-between px-4">
        <Link href={isAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-3">
          <SidebarBrand isAdmin={!!isAdmin} collapsed={collapsed} />
        </Link>
        {/* Mobile close */}
        <Button
          variant="ghost"
          size="icon"
          className="text-[#64748B] hover:text-white md:hidden"
          onClick={onMobileClose}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <Separator className="bg-[#1E293B]" />

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {renderNavItems(isAdmin ? adminNavItems : clientNavItems)}
      </nav>

      <Separator className="bg-[#1E293B]" />

      {/* Bottom nav */}
      <div className="space-y-1 px-3 py-4">
        {renderNavItems(bottomItems, true)}
      </div>

      {/* User section */}
      <div className="border-t border-[#1E293B] p-3">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarImage
              src={user?.avatar}
              alt={user?.name || t("shell.header.user")}
              className="object-cover"
            />
            <AvatarFallback className="bg-[#6366F1] text-xs font-bold text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="flex flex-1 items-center justify-between min-w-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {user?.name || t("shell.header.user")}
                </p>
                <p className="truncate text-xs text-[#64748B]">
                  {user?.email || ""}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("shell.header.signOut")}
                className="h-7 w-7 text-[#64748B] hover:text-white shrink-0"
                onClick={logout}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Collapse toggle (desktop only) */}
      <div className="hidden border-t border-[#1E293B] p-2 md:block">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-full text-[#64748B] hover:text-white"
          onClick={onToggle}
        >
          <ChevronLeft
            className={cn(
              "h-4 w-4 transition-transform",
              collapsed && "rotate-180"
            )}
          />
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden md:flex h-screen shrink-0 flex-col border-r border-[#1E293B] transition-all duration-300",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile sidebar (sheet overlay) */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={onMobileClose}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 md:hidden">
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}
