export const prerender = false;

import { getD1, getRuntimeFlag } from "../utils/cloudflare-env";
import { fetchPodcastData } from "../utils/database";

export async function GET() {
  const testData = (await getRuntimeFlag("SITE_TEST_DATA")) === "true";
  const draftPreview = (await getRuntimeFlag("PREVIEW_DRAFTS")) === "true";
  const data = await fetchPodcastData();

  let syncs: Record<string, { status: string; finishedAt: string | null; summary: string | null; error: string | null }> = {};
  let snapshots: Record<string, string> = {};

  if (!testData) {
    const db = await getD1();
    if (db) {
      try {
        const [runsRes, snapsRes] = await db.batch([
          db.prepare(
            `SELECT job, status, finished_at, summary, error
             FROM sync_runs
             WHERE id IN (SELECT MAX(id) FROM sync_runs GROUP BY job)`,
          ),
          db.prepare(`SELECT key, updated_at FROM snapshots`),
        ]);
        for (const row of (runsRes.results ?? []) as Array<{
          job: string;
          status: string;
          finished_at: string | null;
          summary: string | null;
          error: string | null;
        }>) {
          syncs[row.job] = {
            status: row.status,
            finishedAt: row.finished_at,
            summary: row.summary,
            error: row.error,
          };
        }
        for (const row of (snapsRes.results ?? []) as Array<{ key: string; updated_at: string }>) {
          snapshots[row.key] = row.updated_at;
        }
      } catch {
        // Leave syncs/snapshots empty if migrations have not been applied yet.
      }
    }
  }

  const report = {
    source: testData ? "fixture" : data?.stats ? "live" : "unavailable",
    snapshot: data?.stats?.date ?? null,
    checkedAt: new Date().toISOString(),
    draftPreview,
    snapshots,
    syncs,
  };

  return new Response(JSON.stringify(report), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}
