"use client";

import { use, useState, useCallback } from "react";
import { ProtectedRoute, useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { AppLayout } from "@/components/layout/app-layout";
import { InvoiceStatusBadge } from "@/components/invoices/status-badge";
import { InvoicePDFDocument } from "@/components/invoices/invoice-pdf";
import { InvoicePaymentPanel } from "@/components/invoices/payment-panel";
import { SendInvoiceDialog } from "@/components/invoices/send-invoice-dialog";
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
  ArrowLeft,
  Download,
  Printer,
  Mail,
  Building2,
  Calendar,
  Hash,
  Loader2,
  Link2,
  Check,
  Send,
} from "lucide-react";
import { pdf } from "@react-pdf/renderer";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import {
  CurrencySwitch,
  FxNote,
  convertAmount,
  useDisplayCurrency,
  useFxQuote,
} from "@/components/invoices/currency";
import {
  generateInvoicePdfQrSet,
  resolveSender,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";

/** "Back-end — contenu · DNS" → { title: "Back-end", detail: "contenu · DNS" } */
function splitLine(description: string): { title: string; detail?: string } {
  const idx = description.search(/\s+[—·]\s+/);
  if (idx === -1) return { title: description };
  const sep = description.slice(idx, idx + 3);
  return {
    title: description.slice(0, idx).trim(),
    detail: description.slice(idx + sep.length).trim() || undefined,
  };
}

function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = useAuth();
  const { t, formatDate, locale } = useT();
  const { id } = use(params);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);

  const sessionToken =
    typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";

  const invoice = useQuery(
    api.projects.getInvoice,
    id ? { token: sessionToken, id: id as Id<"invoices"> } : "skip"
  );

  const paySettings = useQuery(api.payment.getPaymentSettings, {}) as
    | PaymentSettingsDoc
    | null
    | undefined;
  const ensureShareToken = useMutation(api.invoices.ensureInvoiceShareToken);

  const fx = useFxQuote(sessionToken);
  const fromCurrency = (invoice as { currency?: string } | null | undefined)?.currency ?? "USD";
  const [display, setDisplay] = useDisplayCurrency(fromCurrency);
  const converting = display !== fromCurrency;
  const fmt = (amount: number) => {
    if (!converting) return formatCurrency(amount, fromCurrency);
    const conv = convertAmount(amount, fromCurrency, display, fx);
    return formatCurrency(conv ?? amount, display);
  };

  const client = useQuery(
    api.projects.getUserById,
    invoice ? { token: sessionToken, id: invoice.clientId } : "skip"
  );

  const sender = resolveSender(paySettings);
  const isAdmin = user?.role === "admin";

  const handleCopyPublicLink = useCallback(async () => {
    if (!invoice) return;
    try {
      const tokenStr =
        (invoice as any).shareToken ||
        (await ensureShareToken({ token: sessionToken, id: invoice._id }));
      const origin = typeof window !== "undefined" ? window.location.origin : "https://space.oookea.com";
      await navigator.clipboard.writeText(`${origin}/i/${tokenStr}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error("Failed to copy share link:", err);
    }
  }, [invoice, ensureShareToken, sessionToken]);

  const handleDownloadPDF = useCallback(async () => {
    if (!invoice) return;
    setGeneratingPDF(true);
    try {
      const qrCodes = await generateInvoicePdfQrSet({
        settings: paySettings,
        invoiceNumber: invoice.number,
        invoiceCurrency: fromCurrency,
        invoiceTotal: invoice.total,
        fx,
      });
      const shareTok = (invoice as any).shareToken as string | undefined;
      const origin = typeof window !== "undefined" ? window.location.origin : "https://space.oookea.com";
      const publicUrl = shareTok ? `${origin}/i/${shareTok}` : undefined;

      const doc = (
        <InvoicePDFDocument
          invoiceNumber={invoice.number}
          issueDate={invoice.issueDate}
          dueDate={invoice.dueDate}
          status={invoice.status}
          locale={locale}
          clientName={(client as any)?.name || user?.name || "Client"}
          clientEmail={(client as any)?.email || user?.email || ""}
          clientCompany={(client as any)?.company || user?.company}
          clientContact={(client as any)?.contactName}
          clientAddress={(client as any)?.billingAddress}
          clientPhone={(client as any)?.phone}
          clientWebsite={(client as any)?.website}
          items={invoice.items}
          subtotal={invoice.subtotal}
          taxRate={invoice.taxRate}
          taxAmount={invoice.taxAmount}
          total={invoice.total}
          currency={fromCurrency}
          notes={invoice.notes}
          paymentSettings={paySettings}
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
  }, [invoice, client, user, paySettings, fromCurrency, fx]);

  if (invoice === undefined) {
    return (
      <ProtectedRoute>
        <AppLayout>
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </AppLayout>
      </ProtectedRoute>
    );
  }

  if (invoice === null) {
    return (
      <ProtectedRoute>
        <AppLayout>
          <div className="flex flex-col items-center justify-center py-20">
            <p className="text-lg font-medium text-foreground">{t("invoices.notFoundTitle")}</p>
            <a href="/invoices" className="mt-2 text-sm text-primary hover:underline">
              {t("invoices.backToInvoices")}
            </a>
          </div>
        </AppLayout>
      </ProtectedRoute>
    );
  }

  const showPaymentPanel =
    invoice.status === "sent" ||
    invoice.status === "overdue" ||
    (isAdmin && invoice.status === "draft");

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="space-y-6">
          {/* Breadcrumb & Actions */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <div className="flex items-center gap-3">
              <a
                href={isAdmin ? "/admin/invoices" : "/invoices"}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("invoices.backToInvoices")}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <CurrencySwitch value={display} onChange={setDisplay} />
              {isAdmin && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                    onClick={handleCopyPublicLink}
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-4 w-4 text-[#22C55E]" />
                        {t("invoices.copiedLink")}
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4" />
                        {t("invoices.payLink")}
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 border-primary/40 text-primary hover:bg-primary/5"
                    onClick={() => setSendOpen(true)}
                  >
                    <Send className="h-4 w-4" />
                    {t("invoices.emailInvoice")}
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                {t("invoices.print")}
              </Button>
              <Button
                size="sm"
                className="gap-1.5 bg-primary hover:bg-primary/90 text-white"
                onClick={handleDownloadPDF}
                disabled={generatingPDF || !invoice}
              >
                {generatingPDF ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {generatingPDF ? t("invoices.generating") : t("invoices.downloadPdf")}
              </Button>
            </div>
          </div>

          {/* Invoice Paper */}
          <Card className="overflow-hidden border-border shadow-sm">
            <CardContent className="p-0">
              <div className="p-6 sm:p-10">
                {/* Header: Branding + Status */}
                <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-white font-bold text-lg">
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
                    <h1 className="text-2xl font-bold text-foreground">{t("invoices.invoiceTitle")}</h1>
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-2 text-sm sm:justify-end">
                        <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-muted-foreground">{t("invoices.invoiceLabel")}</span>
                        <span className="font-semibold text-foreground">{invoice.number}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm sm:justify-end">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-muted-foreground">{t("invoices.issuedLabel")}</span>
                        <span className="font-medium text-foreground">
                          {formatDate(invoice.issueDate, "long")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm sm:justify-end">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-muted-foreground">{t("invoices.dueLabel")}</span>
                        <span className="font-medium text-foreground">
                          {formatDate(invoice.dueDate, "long")}
                        </span>
                      </div>
                      <div className="pt-1">
                        <InvoiceStatusBadge status={invoice.status} audience={isAdmin ? "admin" : "client"} />
                      </div>
                    </div>
                  </div>
                </div>

                <Separator className="my-8 bg-border" />

                {/* Bill To */}
                <div className="rounded-lg bg-background border border-border">
                  <p className="border-b border-border px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("invoices.billTo")}
                  </p>
                  <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] sm:gap-8">
                    {(() => {
                      const c = client as {
                        company?: string; name?: string; email?: string; phone?: string;
                        contactName?: string; billingAddress?: string; taxId?: string; website?: string;
                      } | null | undefined;
                      const company = c?.company || user?.company || c?.name || user?.name || t("invoices.fallbackClientName");
                      const contact = c?.contactName;
                      const address = c?.billingAddress;
                      const email = c?.email || user?.email;
                      const phone = c?.phone;
                      const rows: { label: string; value?: string }[] = [
                        { label: t("shell.common.email"), value: email },
                        { label: t("shell.common.phone"), value: phone },
                        { label: t("invoices.webLabel"), value: c?.website },
                      ].filter((r) => Boolean(r.value));
                      return (
                        <>
                          <div className="flex items-start gap-3">
                            <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                            <div>
                              <p className="font-semibold text-foreground">{company}</p>
                              {contact && (
                                <p className="mt-0.5 text-sm text-muted-foreground">{contact}</p>
                              )}
                              {address && (
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                                  {address}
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
                          {t("shell.common.description")}
                        </TableHead>
                        <TableHead className="w-20 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {t("shell.common.quantity")}
                        </TableHead>
                        <TableHead className="w-32 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {t("shell.common.unitPrice")}
                        </TableHead>
                        <TableHead className="w-32 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {t("shell.common.total")}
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
                      <span className="font-medium text-foreground">
                        {fmt(invoice.subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{t("invoices.taxLabel", { rate: invoice.taxRate })}</span>
                      <span className="font-medium text-foreground">
                        {fmt(invoice.taxAmount)}
                      </span>
                    </div>
                    <Separator className="bg-border" />
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-foreground">{t("invoices.grandTotal")}</span>
                      <span className="text-xl font-bold text-primary">
                        {converting ? "≈ " : ""}
                        {fmt(invoice.total)}
                      </span>
                    </div>
                    <FxNote quote={fx} from={fromCurrency} to={display} />
                  </div>
                </div>

                {/* How to pay — interactive multi-rail payment panel */}
                {showPaymentPanel && (
                  <div>
                    {isAdmin && invoice.status === "draft" && (
                      <p className="mt-6 text-[11px] font-medium text-[#F59E0B] print:hidden">
                        {t("invoices.adminPreviewNote")}
                      </p>
                    )}
                    <InvoicePaymentPanel
                      settings={paySettings}
                      invoiceNumber={invoice.number}
                      invoiceTotal={invoice.total}
                      invoiceCurrency={fromCurrency}
                      displayCurrency={display}
                      fx={fx}
                    />
                  </div>
                )}

                {/* Notes */}
                {invoice.notes && (
                  <>
                    <Separator className="my-8 bg-border" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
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
                  <p className="text-sm text-muted-foreground">
                    {t("invoices.thankYou")}
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    <span>{sender.invoiceEmail}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {isAdmin && (
          <SendInvoiceDialog
            open={sendOpen}
            onOpenChange={setSendOpen}
            invoiceId={invoice._id}
            invoiceNumber={invoice.number}
            invoiceStatus={invoice.status}
            defaultEmail={(client as any)?.email || ""}
            defaultCc={sender.ccEmail}
          />
        )}
      </AppLayout>
    </ProtectedRoute>
  );
}
