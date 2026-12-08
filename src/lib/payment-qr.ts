import QRCode from "qrcode";
import { convertAmount, type FxQuote } from "@/components/invoices/currency";

export type PaymentChannelKind =
  | "sepa"
  | "bank"
  | "wise"
  | "china_bank"
  | "wechat";

export interface PaymentChannel {
  id: string;
  title: string;
  subtitle?: string;
  kind: PaymentChannelKind;
  currencies: string[];
  accountName?: string;
  bankName?: string;
  bankCode?: string;
  branchName?: string;
  branchCode?: string;
  branchAddress?: string;
  accountNumber?: string;
  swiftBic?: string;
  cnapsCode?: string;
  payUrl?: string;
  payHandle?: string;
  qrPayload?: string;
  note?: string;
  enabled?: boolean;
}

export interface PaymentSettingsDoc {
  companyName?: string;
  companyTagline?: string;
  senderAddress?: string;
  senderAddressCn?: string;
  accountName?: string;
  bankName?: string;
  accountNumber?: string;
  swiftBic?: string;
  methods?: { label: string; value: string; note?: string }[];
  channels?: PaymentChannel[];
  instructions?: string;
  contactEmail?: string;
  ccEmail?: string;
  defaultCurrency?: string;
}

export const DEFAULT_SENDER = {
  companyName: "Oookea",
  companyTagline: "Digital Atelier",
  senderAddress:
    "Unit 1A, Yonggui Court, Dihao Garden Phase 3\nZhangmutou, Dongguan, Guangdong, China",
  senderAddressCn: "广东省东莞市樟木头镇帝豪花园三期雍貴閣1A",
  contactEmail: "dereck@oookea.com",
  ccEmail: "e@oookea.com",
};

export function resolveSender(settings?: PaymentSettingsDoc | null) {
  const contactEmail = settings?.contactEmail || DEFAULT_SENDER.contactEmail;
  const ccEmail = settings?.ccEmail || DEFAULT_SENDER.ccEmail;
  return {
    companyName: settings?.companyName || DEFAULT_SENDER.companyName,
    companyTagline: settings?.companyTagline || DEFAULT_SENDER.companyTagline,
    senderAddress: settings?.senderAddress || DEFAULT_SENDER.senderAddress,
    senderAddressCn: settings?.senderAddressCn || DEFAULT_SENDER.senderAddressCn,
    contactEmail,
    ccEmail,
    invoiceEmail: (ccEmail || "e@oookea.com").toLowerCase(),
  };
}

/**
 * EPC069-12 (v002) SEPA Credit Transfer QR payload.
 * Supported natively by Belfius, KBC, ING, BNP, Revolut, N26, Bunq, and most EU banking apps.
 */
export function buildEpcQrPayload(params: {
  bic?: string;
  name: string;
  iban: string;
  amountEur?: number | null;
  reference: string;
}): string {
  const bic = (params.bic || "").replace(/\s+/g, "").toUpperCase();
  const name = params.name.trim().slice(0, 70);
  const iban = params.iban.replace(/\s+/g, "").toUpperCase();
  const amount =
    typeof params.amountEur === "number" && params.amountEur > 0
      ? `EUR${params.amountEur.toFixed(2)}`
      : "";
  const ref = params.reference.trim().slice(0, 140);
  return [
    "BCD",
    "002",
    "1",
    "SCT",
    bic,
    name,
    iban,
    amount,
    "",
    "",
    ref,
  ].join("\n");
}

export async function generateQrDataUrl(
  payload: string,
  opts?: { width?: number; dark?: string; light?: string }
): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: opts?.width ?? 240,
    color: {
      dark: opts?.dark ?? "#0F172A",
      light: opts?.light ?? "#FFFFFF",
    },
  });
}

export function formatMoney(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export function getEnabledChannels(settings?: PaymentSettingsDoc | null): PaymentChannel[] {
  if (!settings?.channels?.length) return [];
  return settings.channels.filter((c) => c.enabled !== false);
}

const KIND_PRIORITY: Record<string, PaymentChannelKind[]> = {
  EUR: ["sepa", "wise", "bank", "china_bank", "wechat"],
  HKD: ["bank", "wise", "sepa", "china_bank", "wechat"],
  USD: ["wise", "bank", "sepa", "china_bank", "wechat"],
  CNY: ["wechat", "china_bank", "wise", "bank", "sepa"],
};

export function sortChannelsForCurrency(
  channels: PaymentChannel[],
  currency: string
): PaymentChannel[] {
  const cur = currency.toUpperCase();
  const order = KIND_PRIORITY[cur] ?? ["wise", "bank", "sepa", "china_bank", "wechat"];
  return [...channels].sort((a, b) => {
    const aMatch = a.currencies.includes(cur) ? 0 : 1;
    const bMatch = b.currencies.includes(cur) ? 0 : 1;
    if (aMatch !== bMatch) return aMatch - bMatch;
    return order.indexOf(a.kind) - order.indexOf(b.kind);
  });
}

export function getAmountInCurrency(
  amount: number,
  fromCurrency: string,
  targetCurrency: string,
  fx: FxQuote
): number | null {
  if (fromCurrency.toUpperCase() === targetCurrency.toUpperCase()) return amount;
  return convertAmount(amount, fromCurrency.toUpperCase(), targetCurrency.toUpperCase(), fx);
}

export function formatChannelCopyBlock(
  ch: PaymentChannel,
  ctx: { invoiceNumber: string; formattedAmount?: string }
): string {
  const lines: string[] = [ch.title];
  if (ctx.formattedAmount) lines.push(`Amount: ${ctx.formattedAmount}`);
  lines.push(`Reference: Invoice ${ctx.invoiceNumber}`);
  if (ch.accountName) lines.push(`Account Holder: ${ch.accountName}`);
  if (ch.bankName) {
    lines.push(`Bank: ${ch.bankName}${ch.bankCode ? ` (${ch.bankCode})` : ""}`);
  }
  if (ch.branchName) lines.push(`Branch: ${ch.branchName}`);
  if (ch.branchCode) lines.push(`Branch Code: ${ch.branchCode}`);
  if (ch.accountNumber) {
    lines.push(`${ch.kind === "sepa" ? "IBAN" : "Account / Card Number"}: ${ch.accountNumber}`);
  }
  if (ch.swiftBic) lines.push(`SWIFT / BIC: ${ch.swiftBic}`);
  if (ch.cnapsCode) lines.push(`CNAPS: ${ch.cnapsCode}`);
  if (ch.branchAddress) lines.push(`Bank Address: ${ch.branchAddress}`);
  if (ch.payHandle) lines.push(`Handle: ${ch.payHandle}`);
  if (ch.payUrl) lines.push(`Pay Link: ${ch.payUrl}`);
  return lines.join("\n");
}

export interface InvoicePdfQrSet {
  sepa?: string;
  sepaAmountEur?: number | null;
  wise?: string;
  wechat?: string;
  wechatAmountCny?: number | null;
}

export async function generateInvoicePdfQrSet(params: {
  settings?: PaymentSettingsDoc | null;
  invoiceNumber: string;
  invoiceCurrency: string;
  invoiceTotal: number;
  fx: FxQuote;
}): Promise<InvoicePdfQrSet> {
  const channels = getEnabledChannels(params.settings);
  const out: InvoicePdfQrSet = {};
  const sepa = channels.find((c) => c.kind === "sepa" && c.accountNumber);
  if (sepa && sepa.accountNumber) {
    const eurAmount = getAmountInCurrency(
      params.invoiceTotal,
      params.invoiceCurrency,
      "EUR",
      params.fx
    );
    const payload = buildEpcQrPayload({
      bic: sepa.swiftBic,
      name: sepa.accountName || "Amand Etienne",
      iban: sepa.accountNumber,
      amountEur: eurAmount,
      reference: `Invoice ${params.invoiceNumber}`,
    });
    out.sepa = await generateQrDataUrl(payload, { width: 220 });
    out.sepaAmountEur = eurAmount;
  }
  const wise = channels.find((c) => c.kind === "wise" && c.payUrl);
  if (wise?.payUrl) {
    out.wise = await generateQrDataUrl(wise.payUrl, { width: 220 });
  }
  const wechat = channels.find((c) => c.kind === "wechat" && c.qrPayload);
  if (wechat?.qrPayload) {
    out.wechat = await generateQrDataUrl(wechat.qrPayload, {
      width: 220,
      dark: "#07C160",
    });
    out.wechatAmountCny = getAmountInCurrency(
      params.invoiceTotal,
      params.invoiceCurrency,
      "CNY",
      params.fx
    );
  }
  return out;
}
