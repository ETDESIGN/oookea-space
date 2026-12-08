"use client";

import { use, useCallback, useState } from "react";
import { useQuery } from "convex/react";
import { pdf } from "@react-pdf/renderer";
import { api } from "../../../../convex/_generated/api";
import { InvoiceStatusBadge } from "@/components/invoices/status-badge";
import { InvoicePDFDocument } from "@/components/invoices/invoice-pdf";
import { InvoicePaymentPanel } from "@/components/invoices/payment-panel";
import { useT } from "@/lib/i18n";
import {
  CurrencySwitch,
  FxNote,
  convertAmount,
  useDisplayCurrency,
  type FxQuote,
} from "@/components/invoices/currency";
import {
  formatMoney,
  generateInvoicePdfQrSet,
  resolveSender,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Hash,
  Loader2,
  Lock,
  Mail,
  Printer,
} from "lucide-react";

function splitLine(description: string): { title: string; detail?: string } {
  const idx = description.search(/\s+[—·]\s+/);
  if (idx === -1) return { title: description };
  const sep = description.slice(idx, idx + 3);
  return {
    title: description.slice(0, idx).trim(),
    detail: description.slice(idx + sep.length).trim() || undefined,
  };
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
void formatDate;

export default function PublicInvoicePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { t, formatDate, locale } = useT();
  const [generatingPDF, setGeneratingPDF] = useState(false);

  const data = useQuery(api.invoices.getPublicInvoice, { shareToken: token });

  const invoice = data?.invoice ?? null;
  const client = data?.client ?? null;
  const paymentSettings = (data?.paymentSettings ?? null) as PaymentSettingsDoc | null;
  const fx = (data?.fx ?? null) as FxQuote;

  const fromCurrency = invoice?.currency ?? "USD";
  const [display, setDisplay] = useDisplayCurrency(fromCurrency);
  const converting = display !== fromCurrency;
  const fmt = (amount: number) => {
    if (!converting) return formatMoney(amount, fromCurrency);
    const conv = convertAmount(amount, fromCurrency, display, fx);
    return formatMoney(conv ?? amount, display);
  };

  const sender = resolveSender(paymentSettings);

  const handleDownloadPDF = useCallback(async () => {
    if (!invoice) return;
    setGeneratingPDF(true);
    try {
      const qrCodes = await generateInvoicePdfQrSet({
        settings: paymentSettings,
        invoiceNumber: invoice.number,
        invoiceCurrency: fromCurrency,
        invoiceTotal: invoice.total,
        fx,
      });
      const publicUrl = typeof window !== "undefined" ? window.location.href : undefined;
      const doc = (
        <InvoicePDFDocument
          invoiceNumber={invoice.number}
          issueDate={invoice.issueDate}
          dueDate={invoice.dueDate}
          status={invoice.status}
          locale={locale}
          clientName={client?.name || "Client"}
          clientEmail={client?.email}
          clientCompany={client?.company}
          clientContact={client?.contactName}
          clientAddress={client?.billingAddress}
          clientPhone={client?.phone}
          clientWebsite={client?.website}
          items={invoice.items}
          subtotal={invoice.subtotal}
          taxRate={invoice.taxRate}
          taxAmount={invoice.taxAmount}
          total={invoice.total}
          currency={fromCurrency}
          notes={invoice.notes}
          paymentSettings={paymentSettings}
          qrCodes={qrCodes}
          publicUrl={publicUrl}
        />
      );
      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${invoice.number}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
    } finally {
      setGeneratingPDF(false);
    }
  }, [invoice, client, paymentSettings, fromCurrency, fx]);

  if (data === undefined) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (data === null || !invoice) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
          <Lock className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-bold text-foreground">{t("pub.invoiceUnavailableTitle")}</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {t("pub.invoiceUnavailableBody")}
        </p>
        <a
          href="/login?next=/invoices"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
        >
          {t("pub.signInToSpace")}
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    );
  }

  const portalHref = `/invoices/${invoice._id}`;

  return (
    <div className="min-h-screen bg-background">
      {/* Top Branded Bar */}
      <header className="border-b border-border bg-[#0F172A] text-white print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
              O
            </div>
            <div>
              <p className="text-sm font-bold leading-none text-white">{sender.companyName}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{sender.companyTagline}</p>
            </div>
          </div>
          <a
            href={portalHref}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800"
          >
            <span>{t("pub.openMySpace")}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Action Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{t("pub.hostedInvoice")}</span>
            <span>&middot;</span>
            <span className="font-mono font-medium text-foreground">{invoice.number}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CurrencySwitch value={display} onChange={setDisplay} />
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              {t("pub.print")}
            </Button>
            <Button
              size="sm"
              className="gap-1.5 bg-primary text-white hover:bg-primary/90"
              onClick={handleDownloadPDF}
              disabled={generatingPDF}
            >
              {generatingPDF ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {generatingPDF ? t("pub.generating") : t("pub.downloadPdf")}
            </Button>
          </div>
        </div>

        {/* Paid Banner */}
        {invoice.status === "paid" && (
          <div className="flex items-center gap-3 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-foreground">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#22C55E]" />
            <span>
              <strong>{t("pub.paidBannerTitle")}</strong> {t("pub.paidBannerBody")}
            </span>
          </div>
        )}

        {/* Invoice Paper */}
        <Card className="overflow-hidden border-border shadow-sm">
          <CardContent className="p-0">
            <div className="p-6 sm:p-10">
              {/* Header */}
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white">
                    O
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">{sender.companyName}</h2>
                    <p className="text-xs font-medium text-muted-foreground">{sender.companyTagline}</p>
                    <div className="mt-1.5 space-y-0.5 text-sm text-muted-foreground">
                      <p>{sender.invoiceEmail}</p>
                      <p className="whitespace-pre-line">{sender.senderAddress}</p>
                      {sender.senderAddressCn && (
                        <p className="text-xs text-muted-foreground/80">{sender.senderAddressCn}</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <h1 className="text-2xl font-bold text-foreground">{t("pub.invoice")}</h1>
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center gap-2 text-sm sm:justify-end">
                      <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("pub.invoiceNumberLabel")}</span>
                      <span className="font-semibold text-foreground">{invoice.number}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm sm:justify-end">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("pub.issued")}</span>
                      <span className="font-medium text-foreground">{formatDate(invoice.issueDate)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm sm:justify-end">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{t("pub.due")}</span>
                      <span className="font-medium text-foreground">{formatDate(invoice.dueDate)}</span>
                    </div>
                    <div className="pt-1">
                      <InvoiceStatusBadge status={invoice.status} audience="client" />
                    </div>
                  </div>
                </div>
              </div>

              <Separator className="my-8 bg-border" />

              {/* Bill To */}
              <div className="rounded-lg border border-border bg-background">
                <p className="border-b border-border px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("pub.billTo")}
                </p>
                <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] sm:gap-8">
                  {(() => {
                    const company = client?.company || client?.name || "Client";
                    const rows = [
                      { label: t("shell.common.email"), value: client?.email },
                      { label: t("shell.common.phone"), value: client?.phone },
                      { label: t("pub.web"), value: client?.website },
                    ].filter((r) => Boolean(r.value));
                    return (
                      <>
                        <div className="flex items-start gap-3">
                          <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                          <div>
                            <p className="font-semibold text-foreground">{company}</p>
                            {client?.contactName && (
                              <p className="mt-0.5 text-sm text-muted-foreground">{client.contactName}</p>
                            )}
                            {client?.billingAddress && (
                              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                                {client.billingAddress}
                              </p>
                            )}
                          </div>
                        </div>
                        {rows.length > 0 && (
                          <div className="space-y-2 sm:border-l sm:border-border sm:pl-6">
                            {rows.map((row) => (
                              <div key={row.label} className="flex items-baseline gap-3">
                                <span className="w-11 shrink-0 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  {row.label}
                                </span>
                                <span className="break-words text-sm leading-snug text-foreground">
                                  {String(row.value).split(" · ").map((part, i) => (
                                    <span key={i} className="block">{part}</span>
                                  ))}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              <Separator className="my-8 bg-border" />

              {/* Line Items */}
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border bg-muted/60 hover:bg-muted/60">
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Description
                      </TableHead>
                      <TableHead className="w-20 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Qty
                      </TableHead>
                      <TableHead className="w-32 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Unit Price
                      </TableHead>
                      <TableHead className="w-32 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Total
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoice.items.map((item, idx) => {
                      const { title, detail } = splitLine(item.description);
                      return (
                        <TableRow key={idx} className="border-b border-border last:border-0">
                          <TableCell className="py-3.5">
                            <p className="font-medium text-foreground">{title}</p>
                            {detail && (
                              <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-center text-muted-foreground">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {fmt(item.unitPrice)}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-foreground">
                            {fmt(item.total)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Totals */}
              <div className="mt-6 flex justify-end">
                <div className="w-full max-w-xs space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{t("shell.common.subtotal")}</span>
                    <span className="font-medium text-foreground">{fmt(invoice.subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{t("pub.tax", { rate: invoice.taxRate })}</span>
                    <span className="font-medium text-foreground">{fmt(invoice.taxAmount)}</span>
                  </div>
                  <Separator className="bg-border" />
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-foreground">{t("pub.grandTotal")}</span>
                    <span className="text-xl font-bold text-primary">
                      {converting ? "≈ " : ""}
                      {fmt(invoice.total)}
                    </span>
                  </div>
                  <FxNote quote={fx} from={fromCurrency} to={display} />
                </div>
              </div>

              {/* Interactive Multi-Rail Payment Instructions */}
              {(invoice.status === "sent" || invoice.status === "overdue") && (
                <InvoicePaymentPanel
                  settings={paymentSettings}
                  invoiceNumber={invoice.number}
                  invoiceTotal={invoice.total}
                  invoiceCurrency={fromCurrency}
                  displayCurrency={display}
                  fx={fx}
                />
              )}

              {/* Notes */}
              {invoice.notes && (
                <>
                  <Separator className="my-8 bg-border" />
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("shell.common.notes")}
                    </p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {invoice.notes}
                    </p>
                  </div>
                </>
              )}

              {/* Footer */}
              <Separator className="my-8 bg-border" />
              <div className="text-center">
                <p className="text-sm text-muted-foreground">{t("pub.thankYou")}</p>
                <div className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="h-3 w-3" />
                  <span>{sender.invoiceEmail}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
