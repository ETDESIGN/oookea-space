import {
  Document,
  Page,
  Text,
  View,
  Image,
  Link,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import {
  formatMoney,
  getEnabledChannels,
  resolveSender,
  type InvoicePdfQrSet,
  type PaymentChannel,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";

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
}

// Register Helvetica explicitly (built-in PDF core font, no external fetch)
Font.register({
  family: "Helvetica",
  fonts: [
    { src: "Helvetica" },
    { src: "Helvetica-Bold", fontWeight: "bold" },
  ],
});

const PRIMARY = "#6366F1";
const DARK = "#0F172A";
const MEDIUM = "#475569";
const LIGHT = "#64748B";
const BORDER = "#E2E8F0";
const BG = "#F8FAFC";

/**
 * Helvetica (PDF standard Type 1 font) only supports Latin-1 glyphs.
 * Strip non-Latin characters cleanly so PDF text never prints broken tofu glyphs.
 */
function pdfSafeText(input?: string | null): string {
  if (!input) return "";
  // Replace em/en dashes and smart quotes with clean Latin equivalents
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00B7/g, " - ")
    .replace(/\u2248/g, "~");
  // Remove CJK / non-Latin-1 code points and clean up empty parentheses
  const cleaned = normalized
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+\n/g, "\n")
    .trim();
  return cleaned;
}

function channelPdfLabel(ch: PaymentChannel): string {
  switch (ch.kind) {
    case "sepa":
      return "Europe (EUR) - Belfius Bank SEPA";
    case "wise":
      return "Wise Instant Direct (EUR / HKD / USD / CNY)";
    case "bank":
      return "Hong Kong & Intl Wire (DBS / Wise)";
    case "china_bank":
      return "Mainland China (CNY) - ICBC Dongguan";
    case "wechat":
      return "Mainland China (CNY) - WeChat Pay";
    default:
      return pdfSafeText(ch.title) || "Payment Method";
  }
}

function channelPdfLines(ch: PaymentChannel, invoiceNumber: string): string[] {
  const lines: string[] = [];
  if (ch.accountName) lines.push(`Account Holder: ${pdfSafeText(ch.accountName)}`);
  if (ch.bankName) {
    const bank = pdfSafeText(ch.bankName);
    if (bank) {
      lines.push(`Bank: ${bank}${ch.bankCode ? ` (Code: ${ch.bankCode})` : ""}`);
    }
  }
  if (ch.branchName) {
    const br = pdfSafeText(ch.branchName);
    if (br) lines.push(`Branch: ${br}`);
  }
  if (ch.accountNumber) {
    const lbl = ch.kind === "sepa" ? "IBAN" : ch.kind === "china_bank" ? "Card / Account" : "Account No.";
    lines.push(`${lbl}: ${ch.accountNumber}`);
  }
  if (ch.swiftBic) {
    const extra: string[] = [`SWIFT/BIC: ${ch.swiftBic}`];
    if (ch.branchCode) extra.push(`Branch Code: ${ch.branchCode}`);
    if (ch.cnapsCode) extra.push(`CNAPS: ${ch.cnapsCode}`);
    lines.push(extra.join("  |  "));
  } else if (ch.cnapsCode) {
    lines.push(`CNAPS: ${ch.cnapsCode}`);
  }
  if (ch.branchAddress) {
    const addr = pdfSafeText(ch.branchAddress);
    if (addr) lines.push(`Address: ${addr}`);
  }
  if (ch.payHandle) {
    lines.push(`${ch.kind === "wechat" ? "WeChat Recipient" : "Wisetag"}: ${pdfSafeText(ch.payHandle)}`);
  }
  if (ch.payUrl) {
    lines.push(`Pay Link: ${ch.payUrl}`);
  }
  if (ch.kind === "china_bank" && !pdfSafeText(ch.branchAddress)) {
    lines.push("Branch Address: Zhanpeng Bldg, Yongning Rd, Zhangmutou, Dongguan");
  }
  if (ch.kind === "sepa" || ch.kind === "bank" || ch.kind === "wise" || ch.kind === "china_bank") {
    lines.push(`Reference: Invoice ${invoiceNumber}`);
  }
  return lines;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 38,
    paddingBottom: 38,
    paddingHorizontal: 42,
    fontSize: 9.5,
    fontFamily: "Helvetica",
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
    color: "#FFFFFF",
    fontSize: 16,
    textAlign: "center",
    paddingTop: 8,
    fontFamily: "Helvetica-Bold",
  },
  brandInfo: {
    marginLeft: 10,
    maxWidth: 250,
  },
  brandName: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
  },
  statusBadge: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
    color: LIGHT,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  billToName: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
    color: DARK,
  },
  grandTotalValue: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: PRIMARY,
  },
  notesSection: {
    marginTop: 2,
  },
  notesLabel: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
    color: DARK,
  },
  payRefBadge: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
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
    fontFamily: "Helvetica-Bold",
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

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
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
  const sender = resolveSender(props.paymentSettings);
  const channels = getEnabledChannels(props.paymentSettings);
  const showPayment =
    props.status !== "paid" &&
    props.status !== "cancelled" &&
    (channels.length > 0 || Boolean(props.paymentSettings?.accountNumber));
  const qr = props.qrCodes;
  const hasQrs = Boolean(qr?.sepa || qr?.wise || qr?.wechat);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.brandCol}>
            <View style={styles.brandIcon}>
              <Text>O</Text>
            </View>
            <View style={styles.brandInfo}>
              <Text style={styles.brandName}>{pdfSafeText(sender.companyName)}</Text>
              <Text style={styles.brandTagline}>{pdfSafeText(sender.companyTagline)}</Text>
              <Text style={styles.brandContact}>
                {sender.invoiceEmail}
                {"\n"}
                {pdfSafeText(sender.senderAddress)}
              </Text>
            </View>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.invoiceTitle}>Invoice</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Invoice:</Text>
              <Text style={styles.metaValue}>{props.invoiceNumber}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Issued:</Text>
              <Text style={styles.metaValue}>{formatDate(props.issueDate)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Due:</Text>
              <Text style={styles.metaValue}>{formatDate(props.dueDate)}</Text>
            </View>
            <View style={[styles.statusBadge, getStatusStyle(props.status)]}>
              <Text>
                {(
                  {
                    draft: "DRAFT",
                    sent: "AWAITING PAYMENT",
                    paid: "PAID",
                    overdue: "PAYMENT OVERDUE",
                    cancelled: "CANCELLED",
                  } as Record<string, string>
                )[props.status] ?? props.status.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Bill To */}
        <View style={styles.billToBox}>
          <Text style={styles.billToLabel}>Bill To</Text>
          <Text style={styles.billToName}>
            {pdfSafeText(props.clientCompany || props.clientName)}
          </Text>
          {props.clientCompany &&
            props.clientName &&
            props.clientName !== props.clientCompany && (
              <Text style={styles.billToDetail}>
                {pdfSafeText(props.clientContact || props.clientName)}
              </Text>
            )}
          {props.clientAddress && (
            <Text style={[styles.billToDetail, styles.billToAddress]}>
              {pdfSafeText(props.clientAddress)}
            </Text>
          )}
          {props.clientEmail && (
            <Text style={styles.billToDetail}>{props.clientEmail}</Text>
          )}
          {props.clientPhone && (
            <Text style={styles.billToDetail}>{pdfSafeText(props.clientPhone)}</Text>
          )}
          {props.clientTaxId && (
            <Text style={styles.billToDetail}>
              Reg. / Tax ID: {pdfSafeText(props.clientTaxId)}
            </Text>
          )}
          {props.clientWebsite && (
            <Text style={styles.billToDetail}>{props.clientWebsite}</Text>
          )}
        </View>

        <View style={styles.divider} />

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDesc]}>Description</Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>Qty</Text>
            <Text style={[styles.tableHeaderCell, styles.colPrice]}>Unit Price</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Total</Text>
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
                        {pdfSafeText(rawTitle)}
                      </Text>
                      {rawDetail ? (
                        <Text style={styles.tableCellDetail}>
                          {pdfSafeText(rawDetail)}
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
              <Text style={styles.totalsLabel}>Subtotal</Text>
              <Text style={styles.totalsValue}>
                {formatMoney(props.subtotal, props.currency)}
              </Text>
            </View>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>Tax ({props.taxRate}%)</Text>
              <Text style={styles.totalsValue}>
                {formatMoney(props.taxAmount, props.currency)}
              </Text>
            </View>
            <View style={styles.grandTotalRow}>
              <Text style={styles.grandTotalLabel}>Grand Total</Text>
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
              <Text style={styles.notesLabel}>Notes</Text>
              <Text style={styles.notesText}>{pdfSafeText(props.notes)}</Text>
            </View>
          </View>
        )}

        {/* Payment Instructions + Scannable QR Codes */}
        {showPayment && (
          <View wrap={false}>
            <View style={styles.divider} />
            <View style={styles.payBox}>
              <View style={styles.payHeaderRow}>
                <Text style={styles.payHeading}>Payment Instructions</Text>
                <Text style={styles.payRefBadge}>
                  Reference: Invoice {props.invoiceNumber}
                </Text>
              </View>
              <Text style={styles.payIntro}>
                {pdfSafeText(props.paymentSettings?.instructions) ||
                  "Choose your preferred payment rail below. Always include the invoice number as your payment reference."}
              </Text>

              {channels.length > 0 ? (
                <View style={styles.channelGrid}>
                  {channels
                    .filter((c) => c.kind !== "wechat" || !hasQrs)
                    .map((ch) => (
                      <View key={ch.id} style={styles.channelCard}>
                        <Text style={styles.channelTitle}>
                          {channelPdfLabel(ch)}
                        </Text>
                        {channelPdfLines(ch, props.invoiceNumber).map(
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
                      Account Holder: {pdfSafeText(props.paymentSettings.accountName)}
                    </Text>
                  )}
                  {props.paymentSettings?.bankName && (
                    <Text style={styles.channelLine}>
                      Bank: {pdfSafeText(props.paymentSettings.bankName)}
                    </Text>
                  )}
                  {props.paymentSettings?.accountNumber && (
                    <Text style={styles.channelLine}>
                      Account / IBAN: {props.paymentSettings.accountNumber}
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
                      <Text style={styles.qrTitle}>SEPA EPC QR (EUR)</Text>
                      <Image src={qr.sepa} style={styles.qrImage} />
                      <Text style={styles.qrCaption}>
                        {typeof qr.sepaAmountEur === "number"
                          ? `Pre-filled: ${formatMoney(qr.sepaAmountEur, "EUR")}`
                          : "Scan in EU banking app"}
                      </Text>
                    </View>
                  )}
                  {qr?.wise && (
                    <View style={styles.qrCard}>
                      <Text style={styles.qrTitle}>Wise Instant Pay</Text>
                      <Image src={qr.wise} style={styles.qrImage} />
                      <Text style={styles.qrCaption}>
                        @etiennenicolasba1 (Multi-currency)
                      </Text>
                    </View>
                  )}
                  {qr?.wechat && (
                    <View style={styles.qrCard}>
                      <Text style={styles.qrTitle}>WeChat Pay (CNY)</Text>
                      <Image src={qr.wechat} style={styles.qrImage} />
                      <Text style={styles.qrCaption}>
                        {typeof qr.wechatAmountCny === "number"
                          ? `Scan in WeChat: ${formatMoney(qr.wechatAmountCny, "CNY")}`
                          : "Scan in WeChat (Etia) "}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {props.publicUrl && (
                <View style={styles.onlineLinkRow}>
                  <Text style={styles.onlineLinkText}>
                    Interactive payment page (copy details & switch currency):
                  </Text>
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
          <Text style={styles.footerText}>Thank you for your business!</Text>
          <Text style={styles.footerEmail}>
            {sender.invoiceEmail}  |  space.oookea.com
          </Text>
        </View>
      </Page>
    </Document>
  );
}
