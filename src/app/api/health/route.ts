import { connection } from "next/server";

import { createPublicClient } from "@/lib/supabase/public";

/**
 * Liveness + database reachability check for uptime monitors and deploy verification.
 * Uses the anonymous role and reads only public catalogue data. Never returns error details.
 */
export async function GET() {
  await connection(); // always evaluate at request time, never prerender

  const startedAt = Date.now();
  let database: "ok" | "unavailable" = "unavailable";
  try {
    const { error } = await createPublicClient()
      .from("service_categories")
      .select("id", { count: "exact", head: true });
    database = error ? "unavailable" : "ok";
  } catch {
    database = "unavailable";
  }

  const healthy = database === "ok";
  return Response.json(
    {
      status: healthy ? "ok" : "degraded",
      database,
      latencyMs: Date.now() - startedAt,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      time: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
