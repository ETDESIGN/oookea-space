"use client";

import { Globe, ChevronDown, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n";
import { LOCALES, LOCALE_META } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  /** Contrast variant for dark surfaces (login page) */
  onDark?: boolean;
}

/**
 * Language switcher — globe trigger opening a designed dropdown list:
 * script badge, native name, English subtitle, checkmark on the active
 * locale. Selection persists (oookea_locale) and re-renders the portal.
 */
export function LanguageSwitcher({ onDark = false }: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useT();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Language"
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none",
          onDark
            ? "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white"
            : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:bg-card hover:text-foreground"
        )}
      >
        <Globe className="h-4 w-4" />
        <span className="min-w-[1.25rem] text-center">{LOCALE_META[locale].short}</span>
        <ChevronDown className="h-3 w-3 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-1">
        <div className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {t("shell.header.language")}
        </div>
        {LOCALES.map((l) => {
          const active = l === locale;
          return (
            <DropdownMenuItem
              key={l}
              onClick={() => setLocale(l)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2",
                active && "bg-primary/10"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-9 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tracking-wide",
                  active
                    ? "bg-primary text-white shadow-sm shadow-primary/30"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {LOCALE_META[l].short}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium leading-tight text-foreground">
                  {LOCALE_META[l].label}
                </span>
                {LOCALE_META[l].english !== LOCALE_META[l].label && (
                  <span className="truncate text-[10px] leading-tight text-muted-foreground">
                    {LOCALE_META[l].english}
                  </span>
                )}
              </span>
              {active && <Check className="ml-auto h-4 w-4 shrink-0 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
