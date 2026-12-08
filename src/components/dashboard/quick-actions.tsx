import Link from "next/link";
import { useT } from "@/lib/i18n";
import {
  FolderKanban,
  FileText,
  Upload,
  MessageSquare,
} from "lucide-react";

const actions = [
  {
    key: "viewProjects",
    href: "/projects",
    icon: FolderKanban,
    color: "bg-primary/10 text-primary hover:bg-primary/20",
  },
  {
    key: "viewInvoices",
    href: "/invoices",
    icon: FileText,
    color: "bg-[#22C55E]/10 text-[#22C55E] hover:bg-[#22C55E]/20",
  },
  {
    key: "uploadFile",
    href: "/files",
    icon: Upload,
    color: "bg-[#8B5CF6]/10 text-[#8B5CF6] hover:bg-[#8B5CF6]/20",
  },
  {
    key: "sendMessage",
    href: "/messages",
    icon: MessageSquare,
    color: "bg-[#F59E0B]/10 text-[#F59E0B] hover:bg-[#F59E0B]/20",
  },
] as const;

type ActionKey = (typeof actions)[number]["key"];

export function QuickActions() {
  const { t } = useT();

  const labels: Record<ActionKey, string> = {
    viewProjects: t("dashboard.quickViewProjects"),
    viewInvoices: t("dashboard.quickViewInvoices"),
    uploadFile: t("dashboard.quickUploadFile"),
    sendMessage: t("dashboard.quickSendMessage"),
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h3 className="mb-4 text-base font-semibold text-foreground">
        {t("dashboard.quickActionsTitle")}
      </h3>
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className={`flex items-center gap-3 rounded-lg p-3 transition-colors ${action.color}`}
          >
            <action.icon className="h-5 w-5 shrink-0" />
            <span className="text-sm font-medium">{labels[action.key]}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
