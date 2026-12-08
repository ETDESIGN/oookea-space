import type { Locale } from "../config";

const en = {
  // List page
  "title": "Case Studies",
  "subtitle": "Completed work, documented — the brief, the decisions, and what shipped.",
  "emptyTitle": "No case studies yet",
  "emptyBody":
    "When a project is completed, the studio can publish it here — a documented story of the work.",
  // Detail page — navigation
  "backLink": "Case studies",
  "backToAll": "All case studies",
  "notFoundTitle": "This case study is not available",
  "notFoundBody": "It may have been unpublished, or it belongs to another client.",
  // Detail page — hero & meta
  "kicker": "Case study · {year}",
  "metaClient": "Client",
  "metaScope": "Scope",
  "metaStack": "Stack",
  "metaYear": "Year",
  // Detail page — sections
  "shipped": "Shipped",
  "deliverableCount": "{count} deliverables",
  "outcomeTitle": "Where it stands",
  "visitSite": "Visit the live site",
  "footer": "Delivered by Oookea — Digital Atelier · {year}",
  "altHomepage": "{name} — homepage",
} as const;

type EnDict = Record<keyof typeof en, string>;

export const casestudies: Record<Locale, EnDict> = {
  en,

  fr: {
    "title": "Études de cas",
    "subtitle": "Le travail livré, documenté — le brief, les décisions et ce qui a été mis en ligne.",
    "emptyTitle": "Pas encore d'étude de cas",
    "emptyBody":
      "Lorsqu'un projet est terminé, l'atelier peut le publier ici — l'histoire documentée du travail.",
    "backLink": "Études de cas",
    "backToAll": "Toutes les études de cas",
    "notFoundTitle": "Cette étude de cas n'est pas disponible",
    "notFoundBody": "Elle a peut-être été dépubliée, ou elle appartient à un autre client.",
    "kicker": "Étude de cas · {year}",
    "metaClient": "Client",
    "metaScope": "Périmètre",
    "metaStack": "Stack",
    "metaYear": "Année",
    "shipped": "Livré",
    "deliverableCount": "{count} livrables",
    "outcomeTitle": "Bilan",
    "visitSite": "Voir le site en ligne",
    "footer": "Livré par Oookea — Digital Atelier · {year}",
    "altHomepage": "{name} — page d'accueil",
  },

  "zh-CN": {
    "title": "客户案例",
    "subtitle": "已完成的工作，附有完整记录——需求、决策与最终交付。",
    "emptyTitle": "还没有客户案例",
    "emptyBody": "项目完成后，工作室可将其发布在此——一份记录完整的工作故事。",
    "backLink": "客户案例",
    "backToAll": "全部客户案例",
    "notFoundTitle": "该客户案例不可用",
    "notFoundBody": "它可能已下架，或属于其他客户。",
    "kicker": "客户案例 · {year}",
    "metaClient": "客户",
    "metaScope": "范围",
    "metaStack": "技术栈",
    "metaYear": "年份",
    "shipped": "交付内容",
    "deliverableCount": "{count} 个交付项目",
    "outcomeTitle": "项目现状",
    "visitSite": "访问上线网站",
    "footer": "由 Oookea — Digital Atelier 交付 · {year}",
    "altHomepage": "{name} — 首页",
  },

  "zh-TW": {
    "title": "客戶案例",
    "subtitle": "已完成的工作，附有完整紀錄——需求、決策與最終交付。",
    "emptyTitle": "還沒有客戶案例",
    "emptyBody": "專案完成後，工作室可將其發布在此——一份紀錄完整的工作故事。",
    "backLink": "客戶案例",
    "backToAll": "全部客戶案例",
    "notFoundTitle": "此客戶案例不可用",
    "notFoundBody": "它可能已下架，或屬於其他客戶。",
    "kicker": "客戶案例 · {year}",
    "metaClient": "客戶",
    "metaScope": "範圍",
    "metaStack": "技術堆疊",
    "metaYear": "年份",
    "shipped": "交付項目",
    "deliverableCount": "{count} 個交付項目",
    "outcomeTitle": "專案現況",
    "visitSite": "造訪上線網站",
    "footer": "由 Oookea — Digital Atelier 交付 · {year}",
    "altHomepage": "{name} — 首頁",
  },
};
