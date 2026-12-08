import { v } from "convex/values";
import { query as q, mutation as m, internalMutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { requireUser, requireAdmin, scopeClientId } from "./auth";
// ─── Invoices ───────────────────────────────────────────────────

export const listInvoices = q({
  args: {
    token: v.string(),
    clientId: v.optional(v.id("users")),
    status: v.optional(v.union(v.literal("draft"), v.literal("sent"), v.literal("paid"), v.literal("overdue"), v.literal("cancelled"))),
  },
  handler: async (ctx, { token, clientId, status }) => {
    const user = await requireUser(ctx, token);
    const scope = scopeClientId(user, clientId);
    let results;
    if (scope.clientId) {
      results = await ctx.db
        .query("invoices")
        .withIndex("by_client", (q) => q.eq("clientId", scope.clientId!))
        .order("desc")
        .collect();
    } else {
      results = await ctx.db.query("invoices").order("desc").collect();
    }
    // Drafts are internal working copies — never visible to a client, even by
    // asking for the draft status explicitly.
    if (user.role !== "admin") {
      results = results.filter((inv) => inv.status !== "draft");
    }
    if (status) {
      results = results.filter((inv) => inv.status === status);
    }
    return results;
  },
});

export const getInvoice = q({
  args: { token: v.string(), id: v.id("invoices") },
  handler: async (ctx, { token, id }) => {
    const user = await requireUser(ctx, token);
    const invoice = await ctx.db.get(id);
    if (!invoice) return null;
    if (user.role !== "admin") {
      // A client may only open their own invoice, and never a draft.
      if (invoice.clientId !== user._id) return null;
      if (invoice.status === "draft") return null;
    }
    return invoice;
  },
});

function genShareToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const createInvoice = m({
  args: {
    token: v.string(),
    number: v.string(),
    clientId: v.id("users"),
    projectId: v.optional(v.id("projects")),
    issueDate: v.string(),
    dueDate: v.string(),
    items: v.array(
      v.object({
        description: v.string(),
        quantity: v.number(),
        unitPrice: v.number(),
        total: v.number(),
      })
    ),
    subtotal: v.number(),
    taxRate: v.number(),
    taxAmount: v.number(),
    total: v.number(),
    currency: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args_) => {
    await requireAdmin(ctx, args_.token);
    const { token: _t, ...args } = args_;
    const now = Date.now();
    return await ctx.db.insert("invoices", {
      ...args,
      status: "draft",
      currency: args.currency || "USD",
      shareToken: genShareToken(),
      createdAt: now,
      updatedAt: now,
    });
  },
});

/** Flip sent→overdue for invoices past their due date (daily cron). */
export const sweepOverdue = internalMutation({
  args: {},
  handler: async (ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    const sent = await ctx.db
      .query("invoices")
      .withIndex("by_status", (r) => r.eq("status", "sent"))
      .collect();
    let flipped = 0;
    for (const inv of sent) {
      if (inv.dueDate < today) {
        await ctx.db.patch(inv._id, { status: "overdue", updatedAt: Date.now() });
        flipped++;
      }
    }
    return { flipped };
  },
});

/** Admin: edit an invoice in place (amounts, currency, dates, notes). */
export const updateInvoice = m({
  args: {
    token: v.string(),
    id: v.id("invoices"),
    number: v.optional(v.string()),
    projectId: v.optional(v.id("projects")),
    issueDate: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    items: v.optional(
      v.array(
        v.object({
          description: v.string(),
          quantity: v.number(),
          unitPrice: v.number(),
          total: v.number(),
        })
      )
    ),
    subtotal: v.optional(v.number()),
    taxRate: v.optional(v.number()),
    taxAmount: v.optional(v.number()),
    total: v.optional(v.number()),
    currency: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, { token, id, ...fields }) => {
    await requireAdmin(ctx, token);
    const invoice = await ctx.db.get(id);
    if (!invoice) throw new Error("Invoice not found");
    const updates = Object.fromEntries(Object.entries(fields).filter(([, val]) => val !== undefined));
    await ctx.db.patch(id, { ...updates, updatedAt: Date.now() });
    return true;
  },
});

/** Admin: permanently delete an invoice (e.g. a draft that will never be sent). */
export const deleteInvoice = m({
  args: { token: v.string(), id: v.id("invoices") },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    const invoice = await ctx.db.get(id);
    if (!invoice) throw new Error("Invoice not found");
    await ctx.db.delete(id);
    return true;
  },
});

export const updateInvoiceStatus = m({
  args: { token: v.string(), id: v.id("invoices"), status: v.union(v.literal("draft"), v.literal("sent"), v.literal("paid"), v.literal("overdue"), v.literal("cancelled")) },
  handler: async (ctx, { token, id, status }) => {
    await requireAdmin(ctx, token);
    const invoice = await ctx.db.get(id);
    await ctx.db.patch(id, { status, updatedAt: Date.now() });

    // Client pings are OFF during the invoicing debug phase (E, Dec 2026).
    // This app sends NO email at all — there is no SMTP/Resend integration —
    // but we also suppress the in-app notification so drafting invoices stays
    // invisible to clients until invoicing is signed off. Set to true to
    // restore "new invoice" / "marked paid" pings.
    const NOTIFY_INVOICE_EVENTS = false;
    if (
      NOTIFY_INVOICE_EVENTS &&
      invoice &&
      invoice.status !== status &&
      (status === "sent" || status === "paid")
    ) {
      await ctx.db.insert("notifications", {
        userId: invoice.clientId,
        type: "invoice",
        title:
          status === "sent"
            ? `New invoice ${invoice.number}`
            : `Invoice ${invoice.number} marked as paid`,
        body:
          status === "sent"
            ? `Amount due: ${invoice.total.toLocaleString()} ${invoice.currency}. Due ${invoice.dueDate}.`
            : "Thank you — payment confirmed.",
        link: `/invoices/${id}`,
        read: false,
        createdAt: Date.now(),
      });
    }
  },
});

/** Admin: ensure an invoice has an unguessable public share token and return it. */
export const ensureInvoiceShareToken = m({
  args: { token: v.string(), id: v.id("invoices") },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    const invoice = await ctx.db.get(id);
    if (!invoice) throw new Error("Invoice not found");
    if (invoice.shareToken) return invoice.shareToken;
    const shareToken = genShareToken();
    await ctx.db.patch(id, { shareToken, updatedAt: Date.now() });
    return shareToken;
  },
});

/** Admin: record that an invoice email was sent (optionally moving draft -> sent). */
export const recordInvoiceEmailed = m({
  args: {
    token: v.string(),
    id: v.id("invoices"),
    to: v.string(),
    markSent: v.optional(v.boolean()),
  },
  handler: async (ctx, { token, id, to, markSent }) => {
    await requireAdmin(ctx, token);
    const invoice = await ctx.db.get(id);
    if (!invoice) throw new Error("Invoice not found");
    const now = Date.now();
    const shareToken = invoice.shareToken || genShareToken();
    const nextStatus =
      markSent && invoice.status === "draft" ? "sent" : invoice.status;
    await ctx.db.patch(id, {
      shareToken,
      status: nextStatus,
      emailedAt: now,
      emailedTo: to,
      updatedAt: now,
    });
    return { shareToken, status: nextStatus, emailedAt: now };
  },
});

/** Admin: fetch invoice + client + paymentSettings + fx for email composition & API validation. */
export const getInvoiceForEmail = q({
  args: { token: v.string(), id: v.id("invoices") },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    const invoice = await ctx.db.get(id);
    if (!invoice) return null;
    const client = await ctx.db.get(invoice.clientId);
    const paymentSettings = (await ctx.db.query("paymentSettings").first()) ?? null;
    const fxSnap = await ctx.db.query("fxRates").order("desc").first();
    return {
      invoice,
      client: client
        ? {
            _id: client._id,
            name: client.name,
            email: client.email,
            company: client.company,
            contactName: client.contactName,
            billingAddress: client.billingAddress,
            phone: client.phone,
            taxId: client.taxId,
            website: client.website,
          }
        : null,
      paymentSettings,
      fx: fxSnap
        ? {
            pairs: fxSnap.pairs as Record<string, number>,
            margin: fxSnap.margin,
            providers: fxSnap.providers,
            fetchedAt: fxSnap.fetchedAt,
            stale: Date.now() - fxSnap.fetchedAt > 12 * 60 * 60 * 1000,
          }
        : null,
    };
  },
});

/**
 * Public hosted invoice link (/i/[token]) — Stripe/Xero pattern.
 * The unguessable 128-bit shareToken is the capability. Never exposes drafts
 * or private client account fields.
 */
export const getPublicInvoice = q({
  args: { shareToken: v.string() },
  handler: async (ctx, { shareToken }) => {
    if (!shareToken || shareToken.length < 16) return null;
    const invoice = await ctx.db
      .query("invoices")
      .withIndex("by_share_token", (q) => q.eq("shareToken", shareToken))
      .first();
    if (!invoice || invoice.status === "draft") return null;
    const client = await ctx.db.get(invoice.clientId);
    const paymentSettings = (await ctx.db.query("paymentSettings").first()) ?? null;
    const fxSnap = await ctx.db.query("fxRates").order("desc").first();
    return {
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
      client: client
        ? {
            name: client.name,
            email: client.email,
            company: client.company,
            contactName: client.contactName,
            billingAddress: client.billingAddress,
            phone: client.phone,
            website: client.website,
          }
        : null,
      paymentSettings,
      fx: fxSnap
        ? {
            pairs: fxSnap.pairs as Record<string, number>,
            margin: fxSnap.margin,
            providers: fxSnap.providers,
            fetchedAt: fxSnap.fetchedAt,
            stale: Date.now() - fxSnap.fetchedAt > 12 * 60 * 60 * 1000,
          }
        : null,
    };
  },
});

