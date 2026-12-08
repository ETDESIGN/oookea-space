"use client";

import { useState } from "react";
import { ProtectedRoute, useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/app-layout";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { EmptyState, BrandLoader } from "@/components/studio/illustrations";
import { BrandExtractor } from "@/components/admin/brand-extractor";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Copy,
  Check,
  Type,
  Palette,
  Sparkles,
  ShieldCheck,
  Pencil,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  Layers,
  MessageSquareQuote,
} from "lucide-react";
import { useT } from "@/lib/i18n";

/**
 * Brand Kit — per-client brand source of truth.
 * Editorial presentation: logo system, palette with WCAG contrast,
 * live type specimens, voice, applications, files.
 * Admins get an inline editor for the core fields.
 */

type Color = { name: string; hex: string; usage?: string };
type Font = { role: string; family: string; note?: string };
type TypeStep = { name: string; size: string; weight: string; lineHeight: string; usage?: string };
type LogoVariant = { label: string; url: string; bg?: string; note?: string };
type VoiceTrait = { trait: string; meaning: string };
type Application = { title: string; body: string };
type AssetLink = { label: string; url: string; note?: string };

type Kit = {
  _id: string;
  tagline?: string;
  positioning?: string;
  primaryLogo?: string;
  primaryLogoName?: string;
  monoLogo?: string;
  monoLogoName?: string;
  logoLockupNote?: string;
  logoVariants?: LogoVariant[];
  colors?: Color[];
  fonts?: Font[];
  typeScale?: TypeStep[];
  voiceTraits?: VoiceTrait[];
  dos?: string[];
  donts?: string[];
  applications?: Application[];
  assets?: AssetLink[];
  toneOfVoice?: string;
  usageNotes?: string;
};

/* ── WCAG 2.2 relative luminance + contrast ─────────────────────── */

const INK = "#0B1220";

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const s = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(s.slice(0, 6) || "000000", 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const l1 = luminance(a);
  const l2 = luminance(b);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

function HexChip({ hex, name, usage }: Color) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(hex).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  const onWhite = Math.round(contrast(hex, "#FFFFFF") * 100) / 100;
  const onInk = Math.round(contrast(hex, INK) * 100) / 100;
  return (
    <button
      onClick={copy}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-all hover:-translate-y-0.5 hover:shadow-lg"
      title={t("brandkit.copyHex", { hex })}
    >
      <span className="relative h-20 w-full" style={{ backgroundColor: hex }}>
        {copied && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
            <Check className="h-5 w-5 text-white" />
          </span>
        )}
      </span>
      <span className="flex items-center justify-between px-3 py-2">
        <span className="min-w-0">
          <span className="block truncate text-xs font-semibold text-foreground">{name}</span>
          <span className="block font-mono text-[11px] uppercase text-muted-foreground">{hex}</span>
        </span>
        <Copy className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-foreground" />
      </span>
      <span className="flex flex-wrap gap-1 border-t border-border/60 px-2 py-1.5">
        <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {t("brandkit.contrastOnWhite", { ratio: onWhite.toFixed(2) })}
        </span>
        <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {t("brandkit.contrastOnInk", { ratio: onInk.toFixed(2) })}
        </span>
      </span>
      {usage && (
        <span className="border-t border-border/60 px-3 py-1.5 text-[10px] leading-snug text-muted-foreground">
          {usage}
        </span>
      )}
    </button>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
      <Icon className="h-4 w-4" /> {children}
    </h2>
  );
}

export default function BrandKitPage() {
  const { user } = useAuth();
  const { t } = useT();
  const { success } = useToast();
  const isAdmin = user?.role === "admin";
  const sessionToken = typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
  const kit = useQuery(
    api.projects.getBrandKit,
    sessionToken ? { token: sessionToken } : "skip"
  ) as Kit | null | undefined;

  const upsert = useMutation(api.projects.upsertBrandKit);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Partial<Kit>>({});

  const startEdit = () => {
    setDraft({
      tagline: kit?.tagline ?? "",
      positioning: kit?.positioning ?? "",
      logoLockupNote: kit?.logoLockupNote ?? "",
      colors: kit?.colors ?? [],
      fonts: kit?.fonts ?? [],
      toneOfVoice: kit?.toneOfVoice ?? "",
      usageNotes: kit?.usageNotes ?? "",
    });
    setEditing(true);
  };

  const save = async () => {
    await upsert({
      token: sessionToken,
      tagline: draft.tagline || undefined,
      positioning: draft.positioning || undefined,
      logoLockupNote: draft.logoLockupNote || undefined,
      colors: draft.colors && draft.colors.length ? draft.colors : undefined,
      fonts: draft.fonts && draft.fonts.length ? draft.fonts : undefined,
      toneOfVoice: draft.toneOfVoice || undefined,
      usageNotes: draft.usageNotes || undefined,
    });
    setEditing(false);
    success(t("brandkit.toastSaved"));
  };

  const downloadAll = () => {
    const lines = [
      `BRAND KIT — ${user?.company ?? user?.name ?? ""}`,
      kit?.tagline ? `Tagline: ${kit.tagline}` : "",
      kit?.positioning ? `\nPOSITIONING\n${kit.positioning}` : "",
      "",
      "COLORS",
      ...(kit?.colors ?? []).map((c) => `- ${c.name}: ${c.hex}${c.usage ? ` (${c.usage})` : ""}`),
      "",
      "TYPOGRAPHY",
      ...(kit?.fonts ?? []).map((f) => `- ${f.role}: ${f.family}${f.note ? ` — ${f.note}` : ""}`),
      ...(kit?.typeScale ?? []).map(
        (t) => `- ${t.name}: ${t.size} / ${t.weight} / ${t.lineHeight}${t.usage ? ` — ${t.usage}` : ""}`
      ),
      kit?.logoLockupNote ? `\nLOGO RULES\n${kit.logoLockupNote}` : "",
      (kit?.dos ?? []).length ? `\nDO\n${(kit?.dos ?? []).map((d) => `- ${d}`).join("\n")}` : "",
      (kit?.donts ?? []).length ? `\nDON'T\n${(kit?.donts ?? []).map((d) => `- ${d}`).join("\n")}` : "",
      kit?.toneOfVoice ? `\nTONE OF VOICE\n${kit.toneOfVoice}` : "",
      kit?.usageNotes ? `\nUSAGE NOTES\n${kit.usageNotes}` : "",
    ];
    const blob = new Blob([lines.filter(Boolean).join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "brand-kit.txt";
    a.click();
    URL.revokeObjectURL(a.href);
    success(t("brandkit.toastDownloaded"));
  };

  const logoCards: LogoVariant[] = kit?.logoVariants?.length
    ? kit.logoVariants
    : [
        ...(kit?.primaryLogo
          ? [{ label: kit.primaryLogoName || "Primary", url: kit.primaryLogo, bg: "#FFFFFF", note: undefined }]
          : []),
        ...(kit?.monoLogo
          ? [{ label: kit.monoLogoName || "Mono", url: kit.monoLogo, bg: INK, note: undefined }]
          : []),
      ];

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="space-y-8">
          {/* Specimen typefaces (Inter + JetBrains Mono) for the type specimens below */}
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&family=JetBrains+Mono:wght@400;500&display=swap"
          />

          {isAdmin && <BrandExtractor onSaved={() => window.location.reload()} />}

          {/* Header */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">{t("brandkit.title")}</h1>
              <p className="mt-1.5 text-muted-foreground">
                {kit?.tagline || t("brandkit.taglineFallback")}
              </p>
            </div>
            <div className="flex gap-2">
              {kit && (
                <Button variant="outline" className="gap-2" onClick={downloadAll}>
                  <Download className="h-4 w-4" /> {t("brandkit.referenceSheet")}
                </Button>
              )}
              {isAdmin &&
                (editing ? (
                  <>
                    <Button variant="ghost" onClick={() => setEditing(false)}>
                      {t("shell.common.cancel")}
                    </Button>
                    <Button className="bg-primary text-white hover:bg-primary/90" onClick={save}>
                      {t("brandkit.saveKit")}
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" className="gap-2" onClick={startEdit}>
                    <Pencil className="h-4 w-4" /> {kit ? t("shell.common.edit") : t("brandkit.createKit")}
                  </Button>
                ))}
            </div>
          </div>

          {kit === undefined ? (
            <BrandLoader />
          ) : !kit ? (
            isAdmin ? (
              editing ? (
                <KitEditor draft={draft} setDraft={setDraft} />
              ) : (
                <EmptyState
                  variant="generic"
                  title={t("brandkit.emptyAdminTitle")}
                  body={t("brandkit.emptyAdminBody")}
                />
              )
            ) : (
              <EmptyState
                variant="generic"
                title={t("brandkit.emptyClientTitle")}
                body={t("brandkit.emptyClientBody")}
              />
            )
          ) : (
            <>
              {editing && <KitEditor draft={draft} setDraft={setDraft} />}

              {/* Positioning */}
              {kit.positioning && (
                <section className="space-y-3">
                  <SectionTitle icon={MessageSquareQuote}>{t("brandkit.positioning")}</SectionTitle>
                  <div className="rounded-2xl border border-border bg-card p-6">
                    <p className="text-[15px] leading-relaxed text-foreground">{kit.positioning}</p>
                  </div>
                </section>
              )}

              {/* Logo system */}
              {logoCards.length > 0 && (
                <section className="space-y-3">
                  <SectionTitle icon={ShieldCheck}>{t("brandkit.logoSystem")}</SectionTitle>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {logoCards.map((v) => (
                      <div key={v.label + v.url} className="overflow-hidden rounded-2xl border border-border bg-card">
                        <div
                          className="flex h-32 items-center justify-center p-6"
                          style={{ backgroundColor: v.bg || "#FFFFFF" }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={v.url} alt={v.label} className="max-h-16 max-w-full object-contain" />
                        </div>
                        <div className="space-y-1 border-t border-border px-4 py-3">
                          <p className="text-xs font-semibold text-foreground">{v.label}</p>
                          {v.note && <p className="text-[11px] leading-snug text-muted-foreground">{v.note}</p>}
                          <a
                            href={v.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                          >
                            {t("brandkit.openFile")}{" "}
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                  {kit.logoLockupNote && (
                    <p className="rounded-xl bg-muted px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                      {kit.logoLockupNote}
                    </p>
                  )}
                </section>
              )}

              {/* Palette */}
              {kit.colors && kit.colors.length > 0 && (
                <section className="space-y-3">
                  <SectionTitle icon={Palette}>{t("brandkit.palette")}</SectionTitle>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {kit.colors.map((c) => (
                      <HexChip key={c.name + c.hex} {...c} />
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {t("brandkit.wcagNote", { ink: INK })}
                  </p>
                </section>
              )}

              {/* Typography */}
              {((kit.fonts && kit.fonts.length > 0) || (kit.typeScale && kit.typeScale.length > 0)) && (
                <section className="space-y-3">
                  <SectionTitle icon={Type}>{t("brandkit.typography")}</SectionTitle>
                  {kit.fonts && kit.fonts.length > 0 && (
                    <div className="grid gap-4 sm:grid-cols-3">
                      {kit.fonts.map((f) => (
                        <div key={f.role + f.family} className="rounded-2xl border border-border bg-card p-5">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">{f.role}</p>
                          <p
                            className="mt-1 text-lg font-semibold text-foreground"
                            style={{ fontFamily: `${f.family}, system-ui, sans-serif` }}
                          >
                            {f.family}
                          </p>
                          {f.note && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{f.note}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                  {kit.typeScale && kit.typeScale.length > 0 && (
                    <div className="overflow-hidden rounded-2xl border border-border bg-card">
                      {kit.typeScale.map((t, i) => (
                        <div
                          key={t.name}
                          className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between ${
                            i > 0 ? "border-t border-border/60" : ""
                          }`}
                        >
                          <p
                            className="min-w-0 truncate text-foreground"
                            style={{ fontSize: t.size, fontWeight: Number(t.weight) || 400, lineHeight: t.lineHeight }}
                            title={`${t.name} — ${t.size}`}
                          >
                            {t.name}
                          </p>
                          <p className="shrink-0 font-mono text-[11px] text-muted-foreground">
                            {t.size} · {t.weight} · {t.lineHeight}
                            {t.usage ? ` — ${t.usage}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Voice */}
              {(kit.voiceTraits?.length || kit.toneOfVoice || kit.dos?.length || kit.donts?.length) && (
                <section className="space-y-3">
                  <SectionTitle icon={Sparkles}>{t("brandkit.voiceTone")}</SectionTitle>
                  {kit.voiceTraits && kit.voiceTraits.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {kit.voiceTraits.map((v) => (
                        <div key={v.trait} className="rounded-2xl border border-border bg-card p-4">
                          <p className="text-sm font-semibold text-foreground">{v.trait}</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{v.meaning}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {kit.toneOfVoice && (
                    <p className="whitespace-pre-wrap rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-foreground">
                      {kit.toneOfVoice}
                    </p>
                  )}
                  {((kit.dos?.length ?? 0) > 0 || (kit.donts?.length ?? 0) > 0) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {kit.dos && kit.dos.length > 0 && (
                        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-5">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            {t("brandkit.do")}
                          </p>
                          <ul className="mt-2 space-y-1.5">
                            {kit.dos.map((d) => (
                              <li key={d} className="flex gap-2 text-xs leading-relaxed text-foreground">
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> {d}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {kit.donts && kit.donts.length > 0 && (
                        <div className="rounded-2xl border border-red-500/25 bg-red-500/[0.04] p-5">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
                            {t("brandkit.dont")}
                          </p>
                          <ul className="mt-2 space-y-1.5">
                            {kit.donts.map((d) => (
                              <li key={d} className="flex gap-2 text-xs leading-relaxed text-foreground">
                                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" /> {d}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* Applications */}
              {kit.applications && kit.applications.length > 0 && (
                <section className="space-y-3">
                  <SectionTitle icon={Layers}>{t("brandkit.applications")}</SectionTitle>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {kit.applications.map((a) => (
                      <div key={a.title} className="rounded-2xl border border-border bg-card p-5">
                        <p className="text-sm font-semibold text-foreground">{a.title}</p>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{a.body}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Assets */}
              {kit.assets && kit.assets.length > 0 && (
                <section className="space-y-3">
                  <SectionTitle icon={Download}>{t("brandkit.files")}</SectionTitle>
                  <div className="overflow-hidden rounded-2xl border border-border bg-card">
                    {kit.assets.map((a, i) => (
                      <a
                        key={a.label + a.url}
                        href={a.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/50 ${
                          i > 0 ? "border-t border-border/60" : ""
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-foreground">{a.label}</span>
                          {a.note && <span className="block truncate text-[11px] text-muted-foreground">{a.note}</span>}
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {/* Usage notes */}
              {kit.usageNotes && (
                <section className="space-y-3">
                  <SectionTitle icon={ShieldCheck}>{t("brandkit.usageNotes")}</SectionTitle>
                  <p className="whitespace-pre-wrap rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-foreground">
                    {kit.usageNotes}
                  </p>
                </section>
              )}
            </>
          )}
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}

/* ── Admin inline editor (core fields) ─────────────────────────── */

function KitEditor({ draft, setDraft }: { draft: Partial<Kit>; setDraft: (d: Partial<Kit>) => void }) {
  const { t } = useT();
  const setColor = (i: number, patch: Partial<Color>) => {
    const colors = [...(draft.colors ?? [])];
    colors[i] = { ...colors[i], ...patch };
    setDraft({ ...draft, colors });
  };
  const setFont = (i: number, patch: Partial<Font>) => {
    const fonts = [...(draft.fonts ?? [])];
    fonts[i] = { ...fonts[i], ...patch };
    setDraft({ ...draft, fonts });
  };

  return (
    <div className="space-y-6 rounded-2xl border border-primary/25 bg-primary/[0.03] p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t("brandkit.editorTitle")}</p>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">{t("brandkit.tagline")}</label>
        <Input
          value={draft.tagline ?? ""}
          onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
          placeholder={t("brandkit.phTagline")}
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">{t("brandkit.positioning")}</label>
        <Textarea
          rows={3}
          value={draft.positioning ?? ""}
          onChange={(e) => setDraft({ ...draft, positioning: e.target.value })}
          placeholder={t("brandkit.phPositioning")}
        />
      </div>

      {/* Colors editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-foreground">{t("brandkit.colors")}</label>
          <button
            className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            onClick={() =>
              setDraft({ ...draft, colors: [...(draft.colors ?? []), { name: t("brandkit.newColor"), hex: "#6366F1" }] })
            }
          >
            <Plus className="h-3 w-3" /> {t("brandkit.addColor")}
          </button>
        </div>
        {(draft.colors ?? []).map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="color"
              value={c.hex}
              onChange={(e) => setColor(i, { hex: e.target.value })}
              className="h-9 w-10 cursor-pointer rounded-md border border-border bg-transparent"
            />
            <Input value={c.name} onChange={(e) => setColor(i, { name: e.target.value })} className="h-9" placeholder={t("brandkit.phColorName")} />
            <Input
              value={c.usage ?? ""}
              onChange={(e) => setColor(i, { usage: e.target.value })}
              className="h-9"
              placeholder="Usage (optional)"
            />
            <button
              className="rounded-md p-2 text-muted-foreground hover:text-red-500"
              onClick={() => setDraft({ ...draft, colors: draft.colors!.filter((_, x) => x !== i) })}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Fonts editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-foreground">{t("brandkit.typography")}</label>
          <button
            className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            onClick={() => setDraft({ ...draft, fonts: [...(draft.fonts ?? []), { role: t("brandkit.defaultRole"), family: t("brandkit.defaultFamily") }] })}
          >
            <Plus className="h-3 w-3" /> {t("brandkit.addFont")}
          </button>
        </div>
        {(draft.fonts ?? []).map((f, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input value={f.role} onChange={(e) => setFont(i, { role: e.target.value })} className="h-9 w-24" placeholder={t("brandkit.phRole")} />
            <Input value={f.family} onChange={(e) => setFont(i, { family: e.target.value })} className="h-9" placeholder={t("brandkit.phFamily")} />
            <Input value={f.note ?? ""} onChange={(e) => setFont(i, { note: e.target.value })} className="h-9" placeholder={t("brandkit.phNote")} />
            <button
              className="rounded-md p-2 text-muted-foreground hover:text-red-500"
              onClick={() => setDraft({ ...draft, fonts: draft.fonts!.filter((_, x) => x !== i) })}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">{t("brandkit.toneOfVoice")}</label>
        <Textarea
          rows={3}
          value={draft.toneOfVoice ?? ""}
          onChange={(e) => setDraft({ ...draft, toneOfVoice: e.target.value })}
          placeholder={t("brandkit.phTone")}
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">{t("brandkit.logoRules")}</label>
        <Textarea
          rows={2}
          value={draft.logoLockupNote ?? ""}
          onChange={(e) => setDraft({ ...draft, logoLockupNote: e.target.value })}
          placeholder={t("brandkit.phLogoRules")}
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">{t("brandkit.generalUsageNotes")}</label>
        <Textarea
          rows={2}
          value={draft.usageNotes ?? ""}
          onChange={(e) => setDraft({ ...draft, usageNotes: e.target.value })}
          placeholder={t("brandkit.phDosDonts")}
        />
      </div>
    </div>
  );
}
