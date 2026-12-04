import { v } from "convex/values";
import { action, internalAction, internalMutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireUser } from "./auth";

/**
 * FX quote layer — multi-currency invoicing.
 *
 * Invoices keep their contractual amount in their own currency. This module
 * provides the *display* rates the portal uses when someone wants to read an
 * invoice in another currency. Two rules protect the studio's money:
 *
 *  1. "Highest rate": when several providers quote the same pair, we keep the
 *     one that yields the most target-currency per unit — never the mid-market
 *     bargain of the day.
 *  2. Safety margin: a fixed FX spread is added on top (bank/wallet conversion
 *     is never free), so converting back can't come out short.
 *
 * Snapshot is refreshed every 6 h by a cron; reading is a plain query, so the
 * UI never blocks on an external call.
 */

const CURRENCIES = ["USD", "EUR", "CNY", "HKD"] as const;
const BASE = "USD";
const MARGIN = 0.03; // 3% FX safety margin
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

const SOURCES = [
  { name: "open.er-api", url: "https://open.er-api.com/v6/latest/USD" },
  { name: "frankfurter", url: "https://api.frankfurter.app/latest?from=USD&to=EUR,CNY,HKD" },
];

async function fetchTable(url: string): Promise<Record<string, number>> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`fx-fetch-${res.status}`);
  const body = (await res.json()) as { rates?: Record<string, number> };
  const table = body.rates ?? (body as unknown as Record<string, number>);
  const out: Record<string, number> = { USD: 1 };
  for (const c of CURRENCIES) {
    if (typeof table[c] === "number" && table[c] > 0) out[c] = table[c];
  }
  return out;
}

/** Highest provider rate per directed pair, plus the safety margin. */
export function buildPairs(tables: Record<string, number>[]): Record<string, number> {
  const pairs: Record<string, number> = {};
  for (const from of CURRENCIES) {
    for (const to of CURRENCIES) {
      const key = `${from}>${to}`;
      if (from === to) {
        pairs[key] = 1;
        continue;
      }
      const candidates = tables
        .map((t) => (t[to] && t[from] ? t[to] / t[from] : NaN))
        .filter((r) => Number.isFinite(r) && r > 0);
      if (!candidates.length) continue;
      const highest = Math.max(...candidates);
      // round UP to 6 decimals so the margin can never be rounded away
      pairs[key] = Math.ceil(highest * (1 + MARGIN) * 1e6) / 1e6;
    }
  }
  return pairs;
}

export const storeSnapshot = internalMutation({
  args: { pairs: v.any(), providers: v.array(v.string()), margin: v.number() },
  handler: async (ctx, { pairs, providers, margin }) => {
    const previous = await ctx.db.query("fxRates").collect();
    for (const row of previous) await ctx.db.delete(row._id);
    await ctx.db.insert("fxRates", { base: BASE, pairs, providers, margin, fetchedAt: Date.now() });
    return true;
  },
});

export const refreshRatesInternal = internalAction({
  args: {},
  returns: v.object({ ok: v.boolean(), providers: v.array(v.string()), fetchedAt: v.number() }),
  handler: async (ctx): Promise<{ ok: boolean; providers: string[]; fetchedAt: number }> => {
    const tables: Record<string, number>[] = [];
    const used: string[] = [];
    for (const source of SOURCES) {
      try {
        tables.push(await fetchTable(source.url));
        used.push(source.name);
      } catch {
        // ignore, try next
      }
    }
    if (!used.length) return { ok: false, providers: [], fetchedAt: 0 };
    const pairs = buildPairs(tables);
    await ctx.runMutation(internal.fx.storeSnapshot, { pairs, providers: used, margin: MARGIN });
    return { ok: true, providers: used, fetchedAt: Date.now() };
  },
});

/** Manual refresh (admin) — used to seed the first snapshot and to force a quote. */
export const refreshRatesAdmin = action({
  args: { token: v.string() },
  returns: v.object({ ok: v.boolean(), providers: v.array(v.string()), fetchedAt: v.number() }),
  handler: async (ctx, { token }): Promise<{ ok: boolean; providers: string[]; fetchedAt: number }> => {
    const admin = await ctx.runQuery(internal.integrations.validateAdminInternal, { token });
    if (!admin.ok) throw new Error("FORBIDDEN");
    return await ctx.runAction(internal.fx.refreshRatesInternal, {});
  },
});

/** Display rates for the portal (any signed-in user). */
export const getQuoteTable = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token);
    const snap = await ctx.db.query("fxRates").order("desc").first();
    if (!snap) return null;
    return {
      base: snap.base,
      pairs: snap.pairs as Record<string, number>,
      margin: snap.margin,
      providers: snap.providers,
      fetchedAt: snap.fetchedAt,
      stale: Date.now() - snap.fetchedAt > MAX_AGE_MS,
      currencies: CURRENCIES,
    };
  },
});

