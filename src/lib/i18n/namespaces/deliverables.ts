import type { Locale } from "../config";

const en = {} as const;

type EnDict = Record<keyof typeof en, string>;

export const deliverables: Record<Locale, EnDict> = {
  en,
  fr: en,
  "zh-CN": en,
  "zh-TW": en,
};
