"use client";

import Link from "next/link";
import { ProtectedRoute, useAuth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/app-layout";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { EmptyState } from "@/components/studio/illustrations";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { OookeaMark } from "@/components/brand/oookea-mark";

/**
 * Case Studies — editorial archive of completed work.
 * The first entry is treated as a feature: wider frame, larger type.
 */

type CaseStudy = {
  _id: string;
  title: string;
  summary?: string;
  subtitle?: string;
  coverUrl?: string;
  year: number;
  tags?: string[];
  client?: string;
};

export default function CaseStudiesPage() {
  const sessionToken =
    typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
  const studies = useQuery(
    api.projects.caseStudies,
    sessionToken ? { token: sessionToken } : "skip"
  ) as CaseStudy[] | undefined;

  const list = studies ?? [];

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="space-y-10">
          <header>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Case Studies
            </h1>
            <p className="mt-1.5 max-w-2xl text-muted-foreground">
              Completed work, documented — the brief, the decisions, and what shipped.
            </p>
          </header>

          {studies === undefined ? (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="h-72 animate-pulse rounded-2xl bg-muted" />
              <div className="h-72 animate-pulse rounded-2xl bg-muted" />
            </div>
          ) : list.length === 0 ? (
            <EmptyState
              variant="projects"
              title="No case studies yet"
              body="When a project is completed, the studio can publish it here — a documented story of the work."
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {list.map((cs, i) => {
                const feature = i === 0;
                return (
                  <motion.div
                    key={cs._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06, duration: 0.5 }}
                    className={feature ? "md:col-span-2" : undefined}
                  >
                    <Link
                      href={`/case-studies/${cs._id}`}
                      className="group grid h-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
                    >
                      <div
                        className={`relative overflow-hidden bg-gradient-to-br from-primary/25 via-secondary/15 to-accent ${
                          feature ? "h-64 sm:h-80" : "h-48"
                        }`}
                      >
                        {cs.coverUrl ? (
                          <img
                            src={cs.coverUrl}
                            alt={cs.title}
                            className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <OookeaMark className="h-24 w-auto text-white/15" />
                          </div>
                        )}
                        <span className="absolute left-4 top-4 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground backdrop-blur">
                          {cs.year}
                        </span>
                      </div>
                      <div className={`p-5 ${feature ? "sm:p-7" : ""}`}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            {cs.client && (
                              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                                {cs.client}
                              </p>
                            )}
                            <h2
                              className={`mt-1.5 font-display font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary ${
                                feature ? "text-2xl sm:text-3xl" : "text-lg"
                              }`}
                            >
                              {cs.title}
                            </h2>
                            {(cs.subtitle || cs.summary) && (
                              <p
                                className={`mt-2 line-clamp-2 leading-relaxed text-muted-foreground ${
                                  feature ? "text-base" : "text-sm"
                                }`}
                              >
                                {cs.subtitle || cs.summary}
                              </p>
                            )}
                          </div>
                          <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}
