// Cloudflare Worker snapshot syncs (Hardcover reading + GitHub public project stats -> D1).

import archiveRecords from "../data/projects-archive.json";
import projectsSnapshot from "../data/projects.json";
import type { SiteWorkerEnv } from "../utils/cloudflare-env";
import { fetchHardcoverFromApi } from "../utils/hardcover";
import { fetchLiveData, serializeLiveData, type Snapshot } from "../utils/projects";

/**
 * Derive public owner/repo targets strictly from non-private snapshot keys.
 * Private projects are stored under `private:<slug>` and NEVER sent to GitHub.
 */
export function publicRepoTargets(snapshot: Snapshot): string[] {
  return Object.keys(snapshot.repos ?? {}).filter(
    (key) => !key.startsWith("private:") && /^[^/\s]+\/[^/\s]+$/.test(key),
  );
}

export async function syncHardcoverToD1(db: D1Database, env: SiteWorkerEnv): Promise<string> {
  if (!env.HARDCOVER_API_TOKEN) {
    throw new Error("HARDCOVER_API_TOKEN not configured");
  }
  const data = await fetchHardcoverFromApi(env.HARDCOVER_API_TOKEN);
  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO snapshots (key, payload, updated_at) VALUES ('hardcover', ?1, ?2)
       ON CONFLICT (key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .bind(JSON.stringify(data), nowIso)
    .run();
  return `${data.currentlyReading.length} reading, ${data.recentlyRead.length} read`;
}

export async function syncGitHubProjectsToD1(db: D1Database, env: SiteWorkerEnv): Promise<string> {
  if (!env.GITHUB_TOKEN) {
    throw new Error("GITHUB_TOKEN not configured");
  }
  const snapshot = projectsSnapshot as Snapshot;
  const publicRepos = publicRepoTargets(snapshot);
  const archiveRepos = (archiveRecords as { repo: string }[]).map((r) => r.repo);
  const live = await fetchLiveData(publicRepos, archiveRepos, {
    snapshot,
    token: env.GITHUB_TOKEN,
    requireLive: true,
  });
  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO snapshots (key, payload, updated_at) VALUES ('github_projects', ?1, ?2)
       ON CONFLICT (key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .bind(JSON.stringify(serializeLiveData(live)), nowIso)
    .run();
  return `${live.repos.size} repos, ${live.archive.size} archive`;
}
