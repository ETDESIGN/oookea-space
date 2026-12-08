"use client";

import Link from "next/link";
import { StudioIllustration } from "@/components/studio/illustrations";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="studio-noise flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-4 text-center">
      <StudioIllustration variant="404" />
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          {t("shell.notfound.title")}
        </h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {t("shell.notfound.body")}
        </p>
      </div>
      <div className="flex gap-3">
        <Link href="/dashboard">
          <Button className="bg-primary text-white hover:bg-primary/90">{t("shell.notfound.backToDashboard")}</Button>
        </Link>
        <Link href="/projects">
          <Button variant="outline">{t("shell.notfound.viewProjects")}</Button>
        </Link>
      </div>
    </div>
  );
}
