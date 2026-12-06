import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// One-time migration helper: exports Pocket Casts & Inky history from the homelab Postgres
// database into idempotent SQL statements that `wrangler d1 execute nheer --remote --file` can apply.
//
// Usage:
//   DATABASE_URL=postgres://... node scripts/export-postgres-to-d1.mjs scratch/d1-history.sql
//   npx wrangler d1 execute nheer --remote --file scratch/d1-history.sql

function sqlVal(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Invalid numeric value: ${value}`);
    return String(Math.round(value));
  }
  if (value instanceof Date) return `'${value.toISOString().replace(/'/g, "''")}'`;
  return `'${String(value).replace(/'/g, "''")}'`;
}

function isoDate(value) {
  if (!value) return null;
  const s = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`Invalid date: ${value}`);
  return s;
}

export function buildMigrationSql(dump) {
  const lines = ['-- Exported from homelab Postgres for Cloudflare D1 (idempotent upserts)'];

  for (const r of dump.listeningStats ?? []) {
    lines.push(
      `INSERT INTO listening_stats (date, time_listened, time_silence_removal, time_skipping, time_intro_skipping, time_variable_speed, created_at) ` +
        `VALUES (${sqlVal(isoDate(r.date))}, ${sqlVal(Number(r.time_listened))}, ${sqlVal(Number(r.time_silence_removal ?? 0))}, ` +
        `${sqlVal(Number(r.time_skipping ?? 0))}, ${sqlVal(Number(r.time_intro_skipping ?? 0))}, ${sqlVal(Number(r.time_variable_speed ?? 0))}, ${sqlVal(r.created_at ?? new Date().toISOString())}) ` +
        `ON CONFLICT(date) DO UPDATE SET time_listened=excluded.time_listened, time_silence_removal=excluded.time_silence_removal, ` +
        `time_skipping=excluded.time_skipping, time_intro_skipping=excluded.time_intro_skipping, time_variable_speed=excluded.time_variable_speed;`,
    );
  }

  for (const r of dump.dailyStats ?? []) {
    lines.push(
      `INSERT INTO daily_stats (date, time_listened, episodes_started, episodes_completed, synced_at) ` +
        `VALUES (${sqlVal(isoDate(r.date))}, ${sqlVal(Number(r.time_listened ?? 0))}, ${sqlVal(Number(r.episodes_started ?? 0))}, ` +
        `${sqlVal(Number(r.episodes_completed ?? 0))}, ${sqlVal(r.synced_at ?? new Date().toISOString())}) ` +
        `ON CONFLICT(date) DO UPDATE SET time_listened=excluded.time_listened, episodes_started=excluded.episodes_started, ` +
        `episodes_completed=excluded.episodes_completed, synced_at=excluded.synced_at;`,
    );
  }

  for (const r of dump.podcasts ?? []) {
    lines.push(
      `INSERT INTO podcasts (uuid, title, author, description, image_url, url, slug, category, folder, is_subscribed, created_at, updated_at) ` +
        `VALUES (${sqlVal(r.uuid)}, ${sqlVal(r.title)}, ${sqlVal(r.author)}, ${sqlVal(r.description)}, ${sqlVal(r.image_url)}, ${sqlVal(r.url)}, ` +
        `${sqlVal(r.slug)}, ${sqlVal(r.category)}, ${sqlVal(r.folder)}, ${sqlVal(Boolean(r.is_subscribed))}, ` +
        `${sqlVal(r.created_at ?? new Date().toISOString())}, ${sqlVal(r.updated_at ?? new Date().toISOString())}) ` +
        `ON CONFLICT(uuid) DO UPDATE SET title=excluded.title, author=excluded.author, description=COALESCE(podcasts.description, excluded.description), ` +
        `image_url=excluded.image_url, url=excluded.url, slug=COALESCE(podcasts.slug, excluded.slug), category=COALESCE(excluded.category, podcasts.category), ` +
        `is_subscribed=excluded.is_subscribed, updated_at=excluded.updated_at;`,
    );
  }

  for (const r of dump.episodes ?? []) {
    lines.push(
      `INSERT INTO episodes (uuid, podcast_uuid, title, slug, duration, played_up_to, published_at, first_seen_at, completed, starred, completed_at, last_played_at, created_at) ` +
        `VALUES (${sqlVal(r.uuid)}, ${sqlVal(r.podcast_uuid)}, ${sqlVal(r.title)}, ${sqlVal(r.slug)}, ${sqlVal(Number(r.duration ?? 0))}, ` +
        `${sqlVal(Number(r.played_up_to ?? 0))}, ${sqlVal(r.published_at)}, ${sqlVal(isoDate(r.first_seen_at) ?? isoDate(r.created_at) ?? '2026-01-01')}, ` +
        `${sqlVal(Boolean(r.completed))}, ${sqlVal(Boolean(r.starred))}, ${sqlVal(r.completed_at)}, ${sqlVal(r.last_played_at)}, ${sqlVal(r.created_at ?? new Date().toISOString())}) ` +
        `ON CONFLICT(uuid) DO UPDATE SET played_up_to=MAX(episodes.played_up_to, excluded.played_up_to), completed=excluded.completed, ` +
        `starred=excluded.starred, completed_at=COALESCE(episodes.completed_at, excluded.completed_at), last_played_at=COALESCE(excluded.last_played_at, episodes.last_played_at);`,
    );
  }

  for (const r of dump.episodeHistory ?? []) {
    lines.push(
      `INSERT INTO episode_history (episode_uuid, date, played_up_to, delta_seconds, completed, synced_at) ` +
        `VALUES (${sqlVal(r.episode_uuid)}, ${sqlVal(isoDate(r.date))}, ${sqlVal(Number(r.played_up_to ?? 0))}, ` +
        `${sqlVal(Number(r.delta_seconds ?? 0))}, ${sqlVal(Boolean(r.completed))}, ${sqlVal(r.synced_at ?? new Date().toISOString())}) ` +
        `ON CONFLICT(episode_uuid, date) DO UPDATE SET played_up_to=MAX(episode_history.played_up_to, excluded.played_up_to), ` +
        `delta_seconds=MAX(episode_history.delta_seconds, excluded.delta_seconds), completed=excluded.completed, synced_at=excluded.synced_at;`,
    );
  }

  for (const r of dump.inkyComments ?? []) {
    lines.push(
      `INSERT INTO inky_comments (comment, source_type, source_title, source_url, is_active, used_count, created_at) ` +
        `VALUES (${sqlVal(r.comment)}, ${sqlVal(r.source_type)}, ${sqlVal(r.source_title)}, ${sqlVal(r.source_url)}, ` +
        `${sqlVal(r.is_active !== false)}, ${sqlVal(Number(r.used_count ?? 0))}, ${sqlVal(r.created_at ?? new Date().toISOString())}) ` +
        `ON CONFLICT(source_url) DO NOTHING;`,
    );
  }

  return `${lines.join('\n')}\n`;
}

async function main() {
  const outputPath = process.argv[2];
  if (!outputPath) throw new Error('Usage: node scripts/export-postgres-to-d1.mjs <output.sql>');
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Set DATABASE_URL to the homelab Postgres connection string');

  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 10000 });
  await client.connect();
  try {
    const [listeningStats, dailyStats, podcasts, episodes, episodeHistory, inkyComments] = await Promise.all([
      client.query('SELECT date::text AS date, time_listened, time_silence_removal, time_skipping, time_intro_skipping, time_variable_speed, created_at FROM listening_stats ORDER BY date ASC'),
      client.query('SELECT date::text AS date, time_listened, episodes_started, episodes_completed, synced_at FROM daily_stats ORDER BY date ASC'),
      client.query('SELECT uuid, title, author, description, image_url, url, slug, category, folder, is_subscribed, created_at, updated_at FROM podcasts ORDER BY uuid ASC'),
      client.query('SELECT uuid, podcast_uuid, title, slug, duration, played_up_to, published_at, first_seen_at::text AS first_seen_at, completed, starred, completed_at, last_played_at, created_at FROM episodes ORDER BY uuid ASC'),
      client.query('SELECT episode_uuid, date::text AS date, played_up_to, delta_seconds, completed, synced_at FROM episode_history ORDER BY date ASC, episode_uuid ASC'),
      client.query('SELECT comment, source_type, source_title, source_url, is_active, used_count, created_at FROM inky_comments WHERE is_active = true ORDER BY id ASC'),
    ]);

    const sql = buildMigrationSql({
      listeningStats: listeningStats.rows,
      dailyStats: dailyStats.rows,
      podcasts: podcasts.rows,
      episodes: episodes.rows,
      episodeHistory: episodeHistory.rows,
      inkyComments: inkyComments.rows,
    });
    writeFileSync(outputPath, sql, 'utf8');
    console.log(
      `Exported ${listeningStats.rows.length} listening_stats, ${dailyStats.rows.length} daily_stats, ` +
        `${podcasts.rows.length} podcasts, ${episodes.rows.length} episodes, ${episodeHistory.rows.length} episode_history, ` +
        `${inkyComments.rows.length} inky_comments to ${outputPath}`,
    );
  } finally {
    await client.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
