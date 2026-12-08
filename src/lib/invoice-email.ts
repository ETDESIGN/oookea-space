import {
  formatMoney,
  getAmountInCurrency,
  getEnabledChannels,
  resolveSender,
  type PaymentChannel,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";
import type { FxQuote } from "@/lib/currency";

export interface BuildInvoiceEmailInput {
  invoice: {
    _id: string;
    number: string;
    status: string;
    issueDate: string;
    dueDate: string;
    items: { description: string; quantity: number; unitPrice: number; total: number }[];
    subtotal: number;
    taxRate: number;
    taxAmount: number;
    total: number;
    currency: string;
    notes?: string;
  };
  client: {
    name: string;
    email?: string;
    company?: string;
    contactName?: string;
  } | null;
  paymentSettings: PaymentSettingsDoc | null;
  fx: FxQuote;
  publicUrl: string;
  portalUrl: string;
  customMessage?: string;
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(d: string): string {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function channelEmailBlock(
  ch: PaymentChannel,
  invoiceNumber: string,
  invoiceTotal: number,
  invoiceCurrency: string,
  fx: FxQuote
): { html: string; text: string } {
  const targetCur =
    ch.kind === "sepa"
      ? "EUR"
      : ch.kind === "china_bank" || ch.kind === "wechat"
      ? "CNY"
      : ch.currencies.includes(invoiceCurrency.toUpperCase())
      ? invoiceCurrency.toUpperCase()
      : ch.currencies[0] || invoiceCurrency;

  const amt = getAmountInCurrency(invoiceTotal, invoiceCurrency, targetCur, fx);
  const amtLabel =
    amt !== null
      ? `${targetCur !== invoiceCurrency.toUpperCase() ? "≈ " : ""}${formatMoney(amt, targetCur)}`
      : formatMoney(invoiceTotal, invoiceCurrency);

  const rows: { k: string; v: string }[] = [];
  if (ch.accountName) rows.push({ k: "Account Holder", v: ch.accountName });
  if (ch.bankName) {
    rows.push({
      k: "Bank",
      v: ch.bankCode ? `${ch.bankName} (Code ${ch.bankCode})` : ch.bankName,
    });
  }
  if (ch.branchName) rows.push({ k: "Branch", v: ch.branchName });
  if (ch.accountNumber) {
    rows.push({
      k: ch.kind === "sepa" ? "IBAN" : ch.kind === "china_bank" ? "Card / Account" : "Account No.",
      v: ch.accountNumber,
    });
  }
  if (ch.swiftBic) rows.push({ k: "SWIFT / BIC", v: ch.swiftBic });
  if (ch.branchCode) rows.push({ k: "Branch Code", v: ch.branchCode });
  if (ch.cnapsCode) rows.push({ k: "CNAPS", v: ch.cnapsCode });
  if (ch.payHandle) {
    rows.push({
      k: ch.kind === "wechat" ? "WeChat Pay" : "Wisetag",
      v: ch.payHandle,
    });
  }

  const wiseBtn =
    ch.kind === "wise" && ch.payUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-collapse:separate;"><tr><td align="center" valign="middle" bgcolor="#4338CA" class="cta-cell" style="background-color:#4338CA;border-radius:6px;"><a href="${esc(ch.payUrl)}" class="cta-btn" style="display:inline-block;padding:8px 14px;background-color:#4338CA;font-size:12px;font-weight:700;line-height:1.2;color:#FFFFFF !important;text-decoration:none !important;border-radius:6px;white-space:nowrap;"><span style="color:#FFFFFF !important;text-decoration:none !important;"><font color="#FFFFFF">Pay with Wise &rarr;</font></span></a></td></tr></table>`
      : "";

  const qrHint =
    ch.kind === "sepa"
      ? "SEPA EPC QR code (auto-fills IBAN, EUR amount &amp; reference) is on the hosted invoice page and attached PDF."
      : ch.kind === "wechat"
      ? "WeChat Pay QR code is on the hosted invoice page and attached PDF."
      : "";

  const html = `
    <div class="email-subcard" style="border:1px solid #E2E8F0;border-radius:8px;padding:12px 14px;margin-bottom:10px;background-color:#FFFFFF;">
      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        <tr>
          <td class="text-primary" style="font-size:13px;font-weight:700;color:#0F172A;">${esc(ch.title)}</td>
          <td align="right" class="text-accent" style="font-size:12px;font-weight:700;color:#4F46E5;white-space:nowrap;">${esc(amtLabel)}</td>
        </tr>
      </table>
      ${
        rows.length > 0
          ? `<div class="text-body" style="margin-top:6px;font-size:12px;line-height:1.55;color:#475569;">${rows
              .map(
                (r) =>
                  `<div><span class="text-muted" style="color:#64748B;">${esc(r.k)}:</span> <span class="text-primary" style="color:#0F172A;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${esc(r.v)}</span></div>`
              )
              .join("")}</div>`
          : ""
      }
      ${wiseBtn}
      ${qrHint ? `<div class="text-muted" style="margin-top:6px;font-size:11px;color:#64748B;">${qrHint}</div>` : ""}
    </div>`;

  const textLines = [`- ${ch.title} (${amtLabel})`];
  for (const r of rows) textLines.push(`  ${r.k}: ${r.v}`);
  if (ch.payUrl) textLines.push(`  Pay Link: ${ch.payUrl}`);
  textLines.push(`  Reference: Invoice ${invoiceNumber}`);
  return { html, text: textLines.join("\n") };
}

export function buildInvoiceEmail(input: BuildInvoiceEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const { invoice, client, paymentSettings, fx, publicUrl, portalUrl, customMessage } = input;
  const sender = resolveSender(paymentSettings);
  const recipientName = client?.contactName || client?.name || client?.company || "there";
  const formattedTotal = formatMoney(invoice.total, invoice.currency);
  const subject = `Invoice ${invoice.number} from ${sender.companyName} (${formattedTotal} — due ${fmtDate(invoice.dueDate)})`;

  const channels = getEnabledChannels(paymentSettings);
  const channelBlocks = channels.map((ch) =>
    channelEmailBlock(ch, invoice.number, invoice.total, invoice.currency, fx)
  );

  const itemsHtml = invoice.items
    .map(
      (item) => `
      <tr class="email-row">
        <td class="text-primary" style="padding:10px 12px;background-color:#FFFFFF;border-bottom:1px solid #E2E8F0;font-size:13px;color:#0F172A;">${esc(item.description)}</td>
        <td align="center" class="text-body" style="padding:10px 8px;background-color:#FFFFFF;border-bottom:1px solid #E2E8F0;font-size:13px;color:#475569;">${item.quantity}</td>
        <td align="right" class="text-primary" style="padding:10px 12px;background-color:#FFFFFF;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:600;color:#0F172A;white-space:nowrap;">${esc(formatMoney(item.total, invoice.currency))}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${esc(subject)}</title>
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    a.cta-btn, a.cta-btn:link, a.cta-btn:visited, a.cta-btn:hover, a.cta-btn:active,
    a.cta-btn span, a.cta-btn font {
      color: #FFFFFF !important;
      text-decoration: none !important;
    }
    @media (prefers-color-scheme: dark) {
      body, .email-bg { background-color: #0B1120 !important; color: #F8FAFC !important; }
      .email-card { background-color: #111827 !important; border-color: #1F2937 !important; }
      .email-header { background-color: #0F172A !important; border-bottom: 1px solid #1E293B !important; }
      .email-surface { background-color: #1E293B !important; border-color: #334155 !important; }
      .email-subcard { background-color: #0F172A !important; border-color: #334155 !important; }
      .email-table { background-color: #111827 !important; border-color: #334155 !important; }
      .email-thead, .email-thead th { background-color: #1E293B !important; border-color: #334155 !important; color: #CBD5E1 !important; }
      .email-row, .email-row td { background-color: #111827 !important; border-color: #1F2937 !important; }
      a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
      .email-card a:not(.cta-btn):not(.btn-outline) { color: #93C5FD !important; }
      .text-primary { color: #F8FAFC !important; }
      .text-body { color: #CBD5E1 !important; }
      .text-muted { color: #94A3B8 !important; }
      .text-accent { color: #818CF8 !important; }
      .border-top-subtle { border-top-color: #334155 !important; }
      .email-footer { background-color: #0F172A !important; border-top-color: #1F2937 !important; color: #94A3B8 !important; }
      .email-footer a { color: #818CF8 !important; }
      .btn-outline { background-color: #1E293B !important; border-color: #475569 !important; color: #F8FAFC !important; }
      .cta-cell, a.cta-btn { background-color: #4F46E5 !important; }
      a.cta-btn, a.cta-btn span, a.cta-btn font { color: #FFFFFF !important; }
    }
  </style>
</head>
<body class="email-bg" style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="email-bg" style="background-color:#F1F5F9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="email-card" style="max-width:620px;background-color:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E2E8F0;">
          <!-- Dark Atelier Header -->
          <tr>
            <td class="email-header" style="background-color:#0F172A;padding:24px 28px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <div style="display:inline-block;background-color:#6366F1;color:#FFFFFF;font-weight:700;font-size:15px;width:32px;height:32px;line-height:32px;text-align:center;border-radius:8px;vertical-align:middle;">O</div>
                    <span style="margin-left:10px;font-size:17px;font-weight:700;color:#FFFFFF;vertical-align:middle;">${esc(sender.companyName)}</span>
                    <span style="margin-left:6px;font-size:12px;color:#CBD5E1;vertical-align:middle;">${esc(sender.companyTagline)}</span>
                  </td>
                  <td align="right" style="font-size:12px;color:#CBD5E1;">
                    Invoice <strong style="color:#FFFFFF;">${esc(invoice.number)}</strong>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="email-card" style="background-color:#FFFFFF;padding:28px;">
              <p class="text-primary" style="margin:0 0 12px;font-size:15px;font-weight:600;color:#0F172A;">Hi ${esc(recipientName)},</p>
              <p class="text-body" style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
                ${
                  customMessage && customMessage.trim()
                    ? esc(customMessage.trim()).replace(/\n/g, "<br />")
                    : `Please find attached invoice <strong class="text-primary" style="color:#0F172A;">${esc(invoice.number)}</strong> (PDF copy) for <strong class="text-primary" style="color:#0F172A;">${esc(formattedTotal)}</strong>, due <strong class="text-primary" style="color:#0F172A;">${esc(fmtDate(invoice.dueDate))}</strong>.`
                }
              </p>

              <!-- Highlight Box + Primary CTA -->
              <div class="email-surface" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:18px 20px;margin-bottom:22px;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <div class="text-muted" style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;">Amount Due</div>
                      <div class="text-primary" style="font-size:26px;font-weight:800;color:#0F172A;margin-top:2px;">${esc(formattedTotal)}</div>
                      <div class="text-muted" style="font-size:12px;color:#64748B;margin-top:4px;">Issued ${esc(fmtDate(invoice.issueDate))} &middot; Due ${esc(fmtDate(invoice.dueDate))}</div>
                    </td>
                    <td align="right" valign="middle">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right" style="border-collapse:separate;">
                        <tr>
                          <td align="center" valign="middle" bgcolor="#4338CA" class="cta-cell" style="background-color:#4338CA;border-radius:8px;">
                            <a href="${esc(publicUrl)}" class="cta-btn" style="display:inline-block;padding:13px 22px;background-color:#4338CA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;line-height:1.2;color:#FFFFFF !important;text-decoration:none !important;border-radius:8px;white-space:nowrap;">
                              <span style="color:#FFFFFF !important;text-decoration:none !important;"><font color="#FFFFFF">View &amp; Pay Invoice &rarr;</font></span>
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
                <div class="text-muted" style="margin-top:10px;font-size:11px;color:#64748B;">
                  Opens directly with no login required &mdash; switch currency (EUR / HKD / USD / CNY), scan QR codes, copy bank details, or download the PDF.
                </div>
              </div>

              <!-- Line Items -->
              <table width="100%" cellpadding="0" cellspacing="0" class="email-table" style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;border-collapse:separate;border-spacing:0;overflow:hidden;margin-bottom:20px;">
                <thead>
                  <tr class="email-thead" style="background-color:#F8FAFC;">
                    <th align="left" style="padding:9px 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#64748B;border-bottom:1px solid #E2E8F0;">Description</th>
                    <th align="center" style="padding:9px 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#64748B;border-bottom:1px solid #E2E8F0;">Qty</th>
                    <th align="right" style="padding:9px 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#64748B;border-bottom:1px solid #E2E8F0;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>

              <!-- Totals -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr>
                  <td width="55%"></td>
                  <td width="45%">
                    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
                      <tr>
                        <td class="text-muted" style="padding:3px 0;color:#64748B;">Subtotal</td>
                        <td align="right" class="text-primary" style="padding:3px 0;font-weight:600;color:#0F172A;">${esc(formatMoney(invoice.subtotal, invoice.currency))}</td>
                      </tr>
                      <tr>
                        <td class="text-muted" style="padding:3px 0;color:#64748B;">Tax (${invoice.taxRate}%)</td>
                        <td align="right" class="text-primary" style="padding:3px 0;font-weight:600;color:#0F172A;">${esc(formatMoney(invoice.taxAmount, invoice.currency))}</td>
                      </tr>
                      <tr>
                        <td class="text-primary border-top-subtle" style="padding:8px 0 0;border-top:1px solid #E2E8F0;font-size:14px;font-weight:700;color:#0F172A;">Total</td>
                        <td align="right" class="text-accent border-top-subtle" style="padding:8px 0 0;border-top:1px solid #E2E8F0;font-size:15px;font-weight:800;color:#4F46E5;">${esc(formattedTotal)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              ${
                channelBlocks.length > 0
                  ? `<!-- Ways to Pay -->
              <div class="email-surface" style="background-color:#F8FAFC;border:1px solid #C7D2FE;border-radius:10px;padding:16px 18px;margin-bottom:22px;">
                <div class="text-primary" style="font-size:14px;font-weight:700;color:#0F172A;margin-bottom:4px;">How to Pay</div>
                <div class="text-body" style="font-size:12px;color:#475569;margin-bottom:12px;">
                  Choose your preferred region / rail below and include reference <strong class="text-primary" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#0F172A;">Invoice ${esc(invoice.number)}</strong>.
                </div>
                ${channelBlocks.map((b) => b.html).join("")}
              </div>`
                  : ""
              }

              <!-- Portal Link -->
              <div class="email-subcard" style="text-align:center;padding:14px 16px;border:1px solid #E2E8F0;border-radius:10px;background-color:#FFFFFF;">
                <div class="text-muted" style="font-size:12px;color:#64748B;margin-bottom:8px;">
                  Want to review your projects, deliverables, files, and full invoice history?
                </div>
                <a href="${esc(portalUrl)}" class="btn-outline" style="display:inline-block;border:1px solid #CBD5E1;color:#0F172A;text-decoration:none;font-size:13px;font-weight:600;padding:8px 16px;border-radius:7px;">Open my Oookea Space</a>
              </div>

              <p class="text-body" style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#475569;">
                Once you&apos;ve sent payment, simply reply to this email and we&apos;ll mark the invoice paid right away.<br /><br />
                Best regards,<br />
                <strong class="text-primary" style="color:#0F172A;">Dereck</strong><br />
                <span class="text-muted" style="color:#64748B;font-size:12px;">${esc(sender.companyName)} &mdash; ${esc(sender.companyTagline)}</span>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="email-footer" style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:16px 28px;text-align:center;font-size:11px;color:#64748B;line-height:1.5;">
              ${esc(sender.companyName)} &mdash; ${esc(sender.companyTagline)}<br />
              ${esc(sender.senderAddress).replace(/\n/g, " &middot; ")}<br />
              ${esc(sender.contactEmail)} &middot; <a href="https://space.oookea.com" class="text-accent" style="color:#4F46E5;text-decoration:none;">space.oookea.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `Hi ${recipientName},`,
    "",
    customMessage?.trim() ||
      `Please find attached invoice ${invoice.number} (PDF copy) for ${formattedTotal}, due ${fmtDate(invoice.dueDate)}.`,
    "",
    `View & Pay Online (no login required): ${publicUrl}`,
    `Open your Oookea Space: ${portalUrl}`,
    "",
    `Invoice: ${invoice.number}`,
    `Issued: ${fmtDate(invoice.issueDate)}`,
    `Due: ${fmtDate(invoice.dueDate)}`,
    `Total: ${formattedTotal}`,
    "",
    ...invoice.items.map(
      (it) => `  * ${it.description} (x${it.quantity}): ${formatMoney(it.total, invoice.currency)}`
    ),
    "",
    ...(channelBlocks.length > 0
      ? [`How to Pay (Reference: Invoice ${invoice.number}):`, ...channelBlocks.map((b) => b.text), ""]
      : []),
    `Once paid, reply to ${sender.contactEmail} and we will mark the invoice paid.`,
    "",
    `Best regards,`,
    `Dereck`,
    `${sender.companyName} — ${sender.companyTagline}`,
    sender.senderAddress.replace(/\n/g, ", "),
  ].join("\n");

  return { subject, html, text };
}
