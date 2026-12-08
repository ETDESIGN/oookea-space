import {
  Document,
  Page,
  Text,
  View,
  Image,
  Link,
  StyleSheet,
  Font,
  Svg,
  Path,
} from "@react-pdf/renderer";
import { OOOKEA_MARK_PATH, OOOKEA_MARK_VIEWBOX } from "@/lib/oookea-mark";
import {
  formatMoney,
  getEnabledChannels,
  resolveSender,
  type InvoicePdfQrSet,
  type PaymentChannel,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";
import { DEFAULT_LOCALE, isLocale, LOCALE_META, type Locale } from "@/lib/i18n/config";
import { invoices as L } from "@/lib/i18n/namespaces/invoices";

export interface InvoicePDFProps {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  status: string;
  clientName: string;
  clientEmail?: string;
  clientCompany?: string;
  clientContact?: string;
  clientAddress?: string;
  clientPhone?: string;
  clientTaxId?: string;
  clientWebsite?: string;
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  currency?: string;
  notes?: string;
  paymentSettings?: PaymentSettingsDoc | null;
  qrCodes?: InvoicePdfQrSet;
  publicUrl?: string;
  /** UI locale of the viewer — the PDF renders in this language (default "en"). */
  locale?: string;
}

// Register Helvetica explicitly (built-in PDF core font, no external fetch)
Font.register({
  family: "Helvetica",
  fonts: [
    { src: "Helvetica" },
    { src: "Helvetica-Bold", fontWeight: "bold" },
  ],
});

// Noto Sans SC — CJK-capable font so Chinese PDFs render real glyphs.
// Browser: fetched from /public/fonts (only when a Chinese PDF is rendered).
// Node (tests / future server-side zh): resolved from the project root.
const FONT_DIR =
  typeof window === "undefined" ? "public/fonts" : `${window.location.origin}/fonts`;
Font.register({ family: "NotoSansSC", src: `${FONT_DIR}/NotoSansSC-Regular.otf` });
Font.register({ family: "NotoSansSC-Bold", src: `${FONT_DIR}/NotoSansSC-Bold.otf` });

const PRIMARY = "#6366F1";
const DARK = "#0F172A";
const MEDIUM = "#475569";
const LIGHT = "#64748B";
const BORDER = "#E2E8F0";
const BG = "#F8FAFC";

type PdfKey = keyof typeof L.en;

/** Locale-aware lookup against the invoices namespace (English fallback). */
function pdfT(locale: Locale, key: PdfKey, vars?: Record<string, string | number>): string {
  const raw = (L[locale] as Record<string, string> | undefined)?.[key] ?? L.en[key];
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}

/**
 * PDF-safe text. Helvetica (Latin-1) cannot render CJK, so Latin mode strips
 * non-Latin characters cleanly. CJK mode (Noto Sans SC) keeps Chinese glyphs
 * and only removes control characters / broken surrogates.
 */
function pdfSafeText(input?: string | null, cjk = false): string {
  if (!input) return "";
  // Replace em/en dashes and smart quotes with clean equivalents
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00B7/g, cjk ? "\u00B7" : " - ")
    .replace(/\u2248/g, "~");
  const cleaned = cjk
    ? normalized.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFD]/g, "")
    : normalized.replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "");
  return cleaned
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+\n/g, "\n")
    .trim();
}

function formatDate(dateStr: string, locale: Locale): string {
  return new Date(dateStr).toLocaleDateString(LOCALE_META[locale].intl, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function channelPdfLabel(ch: PaymentChannel, locale: Locale, cjk: boolean): string {
  switch (ch.kind) {
    case "sepa":
      return pdfT(locale, "pdfRailSepa");
    case "wise":
      return pdfT(locale, "pdfRailWise");
    case "bank":
      return pdfT(locale, "pdfRailBank");
    case "china_bank":
      return pdfT(locale, "pdfRailIcbc");
    case "wechat":
      return pdfT(locale, "pdfRailWechat");
    default:
      return pdfSafeText(ch.title, cjk) || "Payment Method";
  }
}

function channelPdfLines(
  ch: PaymentChannel,
  invoiceNumber: string,
  locale: Locale,
  cjk: boolean
): string[] {
  const t = (key: PdfKey, vars?: Record<string, string | number>) => pdfT(locale, key, vars);
  const safe = (s?: string | null) => pdfSafeText(s, cjk);
  const lines: string[] = [];
  if (ch.accountName) lines.push(`${t("accountHolder")}: ${safe(ch.accountName)}`);
  if (ch.bankName) {
    const bank = safe(ch.bankName);
    if (bank) {
      lines.push(
        `${t("bank")}: ${bank}${ch.bankCode ? ` (${t("pdfBankCode")}: ${ch.bankCode})` : ""}`
      );
    }
  }
  if (ch.branchName) {
    const br = safe(ch.branchName);
    if (br) lines.push(`${t("branch")}: ${br}`);
  }
  if (ch.accountNumber) {
    const lbl =
      ch.kind === "sepa"
        ? "IBAN"
        : ch.kind === "china_bank"
          ? t("pdfCardAccount")
          : t("pdfAccountNo");
    lines.push(`${lbl}: ${ch.accountNumber}`);
  }
  if (ch.swiftBic) {
    const extra: string[] = [`SWIFT/BIC: ${ch.swiftBic}`];
    if (ch.branchCode) extra.push(`${t("branchCode")}: ${ch.branchCode}`);
    if (ch.cnapsCode) extra.push(`CNAPS: ${ch.cnapsCode}`);
    lines.push(extra.join("  |  "));
  } else if (ch.cnapsCode) {
    lines.push(`CNAPS: ${ch.cnapsCode}`);
  }
  if (ch.branchAddress) {
    const addr = safe(ch.branchAddress);
    if (addr) lines.push(`${t("pdfAddress")}: ${addr}`);
  }
  if (ch.payHandle) {
    lines.push(
      `${ch.kind === "wechat" ? t("pdfWechatRecipient") : "Wisetag"}: ${safe(ch.payHandle)}`
    );
  }
  if (ch.payUrl) {
    lines.push(`${t("payLink")}: ${ch.payUrl}`);
  }
  if (ch.kind === "china_bank" && !safe(ch.branchAddress)) {
    lines.push(t("pdfIcbcFallbackAddr"));
  }
  if (ch.kind === "sepa" || ch.kind === "bank" || ch.kind === "wise" || ch.kind === "china_bank") {
    lines.push(t("pdfReferenceLine", { number: invoiceNumber }));
  }
  return lines;
}

type FontPair = { base: string; bold: string };
const LATIN_FONTS: FontPair = { base: "Helvetica", bold: "Helvetica-Bold" };
const CJK_FONTS: FontPair = { base: "NotoSansSC", bold: "NotoSansSC-Bold" };

function buildStyles(f: FontPair) {
  return StyleSheet.create({
    page: {
      paddingTop: 38,
      paddingBottom: 38,
      paddingHorizontal: 42,
      fontSize: 9.5,
      fontFamily: f.base,
      color: DARK,
      backgroundColor: "#FFFFFF",
    },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 20,
    },
    brandCol: {
      flexDirection: "row",
      alignItems: "flex-start",
    },
    brandIcon: {
      width: 36,
      height: 36,
      borderRadius: 8,
      backgroundColor: PRIMARY,
      justifyContent: "center",
      alignItems: "center",
    },
    brandInfo: {
      marginLeft: 10,
      maxWidth: 250,
    },
    brandName: {
      fontSize: 16,
      fontFamily: f.bold,
      color: DARK,
    },
    brandTagline: {
      fontSize: 8.5,
      color: MEDIUM,
      marginTop: 1,
    },
    brandContact: {
      fontSize: 8,
      color: LIGHT,
      marginTop: 4,
      lineHeight: 1.4,
    },
    invoiceMeta: {
      alignItems: "flex-end",
    },
    invoiceTitle: {
      fontSize: 22,
      fontFamily: f.bold,
      color: DARK,
    },
    metaRow: {
      flexDirection: "row",
      gap: 5,
      marginTop: 3,
    },
    metaLabel: {
      fontSize: 8.5,
      color: LIGHT,
    },
    metaValue: {
      fontSize: 8.5,
      color: DARK,
      fontFamily: f.bold,
    },
    statusBadge: {
      marginTop: 6,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 4,
      fontSize: 7.5,
      fontFamily: f.bold,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    divider: {
      height: 1,
      backgroundColor: BORDER,
      marginVertical: 14,
    },
    billToAddress: {
      marginTop: 2,
      lineHeight: 1.35,
    },
    billToBox: {
      backgroundColor: BG,
      border: "1 solid " + BORDER,
      borderRadius: 6,
      padding: 12,
    },
    billToLabel: {
      fontSize: 7.5,
      fontFamily: f.bold,
      color: LIGHT,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 5,
    },
    billToName: {
      fontSize: 11,
      fontFamily: f.bold,
      color: DARK,
    },
    billToDetail: {
      fontSize: 8.5,
      color: MEDIUM,
      marginTop: 2,
    },
    table: {
      borderRadius: 6,
      borderWidth: 1,
      borderColor: BORDER,
      overflow: "hidden",
    },
    tableHeader: {
      flexDirection: "row",
      backgroundColor: BG,
      borderBottomWidth: 1,
      borderBottomColor: BORDER,
      paddingVertical: 7,
      paddingHorizontal: 10,
    },
    tableHeaderCell: {
      fontSize: 7.5,
      fontFamily: f.bold,
      color: MEDIUM,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    tableRow: {
      flexDirection: "row",
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderBottomWidth: 1,
      borderBottomColor: BORDER,
    },
    tableRowLast: {
      flexDirection: "row",
      paddingVertical: 8,
      paddingHorizontal: 10,
    },
    tableCellMedium: {
      fontSize: 9.5,
      color: MEDIUM,
    },
    tableCellBold: {
      fontSize: 9.5,
      fontFamily: f.bold,
      color: DARK,
    },
    tableCellDetail: {
      fontSize: 8,
      color: MEDIUM,
      marginTop: 1,
      lineHeight: 1.25,
    },
    colDesc: { flex: 3 },
    colQty: { flex: 0.8, textAlign: "center" },
    colPrice: { flex: 1.4, textAlign: "right" },
    colTotal: { flex: 1.4, textAlign: "right" },
    totalsContainer: {
      flexDirection: "row",
      justifyContent: "flex-end",
      marginTop: 12,
    },
    totalsBox: {
      width: 210,
    },
    totalsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 2.5,
    },
    totalsLabel: {
      fontSize: 9.5,
      color: MEDIUM,
    },
    totalsValue: {
      fontSize: 9.5,
      color: DARK,
      fontFamily: f.bold,
    },
    grandTotalRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingTop: 6,
      marginTop: 4,
      borderTopWidth: 1,
      borderTopColor: BORDER,
    },
    grandTotalLabel: {
      fontSize: 11,
      fontFamily: f.bold,
      color: DARK,
    },
    grandTotalValue: {
      fontSize: 13,
      fontFamily: f.bold,
      color: PRIMARY,
    },
    notesSection: {
      marginTop: 2,
    },
    notesLabel: {
      fontSize: 7.5,
      fontFamily: f.bold,
      color: LIGHT,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 4,
    },
    notesText: {
      fontSize: 8.5,
      color: MEDIUM,
      lineHeight: 1.4,
    },
    // Payment Instructions section
    payBox: {
      backgroundColor: BG,
      borderWidth: 1,
      borderColor: "#C7D2FE",
      borderRadius: 8,
      padding: 12,
    },
    payHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    payHeading: {
      fontSize: 10.5,
      fontFamily: f.bold,
      color: DARK,
    },
    payRefBadge: {
      fontSize: 8,
      fontFamily: f.bold,
      color: PRIMARY,
    },
    payIntro: {
      fontSize: 8,
      color: MEDIUM,
      marginBottom: 8,
      lineHeight: 1.35,
    },
    channelGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    channelCard: {
      width: "48.5%",
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: BORDER,
      borderRadius: 6,
      padding: 8,
    },
    channelTitle: {
      fontSize: 8.5,
      fontFamily: f.bold,
      color: DARK,
      marginBottom: 3,
    },
    channelLine: {
      fontSize: 7.5,
      color: MEDIUM,
      lineHeight: 1.38,
    },
    qrRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 8,
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: BORDER,
    },
    qrCard: {
      flex: 1,
      alignItems: "center",
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: BORDER,
      borderRadius: 6,
      padding: 8,
    },
    qrImage: {
      width: 76,
      height: 76,
      marginVertical: 4,
    },
    qrTitle: {
      fontSize: 8,
      fontFamily: f.bold,
      color: DARK,
      textAlign: "center",
    },
    qrCaption: {
      fontSize: 7,
      color: LIGHT,
      textAlign: "center",
      lineHeight: 1.25,
    },
    onlineLinkRow: {
      marginTop: 8,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    onlineLinkText: {
      fontSize: 7.5,
      color: MEDIUM,
    },
    onlineLinkUrl: {
      fontSize: 7.5,
      color: PRIMARY,
      textDecoration: "underline",
    },
    footer: {
      marginTop: 4,
      alignItems: "center",
    },
    footerText: {
      fontSize: 9,
      color: LIGHT,
    },
    footerEmail: {
      fontSize: 8,
      color: LIGHT,
      marginTop: 3,
    },
  });
}

const stylesCache: Partial<Record<"latin" | "cjk", ReturnType<typeof buildStyles>>> = {};
function getStyles(cjk: boolean) {
  const key = cjk ? "cjk" : "latin";
  if (!stylesCache[key]) stylesCache[key] = buildStyles(cjk ? CJK_FONTS : LATIN_FONTS);
  return stylesCache[key]!;
}

function getStatusStyle(status: string) {
  switch (status) {
    case "paid":
      return { backgroundColor: "#DCFCE7", color: "#16A34A" };
    case "overdue":
      return { backgroundColor: "#FEE2E2", color: "#DC2626" };
    case "sent":
      return { backgroundColor: "#DBEAFE", color: "#2563EB" };
    case "cancelled":
      return { backgroundColor: "#F1F5F9", color: "#64748B" };
    default:
      return { backgroundColor: "#F1F5F9", color: "#64748B" };
  }
}

export function InvoicePDFDocument(props: InvoicePDFProps) {
  const locale: Locale = isLocale(props.locale) ? props.locale : DEFAULT_LOCALE;
  const cjk = locale.startsWith("zh");
  const t = (key: PdfKey, vars?: Record<string, string | number>) => pdfT(locale, key, vars);
  const safe = (s?: string | null) => pdfSafeText(s, cjk);
  const styles = getStyles(cjk);

  const sender = resolveSender(props.paymentSettings);
  const channels = getEnabledChannels(props.paymentSettings);
  const showPayment =
    props.status !== "paid" &&
    props.status !== "cancelled" &&
    (channels.length > 0 || Boolean(props.paymentSettings?.accountNumber));
  const qr = props.qrCodes;
  const hasQrs = Boolean(qr?.sepa || qr?.wise || qr?.wechat);
  const wiseHandle = channels.find((c) => c.kind === "wise")?.payHandle || "@etiennenicolasba1";

  // Chinese PDFs show the registered Chinese address; other locales keep the Latin one.
  const brandAddress =
    cjk && sender.senderAddressCn ? sender.senderAddressCn : sender.senderAddress;

  const statusText = (() => {
    switch (props.status) {
      case "draft":
        return t("pdfStatusDraft");
      case "sent":
        return t("awaitingPayment").toUpperCase();
      case "paid":
        return t("pdfStatusPaid");
      case "overdue":
        return t("paymentOverdue").toUpperCase();
      case "cancelled":
        return t("cancelled").toUpperCase();
      default:
        return props.status.toUpperCase();
    }
  })();

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.brandCol}>
            <View style={styles.brandIcon}>
              <Svg width="24" height="24" viewBox={OOOKEA_MARK_VIEWBOX}>
                <Path d={OOOKEA_MARK_PATH} fill="#FFFFFF" fillRule="evenodd" />
              </Svg>
            </View>
            <View style={styles.brandInfo}>
              <Text style={styles.brandName}>{safe(sender.companyName)}</Text>
              <Text style={styles.brandTagline}>{safe(sender.companyTagline)}</Text>
              <Text style={styles.brandContact}>
                {sender.invoiceEmail}
                {"\n"}
                {safe(brandAddress)}
              </Text>
            </View>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.invoiceTitle}>{t("invoiceTitle")}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{t("invoiceLabel")}</Text>
              <Text style={styles.metaValue}>{props.invoiceNumber}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{t("issuedLabel")}</Text>
              <Text style={styles.metaValue}>{formatDate(props.issueDate, locale)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{t("dueLabel")}</Text>
              <Text style={styles.metaValue}>{formatDate(props.dueDate, locale)}</Text>
            </View>
            <View style={[styles.statusBadge, getStatusStyle(props.status)]}>
              <Text>{statusText}</Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Bill To */}
        <View style={styles.billToBox}>
          <Text style={styles.billToLabel}>{t("billTo")}</Text>
          <Text style={styles.billToName}>
            {safe(props.clientCompany || props.clientName)}
          </Text>
          {props.clientCompany &&
            props.clientName &&
            props.clientName !== props.clientCompany && (
              <Text style={styles.billToDetail}>
                {safe(props.clientContact || props.clientName)}
              </Text>
            )}
          {props.clientAddress && (
            <Text style={[styles.billToDetail, styles.billToAddress]}>
              {safe(props.clientAddress)}
            </Text>
          )}
          {props.clientEmail && (
            <Text style={styles.billToDetail}>{props.clientEmail}</Text>
          )}
          {props.clientPhone && (
            <Text style={styles.billToDetail}>{safe(props.clientPhone)}</Text>
          )}
          {props.clientWebsite && (
            <Text style={styles.billToDetail}>{props.clientWebsite}</Text>
          )}
        </View>

        <View style={styles.divider} />

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDesc]}>{t("pdfDescription")}</Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>{t("pdfQty")}</Text>
            <Text style={[styles.tableHeaderCell, styles.colPrice]}>{t("pdfUnitPrice")}</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>{t("pdfTotal")}</Text>
          </View>
          {props.items.map((item, idx) => (
            <View
              key={idx}
              style={
                idx === props.items.length - 1
                  ? styles.tableRowLast
                  : styles.tableRow
              }
            >
              <View style={styles.colDesc}>
                {(() => {
                  const sepIdx = item.description.search(/\s+[—·]\s+/);
                  const rawTitle =
                    sepIdx === -1
                      ? item.description
                      : item.description.slice(0, sepIdx).trim();
                  const rawDetail =
                    sepIdx === -1
                      ? ""
                      : item.description.slice(sepIdx + 3).trim();
                  return (
                    <>
                      <Text style={styles.tableCellBold}>
                        {safe(rawTitle)}
                      </Text>
                      {rawDetail ? (
                        <Text style={styles.tableCellDetail}>
                          {safe(rawDetail)}
                        </Text>
                      ) : null}
                    </>
                  );
                })()}
              </View>
              <Text style={[styles.tableCellMedium, styles.colQty]}>
                {item.quantity}
              </Text>
              <Text style={[styles.tableCellMedium, styles.colPrice]}>
                {formatMoney(item.unitPrice, props.currency)}
              </Text>
              <Text style={[styles.tableCellBold, styles.colTotal]}>
                {formatMoney(item.total, props.currency)}
              </Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsContainer}>
          <View style={styles.totalsBox}>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>{t("pdfSubtotal")}</Text>
              <Text style={styles.totalsValue}>
                {formatMoney(props.subtotal, props.currency)}
              </Text>
            </View>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>{t("taxLabel", { rate: props.taxRate })}</Text>
              <Text style={styles.totalsValue}>
                {formatMoney(props.taxAmount, props.currency)}
              </Text>
            </View>
            <View style={styles.grandTotalRow}>
              <Text style={styles.grandTotalLabel}>{t("grandTotal")}</Text>
              <Text style={styles.grandTotalValue}>
                {formatMoney(props.total, props.currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {props.notes && (
          <View>
            <View style={styles.divider} />
            <View style={styles.notesSection}>
              <Text style={styles.notesLabel}>{t("pdfNotes")}</Text>
              <Text style={styles.notesText}>{safe(props.notes)}</Text>
            </View>
          </View>
        )}

        {/* Payment Instructions + Scannable QR Codes */}
        {showPayment && (
          <View wrap={false}>
            <View style={styles.divider} />
            <View style={styles.payBox}>
              <View style={styles.payHeaderRow}>
                <Text style={styles.payHeading}>{t("howToPay")}</Text>
                <Text style={styles.payRefBadge}>
                  {t("pdfReferenceLine", { number: props.invoiceNumber })}
                </Text>
              </View>
              <Text style={styles.payIntro}>
                {safe(props.paymentSettings?.instructions) || t("defaultInstructions")}
              </Text>

              {channels.length > 0 ? (
                <View style={styles.channelGrid}>
                  {channels
                    .filter((c) => c.kind !== "wechat" || !hasQrs)
                    .map((ch) => (
                      <View key={ch.id} style={styles.channelCard}>
                        <Text style={styles.channelTitle}>
                          {channelPdfLabel(ch, locale, cjk)}
                        </Text>
                        {channelPdfLines(ch, props.invoiceNumber, locale, cjk).map(
                          (line, i) => (
                            <Text key={i} style={styles.channelLine}>
                              {line}
                            </Text>
                          )
                        )}
                      </View>
                    ))}
                </View>
              ) : (
                <View style={styles.channelCard}>
                  {props.paymentSettings?.accountName && (
                    <Text style={styles.channelLine}>
                      {t("accountHolder")}: {safe(props.paymentSettings.accountName)}
                    </Text>
                  )}
                  {props.paymentSettings?.bankName && (
                    <Text style={styles.channelLine}>
                      {t("bank")}: {safe(props.paymentSettings.bankName)}
                    </Text>
                  )}
                  {props.paymentSettings?.accountNumber && (
                    <Text style={styles.channelLine}>
                      {t("accountIban")}: {props.paymentSettings.accountNumber}
                    </Text>
                  )}
                  {props.paymentSettings?.swiftBic && (
                    <Text style={styles.channelLine}>
                      SWIFT / BIC: {props.paymentSettings.swiftBic}
                    </Text>
                  )}
                </View>
              )}

              {hasQrs && (
                <View style={styles.qrRow}>
                  {qr?.sepa && (
                    <View style={styles.qrCard}>
                      <Text style={styles.qrTitle}>{t("pdfQrSepaTitle")}</Text>
                      <Image src={qr.sepa} style={styles.qrImage} />
                      <Text style={styles.qrCaption}>
                        {typeof qr.sepaAmountEur === "number"
                          ? t("pdfQrPrefilled", {
                              amount: formatMoney(qr.sepaAmountEur, "EUR"),
                            })
                          : t("pdfQrScanEu")}
                      </Text>
                    </View>
                  )}
                  {qr?.wechat && (
                    <View style={styles.qrCard}>
                      <Text style={styles.qrTitle}>{t("pdfQrWechatTitle")}</Text>
                      <Image src={qr.wechat} style={styles.qrImage} />
                      <Text style={styles.qrCaption}>
                        {typeof qr.wechatAmountCny === "number"
                          ? t("pdfQrScanWechat", {
                              amount: formatMoney(qr.wechatAmountCny, "CNY"),
                            })
                          : t("pdfQrScanWechatDefault")}
                      </Text>
                    </View>
                  )}
                  {qr?.wise && (
                    <View style={styles.qrCard}>
                      <Text style={styles.qrTitle}>{t("pdfQrWiseTitle")}</Text>
                      <Image src={qr.wise} style={styles.qrImage} />
                      <Text style={styles.qrCaption}>
                        {wiseHandle} {t("pdfMultiCurrency")}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {props.publicUrl && (
                <View style={styles.onlineLinkRow}>
                  <Text style={styles.onlineLinkText}>{t("pdfInteractivePage")}</Text>
                  <Link src={props.publicUrl} style={styles.onlineLinkUrl}>
                    {props.publicUrl}
                  </Link>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Footer */}
        <View style={styles.divider} />
        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("thankYou")}</Text>
          <Text style={styles.footerEmail}>
            {sender.invoiceEmail}  |  space.oookea.com
          </Text>
        </View>
      </Page>
    </Document>
  );
}
