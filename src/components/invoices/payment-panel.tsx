"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Banknote,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Landmark,
  Mail,
  QrCode,
  Smartphone,
} from "lucide-react";
import type { FxQuote } from "@/components/invoices/currency";
import {
  buildEpcQrPayload,
  formatChannelCopyBlock,
  formatMoney,
  generateQrDataUrl,
  getAmountInCurrency,
  getEnabledChannels,
  resolveSender,
  sortChannelsForCurrency,
  type PaymentChannel,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";

function CopyRow({
  label,
  value,
  mono = false,
  copyValue,
}: {
  label: string;
  value: string;
  mono?: boolean;
  copyValue?: string;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyValue ?? value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-card/80 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p
          className={`mt-0.5 break-words text-sm text-foreground ${
            mono ? "font-mono tracking-tight" : "font-medium"
          }`}
        >
          {value}
        </p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label={`Copy ${label}`}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#22C55E]" />
            <span className="text-[#22C55E]">Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}

function channelIcon(kind: PaymentChannel["kind"]) {
  switch (kind) {
    case "sepa":
      return <Landmark className="h-3.5 w-3.5" />;
    case "wise":
      return <Globe className="h-3.5 w-3.5" />;
    case "wechat":
      return <Smartphone className="h-3.5 w-3.5" />;
    case "china_bank":
      return <Landmark className="h-3.5 w-3.5" />;
    default:
      return <Banknote className="h-3.5 w-3.5" />;
  }
}

function shortTabLabel(ch: PaymentChannel): string {
  switch (ch.kind) {
    case "sepa":
      return "EUR · SEPA";
    case "wise":
      return "Wise Instant";
    case "bank":
      return "HK / Intl Wire";
    case "china_bank":
      return "CNY · ICBC";
    case "wechat":
      return "CNY · WeChat Pay";
    default:
      return ch.title;
  }
}

export function InvoicePaymentPanel({
  settings,
  invoiceNumber,
  invoiceTotal,
  invoiceCurrency,
  displayCurrency,
  fx,
}: {
  settings: PaymentSettingsDoc | null | undefined;
  invoiceNumber: string;
  invoiceTotal: number;
  invoiceCurrency: string;
  displayCurrency: string;
  fx: FxQuote;
}) {
  const channels = useMemo(() => getEnabledChannels(settings), [settings]);
  const sortedChannels = useMemo(
    () => sortChannelsForCurrency(channels, displayCurrency),
    [channels, displayCurrency]
  );

  const [selectedId, setSelectedId] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  // Automatically focus the best channel when display currency changes
  useEffect(() => {
    if (sortedChannels.length > 0) {
      setSelectedId(sortedChannels[0].id);
    }
  }, [displayCurrency, sortedChannels]);

  const active = useMemo(
    () => sortedChannels.find((c) => c.id === selectedId) ?? sortedChannels[0] ?? null,
    [sortedChannels, selectedId]
  );

  // Determine target currency & payable amount for the active channel
  const channelCurrency = useMemo(() => {
    if (!active) return displayCurrency;
    if (active.kind === "sepa") return "EUR";
    if (active.kind === "wechat" || active.kind === "china_bank") return "CNY";
    if (active.currencies.includes(displayCurrency)) return displayCurrency;
    return active.currencies[0] || displayCurrency;
  }, [active, displayCurrency]);

  const payableAmount = useMemo(() => {
    return getAmountInCurrency(invoiceTotal, invoiceCurrency, channelCurrency, fx);
  }, [invoiceTotal, invoiceCurrency, channelCurrency, fx]);

  const formattedPayable =
    payableAmount !== null
      ? formatMoney(payableAmount, channelCurrency)
      : formatMoney(invoiceTotal, invoiceCurrency);

  const rawAmountCopy =
    payableAmount !== null ? payableAmount.toFixed(2) : invoiceTotal.toFixed(2);

  // Generate live QR code for SEPA (EPC), Wise, or WeChat Pay
  useEffect(() => {
    let cancelled = false;
    setQrDataUrl(null);
    if (!active) return;

    const run = async () => {
      let payload: string | null = null;
      let dark = "#0F172A";
      if (active.kind === "sepa" && active.accountNumber) {
        payload = buildEpcQrPayload({
          bic: active.swiftBic,
          name: active.accountName || "Amand Etienne",
          iban: active.accountNumber,
          amountEur: payableAmount,
          reference: `Invoice ${invoiceNumber}`,
        });
      } else if (active.kind === "wise" && active.payUrl) {
        payload = active.payUrl;
      } else if (active.kind === "wechat" && active.qrPayload) {
        payload = active.qrPayload;
        dark = "#07C160";
      }
      if (!payload) return;
      try {
        const url = await generateQrDataUrl(payload, { width: 260, dark });
        if (!cancelled) setQrDataUrl(url);
      } catch {
        if (!cancelled) setQrDataUrl(null);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [active, payableAmount, invoiceNumber]);

  if (settings === undefined || !settings) return null;
  const sender = resolveSender(settings);

  // Legacy fallback if no structured channels are configured
  if (sortedChannels.length === 0) {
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
          <div className="mt-3 space-y-2 text-sm">
            {settings.accountName && <CopyRow label="Account name" value={settings.accountName} />}
            {settings.bankName && <CopyRow label="Bank" value={settings.bankName} />}
            {settings.accountNumber && <CopyRow label="Account / IBAN" value={settings.accountNumber} mono />}
            {settings.swiftBic && <CopyRow label="SWIFT / BIC" value={settings.swiftBic} mono />}
          </div>
        </div>
      </>
    );
  }

  const handleCopyAll = async () => {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(
        formatChannelCopyBlock(active, {
          invoiceNumber,
          formattedAmount: formattedPayable,
        })
      );
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl || !active) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${invoiceNumber}-${active.kind}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const confirmSubject = encodeURIComponent(`Payment sent — Invoice ${invoiceNumber}`);
  const confirmBody = encodeURIComponent(
    `Hi Dereck,

I have sent payment for Invoice ${invoiceNumber} (${formattedPayable}) via ${active?.title ?? "bank transfer"}.

Best regards,`
  );
  const confirmHref = `mailto:${sender.contactEmail}?cc=${encodeURIComponent(sender.ccEmail)}&subject=${confirmSubject}&body=${confirmBody}`;

  return (
    <>
      <Separator className="my-8 bg-border" />
      <div className="rounded-2xl border border-primary/25 bg-primary/[0.03] p-5 sm:p-6">
        {/* Section Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Banknote className="h-4 w-4 text-primary" />
              How to pay this invoice
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Choose your preferred payment rail below. Always include reference{" "}
              <span className="font-mono font-semibold text-foreground">
                Invoice {invoiceNumber}
              </span>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-border bg-card px-3 py-1.5 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Amount to transfer ({channelCurrency})
              </p>
              <p className="text-sm font-bold text-primary">
                {channelCurrency !== invoiceCurrency ? "≈ " : ""}
                {formattedPayable}
              </p>
            </div>
          </div>
        </div>

        {/* Channel Selector Pills */}
        <div
          className="mt-4 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Payment methods"
        >
          {sortedChannels.map((ch) => {
            const isSelected = active?.id === ch.id;
            const isMatch = ch.currencies.includes(displayCurrency.toUpperCase());
            return (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(ch.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                  isSelected
                    ? "border-primary bg-primary text-white shadow-sm"
                    : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted"
                }`}
              >
                {channelIcon(ch.kind)}
                <span>{shortTabLabel(ch)}</span>
                {isMatch && !isSelected && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" title={`Supports ${displayCurrency}`} />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Channel Detail */}
        {active && (
          <div className="mt-5 rounded-xl border border-border bg-background/80 p-4 sm:p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">{active.title}</h3>
                {active.subtitle && (
                  <p className="mt-0.5 text-xs text-muted-foreground">{active.subtitle}</p>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyAll}
                className="h-8 gap-1.5 self-start border-border text-xs"
              >
                {copiedAll ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                    Copied all
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy all details
                  </>
                )}
              </Button>
            </div>

            <div
              className={`mt-4 grid gap-5 ${
                qrDataUrl ? "grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px]" : "grid-cols-1"
              }`}
            >
              {/* Left: Actionable fields */}
              <div className="space-y-2.5">
                {/* Quick-pay button for Wise */}
                {active.kind === "wise" && active.payUrl && (
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
                    <p className="text-xs text-muted-foreground">
                      Fastest option for international transfers in EUR, USD, HKD, or CNY. Tap below to open Wise with our Wisetag, then paste the amount and reference.
                    </p>
                    <a
                      href={active.payUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 sm:w-auto"
                    >
                      <span>Pay with Wise</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                )}

                {/* Amount + Reference always one tap away */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <CopyRow
                    label={`Amount (${channelCurrency})`}
                    value={formattedPayable}
                    copyValue={rawAmountCopy}
                    mono
                  />
                  <CopyRow
                    label="Payment Reference"
                    value={`Invoice ${invoiceNumber}`}
                    mono
                  />
                </div>

                {active.accountName && (
                  <CopyRow
                    label={active.kind === "china_bank" ? "Account Holder / 户名" : "Account Holder"}
                    value={active.accountName}
                  />
                )}
                {active.bankName && (
                  <CopyRow
                    label={active.kind === "china_bank" ? "Bank / 银行" : "Bank Name"}
                    value={
                      active.bankCode
                        ? `${active.bankName} (Bank Code: ${active.bankCode})`
                        : active.bankName
                    }
                    copyValue={active.bankName}
                  />
                )}
                {active.branchName && (
                  <CopyRow
                    label={active.kind === "china_bank" ? "Branch / 开户行" : "Branch"}
                    value={active.branchName}
                  />
                )}
                {active.accountNumber && (
                  <CopyRow
                    label={
                      active.kind === "sepa"
                        ? "IBAN"
                        : active.kind === "china_bank"
                        ? "Card / Account Number / 卡号"
                        : "Account Number"
                    }
                    value={active.accountNumber}
                    copyValue={active.accountNumber.replace(/\s+/g, "")}
                    mono
                  />
                )}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {active.swiftBic && (
                    <CopyRow label="SWIFT / BIC" value={active.swiftBic} mono />
                  )}
                  {active.branchCode && (
                    <CopyRow label="Branch Code" value={active.branchCode} mono />
                  )}
                  {active.cnapsCode && (
                    <CopyRow label="CNAPS / 联行号" value={active.cnapsCode} mono />
                  )}
                  {active.payHandle && (
                    <CopyRow
                      label={active.kind === "wechat" ? "WeChat Account / 收款人" : "Wisetag"}
                      value={active.payHandle}
                      mono={active.kind === "wise"}
                    />
                  )}
                </div>
                {active.branchAddress && (
                  <CopyRow
                    label={active.kind === "china_bank" ? "Branch Address / 网点地址" : "Bank Address"}
                    value={active.branchAddress}
                  />
                )}
                {active.note && (
                  <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
                    {active.note}
                  </p>
                )}
              </div>

              {/* Right: Live Scannable QR Card */}
              {qrDataUrl && (
                <div
                  className={`flex flex-col items-center justify-between rounded-xl border p-4 text-center ${
                    active.kind === "wechat"
                      ? "border-[#07C160]/40 bg-[#07C160]/5"
                      : "border-border bg-card"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <QrCode
                      className={`h-3.5 w-3.5 ${
                        active.kind === "wechat" ? "text-[#07C160]" : "text-primary"
                      }`}
                    />
                    <span>
                      {active.kind === "sepa"
                        ? "SEPA EPC QR"
                        : active.kind === "wechat"
                        ? "微信支付 · WeChat Pay"
                        : "Scan to Pay (Wise)"}
                    </span>
                  </div>
                  <div className="my-3 rounded-lg bg-white p-2 shadow-sm ring-1 ring-black/5">
                    <img
                      src={qrDataUrl}
                      alt={`${active.title} QR code`}
                      className="h-40 w-40 object-contain"
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {active.kind === "sepa"
                      ? "Scan in Belfius, KBC, ING, Revolut, N26 or any EU banking app — pre-fills IBAN, amount & reference."
                      : active.kind === "wechat"
                      ? "Scan in WeChat (or save image to Photos and scan from album). Enter the exact CNY amount & invoice #. "
                      : "Scan with your phone camera or Wise app to open @etiennenicolasba1."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadQr}
                    className="mt-3 h-7 w-full gap-1.5 border-border text-xs"
                  >
                    <Download className="h-3 w-3" />
                    Save QR Image
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Extra instructions & confirmation link */}
        <div className="mt-4 flex flex-col gap-2.5 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs leading-relaxed text-muted-foreground">
            {settings.instructions ||
              "Please include the invoice number as your transfer reference so we can match your payment immediately."}
            {channelCurrency !== invoiceCurrency && (
              <span className="block text-[11px] text-muted-foreground/90">
                Converted from {invoiceCurrency} at Oookea&apos;s protected FX rate (+
                {Math.round((fx?.margin ?? 0.03) * 100)}% FX margin).
              </span>
            )}
          </div>
          <a
            href={confirmHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Mail className="h-3.5 w-3.5 text-primary" />
            Paid already? Notify {sender.contactEmail}
          </a>
        </div>
      </div>
    </>
  );
}
