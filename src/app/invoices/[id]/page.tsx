"use client";

import { use, useState, useCallback } from "react";
import { ProtectedRoute } from "@/lib/auth";
import { useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/app-layout";
import { InvoiceStatusBadge } from "@/components/invoices/status-badge";
import { InvoicePDFDocument } from "@/components/invoices/invoice-pdf";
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
  Banknote,
} from "lucide-react";
import { pdf } from "@react-pdf/renderer";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { CurrencySwitch, FxNote, convertAmount, useDisplayCurrency, useFxQuote } from "@/components/invoices/currency";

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
import { Id } from "../../../../convex/_generated/dataModel";

function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

/** How-to-pay card — reads E's public payment settings. */
function PaymentInstructions() {
  const settings = useQuery(api.payment.getPaymentSettings, {});
  if (settings === undefined) return null;
  if (!settings) return null;
  const hasBank = settings.accountNumber || settings.bankName || settings.accountName;
  if (!hasBank && !(settings.methods && settings.methods.length) && !settings.instructions) {
    return null;
  }
  return (
    <>
      <Separator className="my-8 bg-border" />
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Banknote className="h-4 w-4 text-primary" />
          How to pay this invoice
        </p>
        <div className="mt-3 space-y-3 text-sm">
          {hasBank && (
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Bank transfer
              </p>
              {settings.accountName && (
                <p className="text-foreground">
                  <span className="text-muted-foreground">Account name: </span>
                  {settings.accountName}
                </p>
              )}
              {settings.bankName && (
                <p className="text-foreground">
                  <span className="text-muted-foreground">Bank: </span>
                  {settings.bankName}
                </p>
              )}
              {settings.accountNumber && (
                <p className="text-foreground font-mono">
                  <span className="font-sans text-muted-foreground">Account / IBAN: </span>
                  {settings.accountNumber}
                </p>
              )}
              {settings.swiftBic && (
                <p className="text-foreground font-mono">
                  <span className="font-sans text-muted-foreground">SWIFT/BIC: </span>
                  {settings.swiftBic}
                </p>
              )}
            </div>
          )}
          {settings.methods && settings.methods.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Other ways to pay
              </p>
              {settings.methods.map((m: { label: string; value: string; note?: string }) => (
                <p key={m.label} className="text-foreground">
                  <span className="text-muted-foreground">{m.label}: </span>
                  <span className="font-mono">{m.value}</span>
                  {m.note && <span className="block text-xs text-muted-foreground">{m.note}</span>}
                </p>
              ))}
            </div>
          )}
          {settings.instructions && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {settings.instructions}
            </p>
          )}
          {settings.contactEmail && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="h-3 w-3" />
              Paid already? Tell us at {settings.contactEmail} and we&apos;ll mark it paid the same day.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = useAuth();
  const { id } = use(params);
  const [generatingPDF, setGeneratingPDF] = useState(false);

  const invoice = useQuery(
    api.projects.getInvoice,
    id ? { token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""),  id: id as Id<"invoices"> } : "skip"
  );

  // Multi-currency display — the invoice keeps its own currency; this only
  // changes how the amounts are read (protected FX rate, see convex/fx.ts).
  const fxToken = typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
  const fx = useFxQuote(fxToken);
  const fromCurrency = (invoice as { currency?: string } | null | undefined)?.currency ?? "USD";
  const [display, setDisplay] = useDisplayCurrency(fromCurrency);
  const converting = display !== fromCurrency;
  const fmt = (amount: number) => {
    if (!converting) return formatCurrency(amount, fromCurrency);
    const conv = convertAmount(amount, fromCurrency, display, fx);
    return formatCurrency(conv ?? amount, display);
  };

  // Fetch client info for the invoice
  const client = useQuery(
    api.projects.getUserById,
    invoice ? { token: (typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : ""),  id: invoice.clientId } : "skip"
  );

  const handleDownloadPDF = useCallback(async () => {
    if (!invoice) return;
    setGeneratingPDF(true);
    try {
      const doc = (
        <InvoicePDFDocument
          invoiceNumber={invoice.number}
          issueDate={invoice.issueDate}
          dueDate={invoice.dueDate}
          status={invoice.status}
          clientName={(client as any)?.name || user?.name || "Client"}
          clientEmail={(client as any)?.email || user?.email || ""}
          clientCompany={(client as any)?.company || user?.company}
          clientContact={(client as any)?.contactName}
          clientAddress={(client as any)?.billingAddress}
          clientPhone={(client as any)?.phone}
          clientTaxId={(client as any)?.taxId}
          clientWebsite={(client as any)?.website}
          items={invoice.items}
          subtotal={invoice.subtotal}
          taxRate={invoice.taxRate}
          taxAmount={invoice.taxAmount}
          total={invoice.total}
          currency={fromCurrency}
          notes={invoice.notes}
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
  }, [invoice, client, user]);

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
            <p className="text-lg font-medium text-foreground">Invoice not found</p>
            <a href="/invoices" className="mt-2 text-sm text-primary hover:underline">
              Back to Invoices
            </a>
          </div>
        </AppLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="space-y-6">
          {/* Breadcrumb & Actions */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <a
                href="/invoices"
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Invoices
              </a>
            </div>
            <div className="flex items-center gap-2">
              <CurrencySwitch value={display} onChange={setDisplay} />
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Print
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
                {generatingPDF ? "Generating…" : "Download PDF"}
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
                      <h2 className="text-xl font-bold text-foreground">Oookea</h2>
                      <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                        <p>hello@oookea.com</p>
                        <p>123 Innovation Drive, Suite 400</p>
                        <p>San Francisco, CA 94107</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <h1 className="text-2xl font-bold text-foreground">Invoice</h1>
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-2 text-sm sm:justify-end">
                        <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-muted-foreground">Invoice:</span>
                        <span className="font-semibold text-foreground">{invoice.number}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm sm:justify-end">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-muted-foreground">Issued:</span>
                        <span className="font-medium text-foreground">
                          {formatDate(invoice.issueDate)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm sm:justify-end">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-muted-foreground">Due:</span>
                        <span className="font-medium text-foreground">
                          {formatDate(invoice.dueDate)}
                        </span>
                      </div>
                      <div className="pt-1">
                        <InvoiceStatusBadge status={invoice.status} audience={user?.role === "admin" ? "admin" : "client"} />
                      </div>
                    </div>
                  </div>
                </div>

                <Separator className="my-8 bg-border" />

                {/* Bill To */}
                <div className="rounded-lg bg-background border border-border">
                  <p className="border-b border-border px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Bill To
                  </p>
                  <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] sm:gap-8">
                    {(() => {
                      const c = client as {
                        company?: string; name?: string; email?: string; phone?: string;
                        contactName?: string; billingAddress?: string; taxId?: string; website?: string;
                      } | null | undefined;
                      const company = c?.company || user?.company || c?.name || user?.name || "Client";
                      const contact = c?.contactName;
                      const address = c?.billingAddress;
                      const email = c?.email || user?.email;
                      const phone = c?.phone;
                      const rows: { label: string; value?: string }[] = [
                        { label: "Email", value: email },
                        { label: "Phone", value: phone },
                        { label: "Reg.", value: c?.taxId },
                        { label: "Web", value: c?.website },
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
                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-background hover:bg-transparent">
                        <TableHead className="w-[52%] whitespace-normal text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Description
                        </TableHead>
                        <TableHead className="w-[8%] whitespace-nowrap text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Qty
                        </TableHead>
                        <TableHead className="w-[20%] whitespace-nowrap text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Unit Price
                        </TableHead>
                        <TableHead className="w-[20%] whitespace-nowrap text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Total
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoice.items.map((item, idx) => (
                        <TableRow
                          key={idx}
                          className="border-b border-border last:border-0 hover:bg-background"
                        >
                          <TableCell className="whitespace-normal break-words align-top py-3 font-medium leading-snug text-foreground">
                            {(() => {
                              const { title, detail } = splitLine(item.description);
                              return (
                                <>
                                  <span className="block">{title}</span>
                                  {detail && (
                                    <span className="mt-0.5 block text-xs font-normal leading-snug text-muted-foreground">
                                      {detail}
                                    </span>
                                  )}
                                </>
                              );
                            })()}
                          </TableCell>
                          <TableCell className="whitespace-nowrap align-top py-3 text-center text-muted-foreground">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="whitespace-nowrap align-top py-3 text-right text-muted-foreground">
                            {fmt(item.unitPrice)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap align-top py-3 text-right font-semibold text-foreground">
                            {fmt(item.total)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Totals */}
                <div className="mt-6 flex justify-end">
                  <div className="w-full max-w-xs space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium text-foreground">
                        {fmt(invoice.subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Tax ({invoice.taxRate}%)</span>
                      <span className="font-medium text-foreground">
                        {fmt(invoice.taxAmount)}
                      </span>
                    </div>
                    <Separator className="bg-border" />
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-foreground">Grand Total</span>
                      <span className="text-xl font-bold text-primary">
                        {converting ? "≈ " : ""}
                        {fmt(invoice.total)}
                      </span>
                    </div>
                    <FxNote quote={fx} from={fromCurrency} to={display} />
                  </div>
                </div>

                {/* How to pay — manual payment instructions (no processor) */}
                {(invoice.status === "sent" || invoice.status === "overdue") && (
                  <PaymentInstructions />
                )}

                {/* Notes */}
                {invoice.notes && (
                  <>
                    <Separator className="my-8 bg-border" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                        Notes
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
                    Thank you for your business!
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    <span>hello@oookea.com</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}
