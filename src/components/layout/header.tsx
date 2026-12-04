"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  Bell,
  Search,
  Menu,
  LogOut,
  Settings,
  User,
  Command,
  Sun,
  Moon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/lib/theme";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

interface HeaderProps {
  onMobileMenuToggle: () => void;
}

const searchPages = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Deliverables", href: "/deliverables" },
  { label: "Projects", href: "/projects" },
  { label: "Invoices", href: "/invoices" },
  { label: "File Vault", href: "/files" },
  { label: "Messages", href: "/messages" },
  { label: "Modules", href: "/modules" },
  { label: "Settings", href: "/settings" },
];

export function Header({ onMobileMenuToggle }: HeaderProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const isAdmin = user?.role === "admin";
  const sessionToken = typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
  const threads = useQuery(api.projects.listThreads, { token: sessionToken });

  // Real-time notifications
  const notifications = useQuery(
    api.notifications.listNotifications,
    sessionToken ? { token: sessionToken, limit: 10 } : "skip"
  );
  const unread = useQuery(
    api.notifications.unreadCount,
    sessionToken ? { token: sessionToken } : "skip"
  );
  const markAllRead = useMutation(api.notifications.markAllRead);
  const notifCount = unread ?? 0;

  // Federated ⌘K data
  const searchProjects = useQuery(
    api.projects.listProjects,
    sessionToken ? { token: sessionToken } : "skip"
  ) as any[] | undefined;
  const searchInvoices = useQuery(
    api.projects.listInvoices,
    sessionToken ? { token: sessionToken } : "skip"
  ) as any[] | undefined;

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/80 px-4 backdrop-blur-md lg:px-6">
        {/* Left: Mobile menu + Search */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-muted-foreground"
            onClick={onMobileMenuToggle}
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Search trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="hidden sm:flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-card"
          >
            <Search className="h-4 w-4" />
            <span>Search…</span>
            <kbd className="ml-4 hidden rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline">
              <span className="text-xs">⌘</span> K
            </kbd>
          </button>
        </div>

        {/* Right: Notifications + Avatar */}
        <div className="flex items-center gap-2">
          {/* Dark mode toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
            onClick={toggleTheme}
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className="relative inline-flex shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {notifCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-0.5 text-[10px] font-bold text-white">
                  {notifCount > 9 ? "9+" : notifCount}
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                <p className="text-sm font-semibold text-foreground">Notifications</p>
                {notifCount > 0 && (
                  <button
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() => markAllRead({ token: sessionToken })}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {(notifications ?? []).length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                    You&apos;re all caught up 🎉
                  </p>
                ) : (
                  (notifications ?? []).map((n) => (
                    <button
                      key={(n as any)._id}
                      className={`flex w-full flex-col items-start gap-0.5 border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-muted ${
                        !(n as any).read ? "bg-primary/5" : ""
                      }`}
                      onClick={() => {
                        if ((n as any).link) router.push((n as any).link);
                      }}
                    >
                      <span className="flex w-full items-center gap-2">
                        {!(n as any).read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                        )}
                        <span className="flex-1 truncate text-sm font-medium text-foreground">
                          {(n as any).title}
                        </span>
                      </span>
                      {(n as any).body && (
                        <span className="line-clamp-2 pl-4 text-xs text-muted-foreground">
                          {(n as any).body}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted outline-none">
              <Avatar className="h-8 w-8">
                {user?.avatar && (
                  <AvatarImage src={user.avatar} alt={user.name || "Profile"} className="object-cover" />
                )}
                <AvatarFallback className="bg-primary text-xs font-bold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium text-foreground md:block">
                {user?.name || "User"}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="flex items-center gap-2 px-2 py-1.5">
                <div className="flex flex-col">
                  <p className="text-sm font-medium">{user?.name || "User"}</p>
                  <p className="text-xs text-muted-foreground">
                    {user?.email || "user@example.com"}
                  </p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <User className="mr-2 h-4 w-4" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Federated ⌘K */}
      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder="Search projects, invoices, pages…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Projects">
            {(searchProjects ?? []).slice(0, 6).map((proj: any) => (
              <CommandItem
                key={proj._id}
                value={`project ${proj.title} ${proj.category}`}
                onSelect={() => {
                  router.push(`/projects/${proj.slug}`);
                  setSearchOpen(false);
                }}
              >
                <span className="mr-2 text-xs">📁</span>
                <span className="flex-1 truncate">{proj.title}</span>
                <span className="text-[10px] text-muted-foreground">{proj.progress}%</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Invoices">
            {(searchInvoices ?? []).slice(0, 5).map((inv: any) => (
              <CommandItem
                key={inv._id}
                value={`invoice ${inv.number}`}
                onSelect={() => {
                  router.push(`/invoices/${inv._id}`);
                  setSearchOpen(false);
                }}
              >
                <span className="mr-2 text-xs">🧾</span>
                <span className="flex-1">{inv.number}</span>
                <span className="text-[10px] uppercase text-muted-foreground">{inv.status}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Pages">
            {searchPages.map((page) => (
              <CommandItem
                key={page.href}
                value={`page ${page.label}`}
                onSelect={() => {
                  router.push(page.href);
                  setSearchOpen(false);
                }}
              >
                <Command className="mr-2 h-4 w-4" />
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
