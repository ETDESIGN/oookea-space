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
import { useT } from "@/lib/i18n";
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
  const { t } = useT();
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
        aria-label={t("invoices.copyFieldAria", { field: label })}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#22C55E]" />
            <span className="text-[#22C55E]">{t("shell.common.copied")}</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>{t("shell.common.copy")}</span>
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
      return "Wise Direct";
    case "bank":
      return "Hong Kong DBS";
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
  const { t } = useT();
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
            {t("invoices.howToPay")}
          </p>
          <div className="mt-3 space-y-2 text-sm">
            {settings.accountName && <CopyRow label={t("invoices.accountName")} value={settings.accountName} />}
            {settings.bankName && <CopyRow label={t("invoices.bank")} value={settings.bankName} />}
            {settings.accountNumber && <CopyRow label={t("invoices.accountIban")} value={settings.accountNumber} mono />}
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
              {t("invoices.howToPay")}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("invoices.chooseRail")}{" "}
              <span className="font-mono font-semibold text-foreground">
                {t("invoices.referenceValue", { number: invoiceNumber })}
              </span>
              {t("invoices.referenceTail")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-border bg-card px-3 py-1.5 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("invoices.amountToTransfer", { currency: channelCurrency })}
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
          aria-label={t("invoices.ariaPaymentMethods")}
        >
          {channels.map((ch) => {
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
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#22C55E]"
                    title={t("invoices.supportsCurrency", { currency: displayCurrency })}
                  />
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
                    {t("invoices.copiedAll")}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {t("invoices.copyAllDetails")}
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
                      {t("invoices.wiseBlurb")}
                    </p>
                    <a
                      href={active.payUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 sm:w-auto"
                    >
                      <span>{t("invoices.payWithWise")}</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                )}

                {/* Amount + Reference always one tap away */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <CopyRow
                    label={t("invoices.amountLabel", { currency: channelCurrency })}
                    value={formattedPayable}
                    copyValue={rawAmountCopy}
                    mono
                  />
                  <CopyRow
                    label={t("invoices.paymentReference")}
                    value={t("invoices.referenceValue", { number: invoiceNumber })}
                    mono
                  />
                </div>

                {active.accountName && (
                  <CopyRow
                    label={active.kind === "china_bank" ? t("invoices.accountHolderCn") : t("invoices.accountHolder")}
                    value={active.accountName}
                  />
                )}
                {active.bankName && (
                  <CopyRow
                    label={active.kind === "china_bank" ? t("invoices.bankCn") : t("invoices.bankNameLabel")}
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
                    label={active.kind === "china_bank" ? t("invoices.branchCn") : t("invoices.branch")}
                    value={active.branchName}
                  />
                )}
                {active.accountNumber && (
                  <CopyRow
                    label={
                      active.kind === "sepa"
                        ? "IBAN"
                        : active.kind === "china_bank"
                        ? t("invoices.cardNumberCn")
                        : t("invoices.accountNumber")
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
                    <CopyRow label={t("invoices.branchCode")} value={active.branchCode} mono />
                  )}
                  {active.cnapsCode && (
                    <CopyRow label={t("invoices.cnapsLabel")} value={active.cnapsCode} mono />
                  )}
                  {active.payHandle && (
                    <CopyRow
                      label={active.kind === "wechat" ? t("invoices.wechatAccountCn") : "Wisetag"}
                      value={active.payHandle}
                      mono={active.kind === "wise"}
                    />
                  )}
                </div>
                {active.branchAddress && (
                  <CopyRow
                    label={active.kind === "china_bank" ? t("invoices.branchAddressCn") : t("invoices.branchAddress")}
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
                        : t("invoices.scanToPayWise")}
                    </span>
                  </div>
                  <div className="my-3 rounded-lg bg-white p-2 shadow-sm ring-1 ring-black/5">
                    <img
                      src={qrDataUrl}
                      alt={t("invoices.qrAlt", { channel: active.title })}
                      className="h-40 w-40 object-contain"
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {active.kind === "sepa"
                      ? t("invoices.qrSepaHint")
                      : active.kind === "wechat"
                      ? t("invoices.qrWechatHint")
                      : t("invoices.qrWiseHint", { handle: "@etiennenicolasba1" })}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadQr}
                    className="mt-3 h-7 w-full gap-1.5 border-border text-xs"
                  >
                    <Download className="h-3 w-3" />
                    {t("invoices.saveQr")}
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
              t("invoices.defaultInstructions")}
            {channelCurrency !== invoiceCurrency && (
              <span className="block text-[11px] text-muted-foreground/90">
                {t("invoices.fxConvertedNote", {
                  from: invoiceCurrency,
                  margin: Math.round((fx?.margin ?? 0.03) * 100),
                })}
              </span>
            )}
          </div>
          <a
            href={confirmHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Mail className="h-3.5 w-3.5 text-primary" />
            {t("invoices.paidNotify", { email: sender.contactEmail })}
          </a>
        </div>
      </div>
    </>
  );
}
