"use client";

import { useState } from "react";
import { ProtectedRoute } from "@/lib/auth";
import { useAuth } from "@/lib/auth";
import { useT, type TKey } from "@/lib/i18n";
import { AppLayout } from "@/components/layout/app-layout";
import { InvoiceStatusBadge } from "@/components/invoices/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Eye, Download, FileText } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { CurrencySwitch, FxNote, convertAmount, useDisplayCurrency, useFxQuote } from "@/components/invoices/currency";

// Draft is an internal state — only admins get that filter.
const CLIENT_FILTERS: { labelKey: TKey; value: string }[] = [
  { labelKey: "shell.common.all", value: "all" },
  { labelKey: "invoices.awaitingPayment", value: "sent" },
  { labelKey: "shell.common.paid", value: "paid" },
  { labelKey: "shell.common.overdue", value: "overdue" },
];
const ADMIN_FILTERS: { labelKey: TKey; value: string }[] = [
  { labelKey: "shell.common.all", value: "all" },
  { labelKey: "shell.common.draft", value: "draft" },
  { labelKey: "shell.common.sent", value: "sent" },
  { labelKey: "shell.common.paid", value: "paid" },
  { labelKey: "shell.common.overdue", value: "overdue" },
];

function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export default function InvoicesPage() {
  const { user } = useAuth();
  const { t, formatDate } = useT();
  const isAdmin = user?.role === "admin";
  const statusFilters = isAdmin ? ADMIN_FILTERS : CLIENT_FILTERS;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const clientId = user?.role === "admin" ? undefined : (user?.id as Id<"users">);
  const invoices = useQuery(
    api.projects.listInvoices,
    clientId ? { token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""),  clientId } : (typeof window !== "undefined" ? { token: localStorage.getItem("oookea_session") || "" } : "skip")
  );

  const invoiceList = invoices ?? [];
  const fxToken = typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
  const fx = useFxQuote(fxToken);
  const [display, setDisplay] = useDisplayCurrency(invoiceList[0]?.currency ?? "CNY");

  const filtered = invoiceList.filter((inv) => {
    const matchesSearch =
      inv.number.toLowerCase().includes(search.toLowerCase()) ||
      (inv.currency ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || inv.status === filter;
    return matchesSearch && matchesFilter;
  });

  const statusCounts: Record<string, number> = {
    all: invoiceList.length,
    draft: invoiceList.filter((i) => i.status === "draft").length,
    sent: invoiceList.filter((i) => i.status === "sent").length,
    paid: invoiceList.filter((i) => i.status === "paid").length,
    overdue: invoiceList.filter((i) => i.status === "overdue").length,
  };

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">{t("invoices.title")}</h1>
              <p className="mt-1 text-muted-foreground">
                {t("invoices.subtitle")}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <CurrencySwitch value={display} onChange={setDisplay} />
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("invoices.searchPlaceholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 w-64 pl-9 border-border bg-card"
                />
              </div>
            </div>
          </div>

          <FxNote quote={fx} from={invoiceList[0]?.currency ?? "CNY"} to={display} />

          {/* Tabs */}
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList className="bg-muted">
              {statusFilters.map((s) => (
                <TabsTrigger
                  key={s.value}
                  value={s.value}
                  className="data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  {t(s.labelKey)}
                  <span className="ml-1.5 text-xs text-muted-foreground">
                    {statusCounts[s.value] ?? 0}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {/* Loading */}
          {invoices === undefined && (
            <div className="flex items-center justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
            </div>
          )}

          {/* Table */}
          {invoices !== undefined && filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-lg font-medium text-foreground">{t("invoices.emptyTitle")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("invoices.emptyBody")}
              </p>
            </div>
          ) : invoices !== undefined ? (
            <div className="rounded-xl border border-border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border hover:bg-transparent">
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("invoices.colInvoiceNumber")}
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("invoices.colIssueDate")}
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("shell.common.dueDate")}
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("shell.common.amount")}
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("shell.common.status")}
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-right">
                      {t("shell.common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((invoice) => (
                    <TableRow
                      key={invoice._id}
                      className="border-b border-border last:border-0 hover:bg-background"
                    >
                      <TableCell className="font-medium text-foreground">
                        {invoice.number}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(invoice.issueDate)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(invoice.dueDate)}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {(() => {
                          const from = invoice.currency ?? "USD";
                          const converted = convertAmount(invoice.total, from, display, fx);
                          if (converted === null || display === from) {
                            return formatCurrency(invoice.total, from);
                          }
                          return (
                            <>
                              <span>≈ {formatCurrency(converted, display)}</span>
                              <span className="block text-[11px] font-normal text-muted-foreground">
                                {formatCurrency(invoice.total, from)}
                              </span>
                            </>
                          );
                        })()}
                      </TableCell>
                      <TableCell>
                        <InvoiceStatusBadge status={invoice.status as "draft" | "sent" | "paid" | "overdue"} audience={isAdmin ? "admin" : "client"} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={`/invoices/${invoice._id}`}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-primary hover:text-primary hover:bg-primary/5 transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {t("shell.common.view")}
                          </a>
                          {invoice.pdfUrl && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted"
                              onClick={() => window.open(invoice.pdfUrl, "_blank")}
                            >
                              <Download className="h-3.5 w-3.5" />
                              PDF
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : null}
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}
