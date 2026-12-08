import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import nodemailer from "nodemailer";
import { renderToBuffer } from "@react-pdf/renderer";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { InvoicePDFDocument } from "@/lib/invoice-pdf-doc";
import { buildInvoiceEmail } from "@/lib/invoice-email";
import {
  generateInvoicePdfQrSet,
  resolveSender,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";
import type { FxQuote } from "@/components/invoices/currency";

export const runtime = "nodejs";

/**
 * POST /api/invoices/send
 * Body: { token, invoiceId, to?, cc?, subject?, customMessage?, previewOnly?, markSent? }
 * Auth: Admin session token validated server-side via Convex getInvoiceForEmail.
 */
export async function POST(req: NextRequest) {
  const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL || "";
  if (!CONVEX_URL) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const {
      token,
      invoiceId,
      to: toOverride,
      cc: ccOverride,
      subject: subjectOverride,
      customMessage,
      previewOnly = false,
      markSent = true,
      isTest = false,
    } = body as {
      token?: string;
      invoiceId?: string;
      to?: string;
      cc?: string;
      subject?: string;
      customMessage?: string;
      previewOnly?: boolean;
      markSent?: boolean;
      isTest?: boolean;
    };

    if (!token || !invoiceId) {
      return NextResponse.json({ error: "Missing token or invoiceId" }, { status: 400 });
    }

    const convex = new ConvexHttpClient(CONVEX_URL);

    // Admin-validated fetch of invoice + client + paymentSettings + fx
    const bundle = await convex.query(api.invoices.getInvoiceForEmail, {
      token,
      id: invoiceId as Id<"invoices">,
    });
    if (!bundle) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const { invoice, client, paymentSettings, fx } = bundle;
    const sender = resolveSender(paymentSettings as PaymentSettingsDoc | null);
    const to = (toOverride || client?.email || "").trim();
    const rawCc = (ccOverride !== undefined ? ccOverride : sender.ccEmail || "").trim();
    const cc = rawCc.toLowerCase() === to.toLowerCase() ? "" : rawCc;

    // Ensure shareToken exists (real token on send, or existing / preview placeholder)
    let shareToken = invoice.shareToken;
    if (!shareToken && !previewOnly) {
      shareToken = await convex.mutation(api.invoices.ensureInvoiceShareToken, {
        token,
        id: invoice._id,
      });
    }

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      req.nextUrl.origin ||
      "https://space.oookea.com"
    ).replace(/\/+$/, "");
    const publicUrl = `${appUrl}/i/${shareToken || "preview-token"}`;
    const portalUrl = `${appUrl}/invoices/${invoice._id}`;

    const built = buildInvoiceEmail({
      invoice: {
        _id: invoice._id,
        number: invoice.number,
        status: invoice.status,
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        items: invoice.items,
        subtotal: invoice.subtotal,
        taxRate: invoice.taxRate,
        taxAmount: invoice.taxAmount,
        total: invoice.total,
        currency: invoice.currency,
        notes: invoice.notes,
      },
      client,
      paymentSettings: paymentSettings as PaymentSettingsDoc | null,
      fx: fx as FxQuote,
      publicUrl,
      portalUrl,
      customMessage,
    });

    const finalSubject = (subjectOverride || built.subject).trim();

    if (previewOnly) {
      return NextResponse.json({
        ok: true,
        preview: true,
        to,
        cc,
        from: `Dereck — ${sender.companyName} <${sender.contactEmail}>`,
        subject: finalSubject,
        publicUrl,
        portalUrl,
        html: built.html,
        text: built.text,
        attachmentFilename: `${invoice.number}.pdf`,
        smtpConfigured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS),
      });
    }

    if (!to) {
      return NextResponse.json(
        { error: "Recipient email is required" },
        { status: 400 }
      );
    }

    const smtpHost = process.env.SMTP_HOST || "smtp.purelymail.com";
    const smtpPort = Number(process.env.SMTP_PORT || "465");
    const smtpUser = process.env.SMTP_USER || "";
    const smtpPass = process.env.SMTP_PASS || "";
    const smtpFrom =
      process.env.SMTP_FROM || `Dereck — ${sender.companyName} <${sender.contactEmail}>`;

    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        {
          error:
            "SMTP credentials are not configured on this deployment (set SMTP_USER and SMTP_PASS).",
        },
        { status: 500 }
      );
    }

    // Generate scannable QR codes + PDF buffer matching the client download
    const qrCodes = await generateInvoicePdfQrSet({
      settings: paymentSettings as PaymentSettingsDoc | null,
      invoiceNumber: invoice.number,
      invoiceCurrency: invoice.currency,
      invoiceTotal: invoice.total,
      fx: fx as FxQuote,
    });

    const effectiveStatus =
      markSent && invoice.status === "draft" ? "sent" : invoice.status;

    const pdfElement = React.createElement(InvoicePDFDocument, {
      invoiceNumber: invoice.number,
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      status: effectiveStatus,
      clientName: client?.name || "Client",
      clientEmail: client?.email || to,
      clientCompany: client?.company,
      clientContact: client?.contactName,
      clientAddress: client?.billingAddress,
      clientPhone: client?.phone,
      clientTaxId: client?.taxId,
      clientWebsite: client?.website,
      items: invoice.items,
      subtotal: invoice.subtotal,
      taxRate: invoice.taxRate,
      taxAmount: invoice.taxAmount,
      total: invoice.total,
      currency: invoice.currency,
      notes: invoice.notes,
      paymentSettings: paymentSettings as PaymentSettingsDoc | null,
      qrCodes,
      publicUrl,
    });

    const pdfBuffer = await renderToBuffer(pdfElement as any);

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const info = await transporter.sendMail({
      from: smtpFrom,
      to,
      cc: cc || undefined,
      replyTo: sender.contactEmail,
      subject: finalSubject,
      text: built.text,
      html: built.html,
      attachments: [
        {
          filename: `${invoice.number}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    if (isTest) {
      return NextResponse.json({
        ok: true,
        test: true,
        messageId: info.messageId,
        to,
        cc: cc || null,
        subject: finalSubject,
        publicUrl,
        status: invoice.status,
        emailedAt: null,
      });
    }

    // Record email metadata + promote draft -> sent in Convex
    const recorded = await convex.mutation(api.invoices.recordInvoiceEmailed, {
      token,
      id: invoice._id,
      to,
      markSent,
    });

    return NextResponse.json({
      ok: true,
      messageId: info.messageId,
      to,
      cc: cc || null,
      subject: finalSubject,
      publicUrl,
      status: recorded.status,
      emailedAt: recorded.emailedAt,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to send invoice email";
    const status = msg.includes("FORBIDDEN") || msg.includes("Admin") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
