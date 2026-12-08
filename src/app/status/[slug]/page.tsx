// ─── Public client status page — /status/:slug ─────────────────────
// Server wrapper: fetches probe data server-side (no-auth, honest) and
// hands it to the client view, whose chrome follows the visitor's language.

export const dynamic = "force-dynamic";

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL || "https://quiet-kudu-739.convex.cloud";

import { StatusPageView, StatusPageNotFound, type StatusPageData } from "./status-view";

async function getPage(slug: string): Promise<StatusPageData | null> {
  try {
    const res = await fetch(`${CONVEX_URL}/api/query`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        path: "publicStatus:getPage",
        args: { slug },
        format: "json",
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.value ?? null) as StatusPageData | null;
  } catch {
    return null;
  }
}

export default async function PublicStatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPage(slug);

  if (!data) {
    return <StatusPageNotFound slug={slug} />;
  }

  return <StatusPageView data={data} slug={slug} />;
}
