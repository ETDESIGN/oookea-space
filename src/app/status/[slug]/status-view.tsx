"use client";

import Link from "next/link";
import { CircleCheck, TriangleAlert, CircleX, CircleDashed } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";

// ─── Public client status page UI — /status/:slug ──────────────────
// Client component so the chrome follows the visitor's language;
// data is fetched server-side by page.tsx and passed in as props.

export type StatusPageData = {
  brandName: string;
  logoUrl: string | null;
  accentColor: string | null;
  tagline: string | null;
  overall: "operational" | "degraded" | "outage";
  apps: {
    name: string;
    description: string | null;
    url: string | null;
    status: string;
    statusLabel: string;
    uptime30d: number | null;
    bars: { day: string; color: string; tip: string }[];
    lastMs: number | null;
    lastOk: boolean | null;
    lastPingAt: number | null;
  }[];
  generatedAt: number;
};

const BAR_FILL: Record<string, string> = {
  ok: "#22C55E",
  amber: "#F59E0B",
  red: "#EF4444",
  grey: "#334155",
};

const OVERALL_KEY: Record<string, { key: TKey; cls: string; Icon: typeof CircleCheck }> = {
  operational: { key: "pub.overallOperational", cls: "text-[#22C55E]", Icon: CircleCheck },
  degraded: { key: "pub.overallDegraded", cls: "text-[#F59E0B]", Icon: TriangleAlert },
  outage: { key: "pub.overallOutage", cls: "text-[#EF4444]", Icon: CircleX },
};

export function StatusPageView({ data, slug }: { data: StatusPageData; slug: string }) {
  const { t } = useT();

  const timeAgo = (ts: number | null) => {
    if (!ts) return "";
    const m = Math.floor((Date.now() - ts) / 60_000);
    if (m < 1) return t("pub.justNow");
    if (m < 60) return t("pub.minutesAgo", { n: m });
    const h = Math.floor(m / 60);
    if (h < 24) return t("pub.hoursAgo", { n: h });
    return t("pub.daysAgo", { n: Math.floor(h / 24) });
  };

  const accent = data.accentColor || "#6366F1";
  const overall = OVERALL_KEY[data.overall] ?? OVERALL_KEY.operational;

  return (
    <div className="min-h-screen bg-[#0B1220] px-4 py-10 text-foreground">
      <div className="mx-auto max-w-2xl">
        {/* Brand header */}
        <header className="flex items-center gap-3">
          {data.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.logoUrl} alt="" className="h-9 w-9 rounded-lg object-contain" />
          )}
          <div>
            <h1 className="text-xl font-bold" style={data.accentColor ? { color: accent } : undefined}>
              {data.brandName}
            </h1>
            {data.tagline && <p className="text-xs text-muted-foreground">{data.tagline}</p>}
          </div>
        </header>

        {/* Overall banner */}
        <section
          className="mt-6 flex items-center gap-3 rounded-xl border p-4"
          style={{ borderColor: `${accent}33`, background: `${accent}0d` }}
        >
          <overall.Icon className={`h-5 w-5 ${overall.cls}`} />
          <div>
            <p className={`text-sm font-semibold ${overall.cls}`}>{t(overall.key)}</p>
            <p className="text-xs text-muted-foreground">
              {t("pub.updatedAgo", { time: timeAgo(data.generatedAt) || t("pub.justNow") })}
            </p>
          </div>
        </section>

        {/* Per-app rows */}
        <section className="mt-6 space-y-3">
          {data.apps.map((app) => (
            <div key={app.name} className="rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {app.url ? (
                      <a href={app.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {app.name}
                      </a>
                    ) : (
                      app.name
                    )}
                  </p>
                  {app.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{app.description}</p>
                  )}
                </div>
                <span
                  className={`flex shrink-0 items-center gap-1.5 text-xs font-medium ${
                    app.status === "ok"
                      ? "text-[#22C55E]"
                      : app.status === "issue"
                        ? "text-[#F59E0B]"
                        : app.status === "offline"
                          ? "text-[#EF4444]"
                          : "text-muted-foreground"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      app.status === "ok"
                        ? "bg-[#22C55E]"
                        : app.status === "issue"
                          ? "bg-[#F59E0B]"
                          : app.status === "offline"
                            ? "bg-[#EF4444]"
                            : "bg-[#64748B]"
                    }`}
                  />
                  {app.statusLabel}
                </span>
              </div>

              {/* 30-day bars */}
              <div className="mt-3 flex h-5 items-end gap-[2px]">
                {app.bars.map((b, i) => (
                  <span
                    key={i}
                    title={b.tip}
                    className="h-full flex-1 rounded-[1px] opacity-80 hover:opacity-100"
                    style={{ background: BAR_FILL[b.color] ?? BAR_FILL.grey }}
                  />
                ))}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground/70">
                <span>{t("pub.last30Days")}</span>
                <span>
                  {app.uptime30d !== null
                    ? t("pub.uptime", { pct: app.uptime30d.toFixed(app.uptime30d >= 99 ? 1 : 2) })
                    : t("pub.noData")}
                  {app.lastOk !== null && app.lastPingAt
                    ? ` · ${app.lastOk ? t("pub.msValue", { ms: app.lastMs ?? 0 }) : t("pub.probeFailed")} · ${timeAgo(app.lastPingAt)}`
                    : ""}
                </span>
              </div>
            </div>
          ))}
        </section>

        <footer className="mt-8 text-center text-[11px] text-muted-foreground/50">
          {t("pub.poweredBy")}{" "}
          <Link href="https://space.oookea.com" className="hover:underline">
            Oookea Space Mission Control
          </Link>
        </footer>
      </div>
    </div>
  );
}

/** Not-found state, also client-rendered so it translates. */
export function StatusPageNotFound({ slug }: { slug: string }) {
  const { t } = useT();
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1220] px-4">
      <div className="text-center">
        <CircleDashed className="mx-auto h-8 w-8 text-muted-foreground" />
        <h1 className="mt-3 text-lg font-semibold text-foreground">{t("pub.statusNotFoundTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("pub.statusNotFoundBody", { slug })}</p>
        <Link href="/" className="mt-4 inline-block text-sm text-primary hover:underline">
          {t("pub.backToSpace")}
        </Link>
      </div>
    </div>
  );
}
