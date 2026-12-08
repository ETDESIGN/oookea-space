"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { ProtectedRoute, useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/app-layout";
import { useT } from "@/lib/i18n";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

/**
 * Case study — editorial long-form.
 *
 * Design read: a procurement lead deciding whether this studio can build their
 * site; industrial-editorial; reference: the pace of a printed monograph —
 * one idea per screen, rules instead of boxes, the client's own plant as the
 * only decoration.
 */

type Fact = { value: string; label: string };
type Chapter = { kicker?: string; title: string; body: string };
type Deliverable = { title: string; note?: string };
type GalleryItem = { url: string; label?: string };

type Study = {
  _id: string;
  title: string;
  subtitle?: string;
  summary?: string;
  coverUrl?: string;
  year: number;
  client?: string;
  role?: string;
  stack?: string;
  liveUrl?: string;
  accent?: string;
  facts?: Fact[];
  chapters?: Chapter[];
  deliverables?: Deliverable[];
  gallery?: GalleryItem[];
  outcome?: string;
};

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function BrowserFrame({
  src,
  url,
  alt,
  className = "",
}: {
  src: string;
  url: string;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-border bg-card shadow-[0_24px_60px_-32px_rgba(15,23,42,0.45)] ${className}`}
    >
      <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-3 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F87171]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#4ADE80]" />
        </div>
        <span className="truncate rounded-md bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          {url}
        </span>
      </div>
      <img src={src} alt={alt} className="block aspect-[16/10] w-full object-cover object-top" loading="lazy" />
    </div>
  );
}

function CaseStudyContent({ id }: { id: string }) {
  const { user } = useAuth();
  const { t } = useT();
  const sessionToken =
    typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
  const study = useQuery(
    api.projects.caseStudyById,
    sessionToken ? { token: sessionToken, id: id as Id<"caseStudies"> } : "skip"
  ) as Study | null | undefined;

  if (study === undefined) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="h-6 w-32 animate-pulse rounded bg-muted" />
        <div className="h-16 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-[360px] w-full animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (study === null) {
    return (
      <div className="mx-auto max-w-xl py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">
          {t("casestudies.notFoundTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("casestudies.notFoundBody")}
        </p>
        <Link
          href="/case-studies"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> {t("casestudies.backToAll")}
        </Link>
      </div>
    );
  }

  const accent = study.accent || "#0F75BC";
  const chapters = study.chapters ?? [];
  const facts = study.facts ?? [];
  const deliverables = study.deliverables ?? [];
  const gallery = study.gallery ?? [];
  const [lead, ...rest] = gallery;

  return (
    <article className="mx-auto max-w-5xl">
      {/* ── Hero ───────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <Link
          href="/case-studies"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t("casestudies.backLink")}
        </Link>

        <p
          className="mt-6 text-xs font-semibold uppercase tracking-[0.18em]"
          style={{ color: accent }}
        >
          Case study · {study.year}
        </p>

        <h1 className="mt-3 max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
          {study.title}
        </h1>

        {(study.subtitle || study.summary) && (
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {study.subtitle || study.summary}
          </p>
        )}

        {/* Meta strip */}
        <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-border py-4 sm:grid-cols-[1.3fr_1.5fr_1.3fr_0.6fr]">
          {[
            { k: t("casestudies.metaClient"), v: study.client },
            { k: t("casestudies.metaScope"), v: study.role },
            { k: t("casestudies.metaStack"), v: study.stack },
            { k: t("casestudies.metaYear"), v: String(study.year) },
          ]
            .filter((row) => Boolean(row.v))
            .map((row) => (
              <div key={row.k}>
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {row.k}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{row.v}</dd>
              </div>
            ))}
        </dl>
      </motion.div>

      {/* ── Hero visual ────────────────────────────────────── */}
      {study.coverUrl && (
        <Reveal className="mt-10">
          <BrowserFrame
            src={study.coverUrl}
            url={(study.liveUrl || "https://xfq.fr").replace(/^https?:\/\//, "").replace(/\/$/, "")}
            alt={`${study.client ?? study.title} — homepage`}
          />
        </Reveal>
      )}

      {/* ── Facts rail ─────────────────────────────────────── */}
      {facts.length > 0 && (
        <Reveal className="mt-14">
          <div className="grid grid-cols-2 gap-y-6 border-b border-border pb-6 sm:grid-cols-4 sm:divide-x sm:divide-border">
            {facts.map((f, i) => (
              <div key={f.label} className={i === 0 ? "sm:pr-8" : "sm:px-8"}>
                <p
                  className="font-display text-3xl font-bold tabular-nums leading-none"
                  style={{ color: accent }}
                >
                  {f.value}
                </p>
                <p className="mt-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                  {f.label}
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {/* ── Chapters ───────────────────────────────────────── */}
      <div className="mt-16 space-y-14">
        {chapters.map((ch, i) => (
          <Reveal key={ch.title}>
            <section className="grid gap-6 border-t border-border pt-8 sm:grid-cols-[120px_1fr] sm:gap-10">
              <div>
                <p className="font-display text-xs font-bold tracking-[0.18em] text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </p>
                {ch.kicker && (
                  <p className="mt-1.5 text-[11px] uppercase tracking-wider" style={{ color: accent }}>
                    {ch.kicker}
                  </p>
                )}
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  {ch.title}
                </h2>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-foreground/80 whitespace-pre-line">
                  {ch.body}
                </p>
              </div>
            </section>
          </Reveal>
        ))}
      </div>

      {/* ── Deliverables ledger ────────────────────────────── */}
      {deliverables.length > 0 && (
        <Reveal className="mt-16">
          <div className="flex items-baseline justify-between border-t border-border pt-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t("casestudies.shipped")}
            </h2>
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              {t("casestudies.deliverableCount", { count: deliverables.length })}
            </span>
          </div>
          <ul className="mt-6 divide-y divide-border">
            {deliverables.map((d, i) => (
              <li key={d.title} className="flex items-start gap-4 py-4">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border">
                  <Check className="h-3.5 w-3.5" style={{ color: accent }} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{d.title}</p>
                  {d.note && (
                    <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{d.note}</p>
                  )}
                </div>
                <span className="ml-auto hidden shrink-0 font-display text-xs font-bold tabular-nums text-muted-foreground sm:block">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}

      {/* ── Gallery ────────────────────────────────────────── */}
      {gallery.length > 0 && (
        <div className="mt-16 space-y-5">
          {lead && (
            <Reveal>
              <figure className="overflow-hidden rounded-xl border border-border bg-muted">
                <img
                  src={lead.url}
                  alt={lead.label || study.title}
                  className="block w-full transition-transform duration-700 hover:scale-[1.02]"
                  loading="lazy"
                />
              </figure>
            </Reveal>
          )}
          {rest.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              {rest.map((g) => (
                <Reveal key={g.url}>
                  <figure className="overflow-hidden rounded-xl border border-border bg-muted">
                    <img
                      src={g.url}
                      alt={g.label || study.title}
                      className="block h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </figure>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Outcome ────────────────────────────────────────── */}
      {study.outcome && (
        <Reveal className="mt-16">
          <section className="border-t border-border pt-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t("casestudies.outcomeTitle")}
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-foreground/80 whitespace-pre-line">
              {study.outcome}
            </p>
            {study.liveUrl && (
              <a
                href={study.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: accent }}
              >
                {t("casestudies.visitSite")}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
          </section>
        </Reveal>
      )}

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="mt-20 flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {t("casestudies.footer", { year: study.year })}
        </p>
        <Link
          href="/case-studies"
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {t("casestudies.backToAll")}
        </Link>
      </footer>
    </article>
  );
}

export default function CaseStudyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <ProtectedRoute>
      <AppLayout>
        <CaseStudyContent id={id} />
      </AppLayout>
    </ProtectedRoute>
  );
}
