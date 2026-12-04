import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/types";

type Audience = "client" | "admin";

/**
 * Internal states read `sent`; a client reads the same state as "Awaiting
 * payment". Keep admin wording business-internal, keep client wording plain.
 */
const config: Record<InvoiceStatus, { admin: string; client: string; className: string }> = {
  draft: {
    admin: "Draft",
    client: "Draft",
    className: "bg-[#94A3B8]/10 text-muted-foreground border-muted-foreground/20",
  },
  sent: {
    admin: "Sent",
    client: "Awaiting payment",
    className: "bg-[#F59E0B]/10 text-[#B45309] border-[#F59E0B]/30 dark:text-[#FBBF24]",
  },
  paid: {
    admin: "Paid",
    client: "Paid",
    className: "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/20",
  },
  overdue: {
    admin: "Overdue",
    client: "Payment overdue",
    className: "bg-[#EF4444]/10 text-destructive border-[#EF4444]/20",
  },
  cancelled: {
    admin: "Cancelled",
    client: "Cancelled",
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
  const c = config[status] ?? config.draft;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        c.className
      )}
    >
      {c[audience]}
    </span>
  );
}
