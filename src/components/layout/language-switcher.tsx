"use client";

import { Globe } from "lucide-react";
import { useT, type Locale } from "@/lib/i18n";
import { LOCALES, LOCALE_META } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  /** Contrast variant for dark surfaces (login page) */
  onDark?: boolean;
}

/**
 * Language switcher — four explicit buttons (EN / FR / 简 / 繁).
 * Selection persists in localStorage (oookea_locale) and re-renders
 * the whole portal through the LocaleProvider.
 */
export function LanguageSwitcher({ onDark = false }: LanguageSwitcherProps) {
  const { locale, setLocale } = useT();

  return (
    <div className="flex items-center gap-1" role="group" aria-label="Language">
      {LOCALES.map((l: Locale) => {
        const active = l === locale;
        return (
          <button
            key={l}
            type="button"
            aria-label={LOCALE_META[l].label}
            aria-pressed={active}
            onClick={() => setLocale(l)}
            className={cn(
              "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              active
                ? onDark
                  ? "bg-white/15 text-white"
                  : "bg-primary/10 text-primary"
                : onDark
                  ? "text-zinc-400 hover:bg-white/10 hover:text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {LOCALE_META[l].short}
          </button>
        );
      })}
    </div>
  );
}

/** Header-sized trigger with the Globe icon + current short code; click cycles. */
export function LanguageSwitcherIcon({ onDark = false }: { onDark?: boolean }) {
  const { locale, setLocale } = useT();
  const nextLocale = LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length] as Locale;
  return (
    <button
      type="button"
      onClick={() => setLocale(nextLocale)}
      title={`${LOCALE_META[locale].label} → ${LOCALE_META[nextLocale].label}`}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors",
        onDark
          ? "text-zinc-400 hover:bg-white/10 hover:text-white"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <Globe className="h-4 w-4" />
      <span>{LOCALE_META[locale].short}</span>
    </button>
  );
}
