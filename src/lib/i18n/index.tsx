"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_META,
  LOCALE_STORAGE_KEY,
  detectLocale,
  isLocale,
  normalizeLocale,
  type Locale,
} from "./config";

// Namespace dictionaries — one file per feature area, each carrying all locales.
// `en` is the source of truth; TypeScript enforces key parity on fr / zh-CN / zh-TW.
import { shell } from "./namespaces/shell";
import { login } from "./namespaces/login";
import { dashboard } from "./namespaces/dashboard";
import { projects } from "./namespaces/projects";
import { deliverables } from "./namespaces/deliverables";
import { invoices } from "./namespaces/invoices";
import { files } from "./namespaces/files";
import { messages } from "./namespaces/messages";
import { modules } from "./namespaces/modules";
import { settings } from "./namespaces/settings";
import { brandkit } from "./namespaces/brandkit";
import { casestudies } from "./namespaces/casestudies";
import { pub } from "./namespaces/pub";

const table = {
  shell,
  login,
  dashboard,
  projects,
  deliverables,
  invoices,
  files,
  messages,
  modules,
  settings,
  brandkit,
  casestudies,
  pub,
} as const;

type Table = typeof table;

/** Every translation key as `namespace.key` — typed for autocomplete and build-time safety. */
export type TKey = {
  [NS in keyof Table & string]: `${NS}.${Extract<keyof Table[NS]["en"], string>}`;
}[keyof Table & string];

export type TVars = Record<string, string | number>;

/** Resolve a key against the active locale, falling back to English, then to the key itself. */
export function translate(key: TKey, locale: Locale, vars?: TVars): string {
  const dot = key.indexOf(".");
  const ns = dot === -1 ? key : key.slice(0, dot);
  const rest = dot === -1 ? "" : key.slice(dot + 1);
  const scope = (table as Record<string, Record<string, Record<string, string>>>)[ns];
  const raw = scope?.[locale]?.[rest] ?? scope?.en?.[rest];
  if (raw === undefined) return key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}

export interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: TKey, vars?: TVars) => string;
  formatDate: (
    value: Date | string | number,
    style?: "short" | "medium" | "long"
  ) => string;
  formatDateTime: (value: Date | string | number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  // Render with the default locale for SSR + first paint, then adopt the stored
  // (or browser-detected) locale after mount — same hydration-safe pattern as ThemeProvider.
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    setLocaleState(isLocale(stored) ? stored : detectLocale());
  }, []);

  useEffect(() => {
    document.documentElement.lang = LOCALE_META[locale].intl;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // storage unavailable (private mode) — keep the in-memory choice
    }
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const intl = LOCALE_META[locale].intl;
    const fmt = (v: Date | string | number, opts: Intl.DateTimeFormatOptions) => {
      const date = v instanceof Date ? v : new Date(v);
      if (Number.isNaN(date.getTime())) return "—";
      return new Intl.DateTimeFormat(intl, opts).format(date);
    };
    return {
      locale,
      setLocale,
      t: (key, vars) => translate(key, locale, vars),
      formatDate: (v, style = "medium") =>
        fmt(
          v,
          style === "short"
            ? { year: "numeric", month: "2-digit", day: "2-digit" }
            : style === "long"
              ? { year: "numeric", month: "long", day: "numeric", weekday: "long" }
              : { year: "numeric", month: "short", day: "numeric" }
        ),
      formatDateTime: (v) =>
        fmt(v, {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT must be used inside <LocaleProvider>");
  return ctx;
}

export { LOCALES, LOCALE_META, isLocale, normalizeLocale };
export type { Locale };
