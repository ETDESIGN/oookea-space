"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { LayoutDashboard, FolderKanban, MessageSquare, FolderOpen, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT, type TKey } from "@/lib/i18n";

/**
 * MobileTabBar — bottom navigation for phones. Native-app feel,
 * pairs with the PWA. Hidden on md+ where the sidebar takes over.
 * Includes the live unread badge on Messages.
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useT();
  const sessionToken =
    typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
  const unread = useQuery(
    api.notifications.unreadCount,
    sessionToken ? { token: sessionToken } : "skip"
  );

  const tabs: { href: string; labelKey: TKey; icon: any; badge?: number }[] = [
    { href: "/dashboard", labelKey: "shell.tab.home", icon: LayoutDashboard },
    { href: "/projects", labelKey: "shell.tab.projects", icon: FolderKanban },
    { href: "/messages", labelKey: "shell.tab.messages", icon: MessageSquare, badge: unread ?? 0 },
    { href: "/files", labelKey: "shell.tab.vault", icon: FolderOpen },
    { href: "/settings", labelKey: "shell.tab.settings", icon: Settings },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="grid grid-cols-5">
        {tabs.map((tab) => {
          const active = pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="relative">
                <Icon className={cn("h-5 w-5", active && "drop-shadow-[0_0_6px_rgba(99,102,241,0.5)]")} />
                {(tab.badge ?? 0) > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#EF4444] px-0.5 text-[8px] font-bold text-white">
                    {(tab.badge ?? 0) > 9 ? "9+" : tab.badge}
                  </span>
                )}
              </span>
              {t(tab.labelKey)}
              {active && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
