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

export const updateInvoiceStatus = m({
  args: { token: v.string(), id: v.id("invoices"), status: v.union(v.literal("draft"), v.literal("sent"), v.literal("paid"), v.literal("overdue"), v.literal("cancelled")) },
  handler: async (ctx, { token, id, status }) => {
    await requireAdmin(ctx, token);
    const invoice = await ctx.db.get(id);
    await ctx.db.patch(id, { status, updatedAt: Date.now() });

    // Notify the client when an invoice is sent or marked paid
    if (invoice && invoice.status !== status && (status === "sent" || status === "paid")) {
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

