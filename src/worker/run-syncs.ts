// Orchestrates all scheduled and manual D1 sync jobs in isolation.

import type { SiteWorkerEnv } from "../utils/cloudflare-env";
import { recordSyncRun, withSyncLease, type SyncRunResult } from "./lease";
import { syncInkyToD1 } from "./sync-inky";
import { syncPocketCastsToD1 } from "./sync-pocketcasts";
import { syncGitHubProjectsToD1, syncHardcoverToD1 } from "./sync-snapshots";

export type SyncJobName = "pocketcasts" | "inky" | "hardcover" | "github";
export const ALL_SYNC_JOBS: SyncJobName[] = ["pocketcasts", "inky", "hardcover", "github"];

interface JobSpec {
  name: SyncJobName;
  ttlMs: number;
  isConfigured: (env: SiteWorkerEnv) => boolean;
  run: (db: D1Database, env: SiteWorkerEnv) => Promise<string>;
}

const JOBS: Record<SyncJobName, JobSpec> = {
  pocketcasts: {
    name: "pocketcasts",
    ttlMs: 10 * 60_000,
    isConfigured: (env) => Boolean(env.POCKETCASTS_EMAIL && env.POCKETCASTS_PASSWORD),
    run: syncPocketCastsToD1,
  },
  inky: {
    name: "inky",
    ttlMs: 5 * 60_000,
    isConfigured: (env) => Boolean(env.OPENROUTER_API_KEY),
    run: syncInkyToD1,
  },
  hardcover: {
    name: "hardcover",
    ttlMs: 5 * 60_000,
    isConfigured: (env) => Boolean(env.HARDCOVER_API_TOKEN),
    run: syncHardcoverToD1,
  },
  github: {
    name: "github",
    ttlMs: 5 * 60_000,
    isConfigured: (env) => Boolean(env.GITHUB_TOKEN),
    run: syncGitHubProjectsToD1,
  },
};

export async function runSyncJobs(
  env: SiteWorkerEnv,
  jobs: SyncJobName[] = ALL_SYNC_JOBS,
): Promise<SyncRunResult[]> {
  if (!env.DB) {
    throw new Error("D1 binding DB is not configured");
  }
  const db = env.DB;
  const results: SyncRunResult[] = [];

  for (const jobName of jobs) {
    const spec = JOBS[jobName];
    if (!spec) continue;
    if (!spec.isConfigured(env)) {
      const nowIso = new Date().toISOString();
      const skipped: SyncRunResult = {
        job: jobName,
        status: "skipped",
        summary: "Credentials not configured",
        startedAt: nowIso,
        finishedAt: nowIso,
      };
      await recordSyncRun(db, skipped).catch(() => {});
      results.push(skipped);
      continue;
    }
    results.push(await withSyncLease(db, jobName, spec.ttlMs, () => spec.run(db, env)));
  }

  return results;
}
