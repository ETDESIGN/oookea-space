import { cn } from "@/lib/utils";
import { useT, type TKey } from "@/lib/i18n";
import type { InvoiceStatus } from "@/types";

type Audience = "client" | "admin";

/**
 * Internal states read `sent`; a client reads the same state as "Awaiting
 * payment". Keep admin wording business-internal, keep client wording plain.
 */
const config: Record<InvoiceStatus, { admin: TKey; client: TKey; className: string }> = {
  draft: {
    admin: "shell.common.draft",
    client: "shell.common.draft",
    className: "bg-[#94A3B8]/10 text-muted-foreground border-muted-foreground/20",
  },
  sent: {
    admin: "shell.common.sent",
    client: "invoices.awaitingPayment",
    className: "bg-[#F59E0B]/10 text-[#B45309] border-[#F59E0B]/30 dark:text-[#FBBF24]",
  },
  paid: {
    admin: "shell.common.paid",
    client: "shell.common.paid",
    className: "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/20",
  },
  overdue: {
    admin: "shell.common.overdue",
    client: "invoices.paymentOverdue",
    className: "bg-[#EF4444]/10 text-destructive border-[#EF4444]/20",
  },
  cancelled: {
    admin: "invoices.cancelled",
    client: "invoices.cancelled",
    className: "bg-[#64748B]/10 text-muted-foreground border-muted-foreground/20",
  },
};

export function InvoiceStatusBadge({
  status,
  audience = "client",
}: {
  status: InvoiceStatus;
  audience?: Audience;
}) {
  const { t } = useT();
  const c = config[status] ?? config.draft;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        c.className
      )}
    >
      {t(c[audience])}
    </span>
  );
}
