"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Calendar, ArrowRight } from "lucide-react";
import type { Project, ProjectStatus } from "@/types";
import { useT, type TKey } from "@/lib/i18n";

const statusConfig: Record<ProjectStatus, { labelKey: TKey; color: string }> = {
  active: { labelKey: "shell.common.active", color: "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/20" },
  completed: { labelKey: "shell.common.completed", color: "bg-primary/10 text-primary border-primary/20" },
  "on-hold": { labelKey: "projects.onHold", color: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/20" },
  draft: { labelKey: "shell.common.draft", color: "bg-[#94A3B8]/10 text-muted-foreground border-muted-foreground/20" },
};

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const { t, formatDate } = useT();
  const config = statusConfig[project.status];

  return (
    <Link href={`/projects/${project.slug}`}>
      <Card className="group cursor-pointer border-border bg-card shadow-sm transition-all hover:shadow-lg hover:border-primary/30 hover:-translate-y-0.5 pt-0">
        {/* Thumbnail */}
        <div className="relative h-44 overflow-hidden rounded-t-xl bg-gradient-to-br from-primary/20 via-secondary/10 to-accent">
          {project.thumbnail ? (
            <img
              src={project.thumbnail}
              alt={project.title}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="text-5xl opacity-30">🎨</span>
            </div>
          )}
          {/* Status Badge */}
          <Badge
            className={cn(
              "absolute right-3 top-3 border text-xs font-medium",
              config.color
            )}
          >
            {t(config.labelKey)}
          </Badge>
        </div>

        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                {project.title}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {project.category}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
          </div>

          {/* Progress */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{t("projects.progress")}</span>
              <span className="font-medium text-foreground">
                {project.progress}%
              </span>
            </div>
            <Progress
              value={project.progress}
              className="h-2 bg-muted"
            />
          </div>

          {/* Date */}
          <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {project.deadline
                ? t("projects.dueBy", { date: formatDate(project.deadline) })
                : t("projects.tbd")}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
