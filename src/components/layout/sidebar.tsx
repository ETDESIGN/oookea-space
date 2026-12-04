"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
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
  Palette,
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
import { Badge } from "@/components/ui/badge";

const clientNavItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Deliverables", href: "/deliverables", icon: Package },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Case Studies", href: "/case-studies", icon: BookOpen },
  { label: "Brand Kit", href: "/brand-kit", icon: SwatchBook },
  { label: "Invoices", href: "/invoices", icon: FileText },
  { label: "File Vault", href: "/files", icon: FileIcon },
  { label: "Messages", href: "/messages", icon: MessageSquare },
  { label: "Modules", href: "/modules", icon: Blocks },
];

const adminNavItems = [
  { label: "Mission Control", href: "/admin/mission-control", icon: Gauge },
  { label: "Fleet", href: "/admin/mission-control/fleet", icon: LayoutGrid },
  { label: "Commitments", href: "/admin/mission-control/commitments", icon: ListChecks },
  { label: "Value Reports", href: "/admin/reports", icon: FileHeart },
  { label: "Incidents", href: "/admin/incidents", icon: Siren },
  { label: "Admin Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Analytics", href: "/admin/analytics", icon: TrendingUp },
  { label: "Clients", href: "/admin/clients", icon: Users },
  { label: "All Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "All Invoices", href: "/admin/invoices", icon: FileText },
  { label: "File Manager", href: "/admin/uploads", icon: HardDrive },
  { label: "Messages", href: "/admin/messages", icon: MessageSquare },
  { label: "Back to Portal", href: "/dashboard", icon: ArrowLeft },
];

const bottomItems = [
  { label: "Settings", href: "/settings", icon: Settings },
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
  const isAdmin = user?.role === "admin";

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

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
      <nav className="flex-1 space-y-1 px-3 py-4">
        {(isAdmin ? adminNavItems : clientNavItems).map((item) => {
          const isActive = pathname.startsWith(item.href);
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
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <Separator className="bg-[#1E293B]" />

      {/* Bottom nav */}
      <div className="space-y-1 px-3 py-4">
        {bottomItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-[#6366F1] text-white"
                  : "text-[#94A3B8] hover:bg-[#1E293B] hover:text-white"
              )}
            >
              <item.icon className="h-5 w-5 shrink-0 text-[#64748B] group-hover:text-white" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </div>

      {/* User section */}
      <div className="border-t border-[#1E293B] p-3">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarImage
              src={user?.avatar}
              alt={user?.name || "User"}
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
                  {user?.name || "User"}
                </p>
                <p className="truncate text-xs text-[#64748B]">
                  {user?.email || ""}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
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
