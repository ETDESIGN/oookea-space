// i18n — supported locales, metadata and browser detection.
// v1 languages: English, French, Simplified Chinese, Traditional Chinese.

export const LOCALES = ["en", "fr", "zh-CN", "zh-TW"] as const;

export type Locale = (typeof LOCALES)[number];

export interface LocaleMeta {
  /** Native name, shown in the language switcher */
  label: string;
  /** English name, subtitle in the switcher dropdown */
  english: string;
  /** Short code for compact triggers (header button) */
  short: string;
  /** BCP-47 tag for Intl formatting and <html lang> */
  intl: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { label: "English", english: "English", short: "EN", intl: "en-US" },
  fr: { label: "Français", english: "French", short: "FR", intl: "fr-FR" },
  "zh-CN": { label: "简体中文", english: "Chinese (Simplified)", short: "简", intl: "zh-CN" },
  "zh-TW": { label: "繁體中文", english: "Chinese (Traditional)", short: "繁", intl: "zh-TW" },
};

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_STORAGE_KEY = "oookea_locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Map a browser language tag to a supported locale (null = no match). */
export function normalizeLocale(tag: string): Locale | null {
  const t = tag.toLowerCase();
  if (t.startsWith("fr")) return "fr";
  if (t.startsWith("zh")) {
    if (/(tw|hk|mo|hant)/.test(t)) return "zh-TW";
    return "zh-CN";
  }
  if (t.startsWith("en")) return "en";
  return null;
}

/** Best-effort locale from browser preferences (used when nothing is stored). */
export function detectLocale(): Locale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter((t): t is string => typeof t === "string" && t.length > 0);
  for (const tag of candidates) {
    const hit = normalizeLocale(tag);
    if (hit) return hit;
  }
  return DEFAULT_LOCALE;
}
