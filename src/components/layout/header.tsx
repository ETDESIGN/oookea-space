"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useT, type TKey } from "@/lib/i18n";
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
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTheme } from "@/lib/theme";
import { LanguageSwitcherIcon } from "@/components/layout/language-switcher";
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

const searchPages: { labelKey: TKey; href: string }[] = [
  { labelKey: "shell.nav.dashboard", href: "/dashboard" },
  { labelKey: "shell.nav.deliverables", href: "/deliverables" },
  { labelKey: "shell.nav.projects", href: "/projects" },
  { labelKey: "shell.nav.invoices", href: "/invoices" },
  { labelKey: "shell.nav.fileVault", href: "/files" },
  { labelKey: "shell.nav.messages", href: "/messages" },
  { labelKey: "shell.nav.modules", href: "/modules" },
  { labelKey: "shell.nav.settings", href: "/settings" },
];

export function Header({ onMobileMenuToggle }: HeaderProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useT();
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
            <span>{t("shell.header.search")}</span>
            <kbd className="ml-4 hidden rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline">
              <span className="text-xs">⌘</span> K
            </kbd>
          </button>
        </div>

        {/* Right: Language + Dark mode + Notifications + Avatar */}
        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <LanguageSwitcherIcon />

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
              aria-label={t("shell.header.notifications")}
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
                <p className="text-sm font-semibold text-foreground">{t("shell.header.notifications")}</p>
                {notifCount > 0 && (
                  <button
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() => markAllRead({ token: sessionToken })}
                  >
                    {t("shell.header.markAllRead")}
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {(notifications ?? []).length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                    {t("shell.header.allCaughtUp")}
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
                  <AvatarImage src={user.avatar} alt={user.name || t("shell.header.profile")} className="object-cover" />
                )}
                <AvatarFallback className="bg-primary text-xs font-bold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium text-foreground md:block">
                {user?.name || t("shell.header.user")}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="flex items-center gap-2 px-2 py-1.5">
                <div className="flex flex-col">
                  <p className="text-sm font-medium">{user?.name || t("shell.header.user")}</p>
                  <p className="text-xs text-muted-foreground">
                    {user?.email || ""}
                  </p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <User className="mr-2 h-4 w-4" />
                {t("shell.header.profile")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <Settings className="mr-2 h-4 w-4" />
                {t("shell.header.settings")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                {t("shell.header.signOut")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Federated ⌘K */}
      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder={t("shell.header.searchPlaceholder")} />
        <CommandList>
          <CommandEmpty>{t("shell.header.noResults")}</CommandEmpty>
          <CommandGroup heading={t("shell.header.groupProjects")}>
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
          <CommandGroup heading={t("shell.header.groupInvoices")}>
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
          <CommandGroup heading={t("shell.header.groupPages")}>
            {searchPages.map((page) => (
              <CommandItem
                key={page.href}
                value={`page ${page.href}`}
                onSelect={() => {
                  router.push(page.href);
                  setSearchOpen(false);
                }}
              >
                <Command className="mr-2 h-4 w-4" />
                {t(page.labelKey)}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
