import type { Locale } from "../config";

const en = {
  "emptyTitle": "No deliverables yet",
  "emptyBody": "Your deliverables will appear here when assigned.",
} as const;

type EnDict = Record<keyof typeof en, string>;

export const deliverables: Record<Locale, EnDict> = {
  en,

  fr: {
    "emptyTitle": "Aucun livrable pour le moment",
    "emptyBody": "Vos livrables apparaîtront ici dès qu'ils seront attribués.",
  },

  "zh-CN": {
    "emptyTitle": "暂无交付物",
    "emptyBody": "交付物一经分配就会显示在这里。",
  },

  "zh-TW": {
    "emptyTitle": "尚無交付項目",
    "emptyBody": "交付項目一經分配就會顯示在這裡。",
  },
};
