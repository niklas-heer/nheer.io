// Cloudflare Worker Pocket Casts -> D1 sync job.

import { classifyPodcastsInBatches, type PodcastToClassify } from "../utils/classify";
import type { SiteWorkerEnv } from "../utils/cloudflare-env";
import {
  authenticate,
  fetchHistory,
  fetchStats,
  fetchSubscriptions,
} from "../utils/pocketcasts";
import { canAttributeToToday } from "../utils/pocketcasts-response.mjs";

export async function syncPocketCastsToD1(db: D1Database, env: SiteWorkerEnv): Promise<string> {
  if (!env.POCKETCASTS_EMAIL || !env.POCKETCASTS_PASSWORD) {
    throw new Error("Pocket Casts credentials not configured");
  }

  const auth = await authenticate(env.POCKETCASTS_EMAIL, env.POCKETCASTS_PASSWORD);
  if (!auth) throw new Error("Failed to authenticate with Pocket Casts");

  const now = new Date();
  const nowIso = now.toISOString();
  const today = nowIso.slice(0, 10);

  const stats = await fetchStats(auth.token);
  if (!stats) throw new Error("Pocket Casts statistics are unavailable");

  const prevRow = await db
    .prepare(`SELECT date, time_listened FROM listening_stats ORDER BY date DESC LIMIT 1`)
    .first<{ date: string; time_listened: number }>();

  const recordDaily = canAttributeToToday(prevRow?.date, today);

  await db
    .prepare(
      `INSERT INTO listening_stats (
         date, time_listened, time_silence_removal, time_skipping,
         time_intro_skipping, time_variable_speed
       )
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT (date) DO UPDATE SET
         time_listened = excluded.time_listened,
         time_silence_removal = excluded.time_silence_removal,
         time_skipping = excluded.time_skipping,
         time_intro_skipping = excluded.time_intro_skipping,
         time_variable_speed = excluded.time_variable_speed`,
    )
    .bind(
      today,
      Math.round(stats.timeListened),
      Math.round(stats.timeSilenceRemoval),
      Math.round(stats.timeSkipping),
      Math.round(stats.timeIntroSkipping),
      Math.round(stats.timeVariableSpeed),
    )
    .run();

  const podcasts = await fetchSubscriptions(auth.token);
  const existingPodcastsRes = await db.prepare(`SELECT uuid FROM podcasts`).all<{ uuid: string }>();
  const existingPodcastSet = new Set((existingPodcastsRes.results ?? []).map((r) => r.uuid));

  const subStatements: D1PreparedStatement[] = podcasts.map((podcast) =>
    db
      .prepare(
        `INSERT INTO podcasts (uuid, title, author, description, image_url, url, slug, is_subscribed, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8)
         ON CONFLICT (uuid) DO UPDATE SET
           title = excluded.title,
           author = excluded.author,
           description = COALESCE(podcasts.description, excluded.description),
           image_url = excluded.image_url,
           url = excluded.url,
           slug = COALESCE(podcasts.slug, excluded.slug),
           is_subscribed = 1,
           updated_at = excluded.updated_at`,
      )
      .bind(
        podcast.uuid,
        podcast.title,
        podcast.author ?? null,
        podcast.description ?? null,
        podcast.thumbnail ?? null,
        podcast.url ?? null,
        podcast.slug ?? null,
        nowIso,
      ),
  );

  // Mark podcasts no longer in subscriptions as unsubscribed.
  const subscribedSet = new Set(podcasts.map((p) => p.uuid));
  if (subscribedSet.size > 0) {
    for (const uuid of existingPodcastSet) {
      if (!subscribedSet.has(uuid)) {
        subStatements.push(
          db.prepare(`UPDATE podcasts SET is_subscribed = 0, updated_at = ?1 WHERE uuid = ?2`).bind(nowIso, uuid),
        );
      }
    }
  }

  for (let i = 0; i < subStatements.length; i += 50) {
    await db.batch(subStatements.slice(i, i + 50));
  }

  // Classify unclassified subscribed podcasts via OpenRouter if key is set.
  let classifiedCount = 0;
  if (env.OPENROUTER_API_KEY) {
    const unclassifiedRes = await db
      .prepare(
        `SELECT uuid, title, author, description
         FROM podcasts
         WHERE category IS NULL AND is_subscribed = 1
         ORDER BY title ASC`,
      )
      .all<PodcastToClassify>();
    const unclassified = unclassifiedRes.results ?? [];
    if (unclassified.length > 0) {
      const classifications = await classifyPodcastsInBatches(unclassified, env.OPENROUTER_API_KEY);
      const classStmts: D1PreparedStatement[] = [];
      for (const [uuid, category] of classifications) {
        classStmts.push(
          db.prepare(`UPDATE podcasts SET category = ?1, updated_at = ?2 WHERE uuid = ?3`).bind(category, nowIso, uuid),
        );
      }
      if (classStmts.length > 0) {
        await db.batch(classStmts);
        classifiedCount = classStmts.length;
      }
    }
  }

  // Sync listening history.
  const episodes = await fetchHistory(auth.token);
  const allPodcastUuidsRes = await db.prepare(`SELECT uuid FROM podcasts`).all<{ uuid: string }>();
  const knownPodcasts = new Set((allPodcastUuidsRes.results ?? []).map((r) => r.uuid));

  const existingEpisodesRes = await db
    .prepare(`SELECT uuid, played_up_to, completed, completed_at FROM episodes`)
    .all<{ uuid: string; played_up_to: number; completed: number; completed_at: string | null }>();
  const existingEpisodes = new Map(
    (existingEpisodesRes.results ?? []).map((row) => [row.uuid, row]),
  );

  let newEpisodes = 0;
  let newlyCompleted = 0;
  let episodesStarted = 0;
  let totalDailyListening = 0;

  const epStatements: D1PreparedStatement[] = [];

  for (const episode of episodes) {
    if (!knownPodcasts.has(episode.podcastUuid)) {
      knownPodcasts.add(episode.podcastUuid);
      epStatements.push(
        db
          .prepare(
            `INSERT INTO podcasts (uuid, title, author, slug, is_subscribed)
             VALUES (?1, ?2, 'Unknown', ?3, 0)
             ON CONFLICT (uuid) DO NOTHING`,
          )
          .bind(episode.podcastUuid, episode.podcastTitle || "Unknown Podcast", episode.podcastSlug ?? null),
      );
    }

    const isCompleted = episode.duration > 0 && episode.playedUpTo >= episode.duration * 0.9;
    const existing = existingEpisodes.get(episode.uuid);
    const isNew = !existing;
    const wasCompleted = Boolean(existing?.completed);
    const previousPlayedUpTo = existing?.played_up_to ?? 0;
    const listeningDelta = Math.max(0, Math.round(episode.playedUpTo - previousPlayedUpTo));

    let completedAt = existing?.completed_at ?? null;
    if (isCompleted && !wasCompleted) {
      completedAt = nowIso;
      newlyCompleted++;
    }
    if (isNew) {
      newEpisodes++;
      if (episode.playedUpTo > 0) episodesStarted++;
    }

    const publishedIso = episode.published ? new Date(episode.published).toISOString() : null;
    const lastPlayedIso = listeningDelta > 0 ? nowIso : null;

    epStatements.push(
      db
        .prepare(
          `INSERT INTO episodes (
             uuid, podcast_uuid, title, slug, duration, played_up_to, published_at,
             first_seen_at, completed, starred, completed_at, last_played_at
           )
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
           ON CONFLICT (uuid) DO UPDATE SET
             played_up_to = MAX(episodes.played_up_to, excluded.played_up_to),
             published_at = COALESCE(episodes.published_at, excluded.published_at),
             slug = COALESCE(episodes.slug, excluded.slug),
             completed = excluded.completed,
             starred = excluded.starred,
             completed_at = COALESCE(episodes.completed_at, excluded.completed_at),
             last_played_at = CASE WHEN excluded.played_up_to > episodes.played_up_to THEN excluded.last_played_at ELSE episodes.last_played_at END`,
        )
        .bind(
          episode.uuid,
          episode.podcastUuid,
          episode.title,
          episode.slug ?? null,
          Math.round(episode.duration),
          Math.round(episode.playedUpTo),
          publishedIso,
          today,
          isCompleted ? 1 : 0,
          episode.starred ? 1 : 0,
          completedAt,
          lastPlayedIso,
        ),
    );

    if (recordDaily && (listeningDelta > 0 || isNew)) {
      epStatements.push(
        db
          .prepare(
            `INSERT INTO episode_history (episode_uuid, date, played_up_to, delta_seconds, completed, synced_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT (episode_uuid, date) DO UPDATE SET
               played_up_to = MAX(episode_history.played_up_to, excluded.played_up_to),
               delta_seconds = episode_history.delta_seconds + excluded.delta_seconds,
               completed = excluded.completed,
               synced_at = excluded.synced_at`,
          )
          .bind(
            episode.uuid,
            today,
            Math.round(episode.playedUpTo),
            listeningDelta,
            isCompleted ? 1 : 0,
            nowIso,
          ),
      );
      totalDailyListening += listeningDelta;
    }
  }

  if (recordDaily) {
    epStatements.push(
      db
        .prepare(
          `INSERT INTO daily_stats (date, time_listened, episodes_started, episodes_completed, synced_at)
           VALUES (?1, ?2, ?3, ?4, ?5)
           ON CONFLICT (date) DO UPDATE SET
             time_listened = daily_stats.time_listened + excluded.time_listened,
             episodes_started = daily_stats.episodes_started + excluded.episodes_started,
             episodes_completed = daily_stats.episodes_completed + excluded.episodes_completed,
             synced_at = excluded.synced_at`,
        )
        .bind(today, totalDailyListening, episodesStarted, newlyCompleted, nowIso),
    );
  }

  for (let i = 0; i < epStatements.length; i += 50) {
    await db.batch(epStatements.slice(i, i + 50));
  }

  return `${podcasts.length} subs, ${episodes.length} history (${newEpisodes} new, ${newlyCompleted} completed, ${classifiedCount} classified, daily=${recordDaily})`;
}
