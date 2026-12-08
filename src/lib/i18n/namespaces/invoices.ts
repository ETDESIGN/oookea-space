import type { Locale } from "../config";

const en = {} as const;

type EnDict = Record<keyof typeof en, string>;

export const invoices: Record<Locale, EnDict> = {
  en,
  fr: en,
  "zh-CN": en,
  "zh-TW": en,
};
