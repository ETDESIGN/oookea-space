import type { Locale } from "../config";

const en = {
  // Greeting (composed with the user's first name)
  "greetingMorning": "Good morning, {name} 👋",
  "greetingAfternoon": "Good afternoon, {name} 👋",
  "greetingEvening": "Good evening, {name} 👋",
  "subtitle": "Here's what's happening with your projects today.",
  // Stat cards
  "statActiveProjects": "Active Projects",
  "statPendingInvoices": "Pending Invoices",
  "statOutstanding": "{amount} outstanding",
  "statCompletedProjects": "Completed Projects",
  "vsLastMonth": "vs last month",
  // Action queue
  "actionQueueTitle": "Needs your attention",
  "actionQueueEmptyTitle": "You're all caught up",
  "actionQueueEmptyBody":
    "Nothing needs your decision right now — we'll ping you when it does.",
  // Activity feed
  "activityTitle": "Recent Activity",
  "activityEmpty": "No recent activity.",
  "timeAgoMinutes": "{n}m ago",
  "timeAgoHours": "{n}h ago",
  "timeAgoDays": "{n}d ago",
  // Quick actions
  "quickActionsTitle": "Quick Actions",
  "quickViewProjects": "View Projects",
  "quickViewInvoices": "View Invoices",
  "quickUploadFile": "Upload File",
  "quickSendMessage": "Send Message",
} as const;

type EnDict = Record<keyof typeof en, string>;

export const dashboard: Record<Locale, EnDict> = {
  en,

  fr: {
    "greetingMorning": "Bonjour, {name} 👋",
    "greetingAfternoon": "Bon après-midi, {name} 👋",
    "greetingEvening": "Bonsoir, {name} 👋",
    "subtitle": "Voici ce qui se passe sur vos projets aujourd'hui.",
    "statActiveProjects": "Projets actifs",
    "statPendingInvoices": "Factures en attente",
    "statOutstanding": "{amount} restant dû",
    "statCompletedProjects": "Projets terminés",
    "vsLastMonth": "vs le mois dernier",
    "actionQueueTitle": "Nécessite votre attention",
    "actionQueueEmptyTitle": "Vous êtes à jour",
    "actionQueueEmptyBody":
      "Rien n'attend votre décision pour le moment — nous vous préviendrons le cas échéant.",
    "activityTitle": "Activité récente",
    "activityEmpty": "Aucune activité récente.",
    "timeAgoMinutes": "il y a {n} min",
    "timeAgoHours": "il y a {n} h",
    "timeAgoDays": "il y a {n} j",
    "quickActionsTitle": "Actions rapides",
    "quickViewProjects": "Voir les projets",
    "quickViewInvoices": "Voir les factures",
    "quickUploadFile": "Téléverser un fichier",
    "quickSendMessage": "Envoyer un message",
  },

  "zh-CN": {
    "greetingMorning": "早上好，{name} 👋",
    "greetingAfternoon": "下午好，{name} 👋",
    "greetingEvening": "晚上好，{name} 👋",
    "subtitle": "以下是您今天的项目动态。",
    "statActiveProjects": "进行中的项目",
    "statPendingInvoices": "待处理发票",
    "statOutstanding": "{amount} 待支付",
    "statCompletedProjects": "已完成的项目",
    "vsLastMonth": "较上月",
    "actionQueueTitle": "需要您关注",
    "actionQueueEmptyTitle": "已全部处理完毕",
    "actionQueueEmptyBody": "目前没有需要您决定的事项——有需要时我们会通知您。",
    "activityTitle": "最近动态",
    "activityEmpty": "暂无最近动态。",
    "timeAgoMinutes": "{n} 分钟前",
    "timeAgoHours": "{n} 小时前",
    "timeAgoDays": "{n} 天前",
    "quickActionsTitle": "快捷操作",
    "quickViewProjects": "查看项目",
    "quickViewInvoices": "查看发票",
    "quickUploadFile": "上传文件",
    "quickSendMessage": "发送消息",
  },

  "zh-TW": {
    "greetingMorning": "早安，{name} 👋",
    "greetingAfternoon": "午安，{name} 👋",
    "greetingEvening": "晚安，{name} 👋",
    "subtitle": "以下是您今天的專案動態。",
    "statActiveProjects": "進行中的專案",
    "statPendingInvoices": "待處理發票",
    "statOutstanding": "{amount} 待付款",
    "statCompletedProjects": "已完成的專案",
    "vsLastMonth": "較上月",
    "actionQueueTitle": "需要您留意",
    "actionQueueEmptyTitle": "已全部處理完畢",
    "actionQueueEmptyBody": "目前沒有需要您決定的事項——有需要時我們會通知您。",
    "activityTitle": "最近動態",
    "activityEmpty": "尚無最近動態。",
    "timeAgoMinutes": "{n} 分鐘前",
    "timeAgoHours": "{n} 小時前",
    "timeAgoDays": "{n} 天前",
    "quickActionsTitle": "快速操作",
    "quickViewProjects": "查看專案",
    "quickViewInvoices": "查看發票",
    "quickUploadFile": "上傳檔案",
    "quickSendMessage": "傳送訊息",
  },
};
