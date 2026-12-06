// Cloudflare Worker Inky news/humor -> D1 sync job.

import type { SiteWorkerEnv } from "../utils/cloudflare-env";
import {
  DEFAULT_INKY_MODEL,
  fetchDevOpsCom,
  fetchHackerNews,
  fetchTheNewStack,
  generateGeneralComments,
  generateNewsComments,
} from "../utils/inky-generator";

export async function syncInkyToD1(db: D1Database, env: SiteWorkerEnv): Promise<string> {
  if (!env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY not configured");
  }

  const model = env.INKY_MODEL || DEFAULT_INKY_MODEL;
  const nowIso = new Date().toISOString();

  const [hnNews, tnsNews, devopsNews] = await Promise.all([
    fetchHackerNews(5),
    fetchTheNewStack(5),
    fetchDevOpsCom(5),
  ]);
  const allNews = [...hnNews, ...tnsNews, ...devopsNews];

  const existingRes = await db
    .prepare(`SELECT source_url FROM inky_comments WHERE source_url IS NOT NULL`)
    .all<{ source_url: string }>();
  const existingUrls = new Set((existingRes.results ?? []).map((r) => r.source_url));
  const newNews = allNews.filter((item) => !existingUrls.has(item.url));

  let addedNews = 0;
  if (newNews.length > 0) {
    const newsComments = await generateNewsComments(newNews, env.OPENROUTER_API_KEY, model);
    const stmts = newsComments.map((c) =>
      db
        .prepare(
          `INSERT INTO inky_comments (comment, source_type, source_title, source_url, is_active, created_at)
           VALUES (?1, ?2, ?3, ?4, 1, ?5)
           ON CONFLICT (source_url) DO NOTHING`,
        )
        .bind(c.comment, c.sourceType, c.sourceTitle, c.sourceUrl, nowIso),
    );
    if (stmts.length > 0) {
      await db.batch(stmts);
      addedNews = stmts.length;
    }
  }

  const generalRow = await db
    .prepare(`SELECT COUNT(*) AS count FROM inky_comments WHERE source_type = 'general' AND is_active = 1`)
    .first<{ count: number }>();
  const currentGeneral = Number(generalRow?.count ?? 0);

  let addedGeneral = 0;
  if (currentGeneral < 10) {
    const generalComments = await generateGeneralComments(2, env.OPENROUTER_API_KEY, model);
    const stmts = generalComments.map((c) =>
      db
        .prepare(
          `INSERT INTO inky_comments (comment, source_type, source_title, source_url, is_active, created_at)
           VALUES (?1, ?2, ?3, ?4, 1, ?5)
           ON CONFLICT (source_url) DO NOTHING`,
        )
        .bind(c.comment, c.sourceType, c.sourceTitle, c.sourceUrl, nowIso),
    );
    if (stmts.length > 0) {
      await db.batch(stmts);
      addedGeneral = stmts.length;
    }
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  await db.batch([
    db
      .prepare(`DELETE FROM inky_comments WHERE source_type != 'general' AND created_at < ?1`)
      .bind(sevenDaysAgo),
    db.prepare(
      `DELETE FROM inky_comments
       WHERE source_type = 'general'
         AND id NOT IN (
           SELECT id FROM inky_comments
           WHERE source_type = 'general'
           ORDER BY created_at DESC, id DESC
           LIMIT 15
         )`,
    ),
  ]);

  return `${addedNews} news, ${addedGeneral} general (model=${model})`;
}
