// Atomic D1 lease locking and sync run logging.
// Replaces Postgres advisory locks for scheduled Worker jobs.

export interface SyncRunResult {
  job: string;
  status: "ok" | "error" | "skipped";
  summary?: string;
  error?: string;
  startedAt: string;
  finishedAt: string;
}

export async function acquireLease(
  db: D1Database,
  name: string,
  owner: string,
  ttlMs: number,
  now = new Date(),
): Promise<boolean> {
  const nowIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + ttlMs).toISOString();
  const row = await db
    .prepare(
      `INSERT INTO sync_leases (name, owner, expires_at) VALUES (?1, ?2, ?3)
       ON CONFLICT (name) DO UPDATE SET owner = excluded.owner, expires_at = excluded.expires_at
       WHERE sync_leases.expires_at <= ?4
       RETURNING owner`,
    )
    .bind(name, owner, expiresIso, nowIso)
    .first<{ owner: string }>();
  return row?.owner === owner;
}

export async function releaseLease(db: D1Database, name: string, owner: string): Promise<void> {
  await db
    .prepare(`DELETE FROM sync_leases WHERE name = ?1 AND owner = ?2`)
    .bind(name, owner)
    .run();
}

export async function recordSyncRun(db: D1Database, run: SyncRunResult): Promise<void> {
  await db
    .prepare(
      `INSERT INTO sync_runs (job, started_at, finished_at, status, summary, error)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    )
    .bind(run.job, run.startedAt, run.finishedAt, run.status, run.summary ?? null, run.error ?? null)
    .run();
  // Keep the latest 100 run records so the table stays bounded.
  await db
    .prepare(
      `DELETE FROM sync_runs WHERE id NOT IN (SELECT id FROM sync_runs ORDER BY id DESC LIMIT 100)`,
    )
    .run();
}

export async function withSyncLease(
  db: D1Database,
  job: string,
  ttlMs: number,
  fn: () => Promise<string>,
): Promise<SyncRunResult> {
  const startedAt = new Date().toISOString();
  const owner = `${job}-${crypto.randomUUID()}`;
  const acquired = await acquireLease(db, job, owner, ttlMs);
  if (!acquired) {
    const result: SyncRunResult = {
      job,
      status: "skipped",
      summary: "Another sync holds the lease",
      startedAt,
      finishedAt: new Date().toISOString(),
    };
    await recordSyncRun(db, result).catch(() => {});
    return result;
  }

  try {
    const summary = await fn();
    const result: SyncRunResult = {
      job,
      status: "ok",
      summary,
      startedAt,
      finishedAt: new Date().toISOString(),
    };
    await recordSyncRun(db, result).catch(() => {});
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const result: SyncRunResult = {
      job,
      status: "error",
      error: message,
      startedAt,
      finishedAt: new Date().toISOString(),
    };
    await recordSyncRun(db, result).catch(() => {});
    return result;
  } finally {
    await releaseLease(db, job, owner).catch(() => {});
  }
}
