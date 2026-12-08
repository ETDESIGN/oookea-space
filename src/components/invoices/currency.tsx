"use client";

import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useT } from "@/lib/i18n";

/**
 * Multi-currency display for invoices.
 *
 * The invoice keeps its contractual amount and currency. The switcher only
 * changes how it is READ: conversion uses the studio's protected table
 * (highest provider rate + safety margin), so the foreign amount never
 * under-values the invoice.
 */

import { DISPLAY_CURRENCIES, convertAmount, type FxQuote } from "@/lib/currency";

export { DISPLAY_CURRENCIES, convertAmount, type FxQuote };
const STORAGE_KEY = "oookea_display_currency";

export function useFxQuote(token: string): FxQuote {
  return useQuery(api.projects.getQuoteTable, token ? { token } : "skip") as FxQuote;
}

export function useDisplayCurrency(fallback: string) {
  const [currency, setCurrency] = useState<string>(fallback);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (saved) {
      setCurrency(saved);
      setTouched(true);
    }
  }, []);

  useEffect(() => {
    if (!touched) setCurrency(fallback);
  }, [fallback, touched]);

  const update = (next: string) => {
    setCurrency(next);
    setTouched(true);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode — display preference simply doesn't persist */
    }
  };

  return [currency, update] as const;
}

export function CurrencySwitch({
  value,
  onChange,
  className = "",
}: {
  value: string;
  onChange: (currency: string) => void;
  className?: string;
}) {
  const { t } = useT();
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1 ${className}`}
      role="group"
      aria-label={t("invoices.ariaDisplayCurrency")}
    >
      {DISPLAY_CURRENCIES.map((currency) => (
        <button
          key={currency}
          type="button"
          onClick={() => onChange(currency)}
          aria-pressed={value === currency}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
            value === currency
              ? "bg-primary text-white"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          {currency}
        </button>
      ))}
    </div>
  );
}

export function FxNote({ quote, from, to }: { quote: FxQuote; from: string; to: string }) {
  const { t } = useT();
  if (!quote || from === to) return null;
  const margin = Math.round((quote.margin ?? 0) * 100);
  return (
    <p className="text-[11px] leading-relaxed text-muted-foreground">
      {t("invoices.fxNote", { margin, from })}
    </p>
  );
}
