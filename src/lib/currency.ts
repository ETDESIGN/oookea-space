/**
 * Shared server + client currency helpers (no "use client" directive so
 * Route Handlers and PDF generation can call convertAmount on the server).
 */

export const DISPLAY_CURRENCIES = ["CNY", "USD", "EUR", "HKD"] as const;

export type FxQuote = {
  pairs: Record<string, number>;
  margin: number;
  providers: string[];
  fetchedAt: number;
  stale: boolean;
} | null;

/** Convert with the protected pair table. Returns null when the pair is unknown. */
export function convertAmount(
  amount: number,
  from: string,
  to: string,
  quote: FxQuote
): number | null {
  if (!quote?.pairs) return null;
  if (from === to) return amount;
  const rate = quote.pairs[`${from}>${to}`];
  if (!rate) return null;
  return Math.ceil(amount * rate * 100) / 100;
}
