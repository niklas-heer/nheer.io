// Database utility for querying podcast data from Cloudflare D1.

import { getD1, getRuntimeFlag } from "./cloudflare-env";
import { podcastFixture } from "./podcast-fixture";

// Pocket Casts data starts from this date
export const POCKETCASTS_START_DATE = new Date("2015-08-02");

export interface ListeningStats {
  date: string;
  timeListened: number;
  timeSilenceRemoval: number;
  timeSkipping: number;
  timeIntroSkipping: number;
  timeVariableSpeed: number;
}

export interface DailyStats {
  date: string;
  timeListened: number;
  episodesStarted: number;
  episodesCompleted: number;
}

export interface Podcast {
  uuid: string;
  title: string;
  author: string | null;
  description: string | null;
  imageUrl: string | null;
  category: string | null;
  slug: string | null;
  episodeCount?: number;
}

export interface Episode {
  uuid: string;
  podcastUuid: string;
  podcastTitle?: string;
  podcastImageUrl?: string | null;
  podcastSlug?: string | null;
  title: string;
  slug: string | null;
  duration: number;
  playedUpTo: number;
  publishedAt: string | null;
  completedAt?: string | null;
  completed: boolean;
  starred: boolean;
}

export interface PodcastData {
  stats: ListeningStats | null;
  statsHistory: ListeningStats[];
  dailyStats: DailyStats[];
  monthlyStats: DailyStats[];
  yesterdayStats: DailyStats | null;
  podcasts: Podcast[];
  podcastsByCategory: Map<string, Podcast[]>;
  recentEpisodes: Episode[];
  inProgressEpisodes: Episode[];
  recentlyCompleted: Episode[];
  totalEpisodes: number;
  totalCompletedEpisodes: number;
  daysSinceStart: number;
}

interface RawListeningStatsRow {
  date: string;
  time_listened: number;
  time_silence_removal: number;
  time_skipping: number;
  time_intro_skipping: number;
  time_variable_speed: number;
}

interface RawDailyStatsRow {
  date: string;
  time_listened: number;
  episodes_started: number;
  episodes_completed: number;
}

interface RawPodcastRow {
  uuid: string;
  title: string;
  author: string | null;
  description: string | null;
  image_url: string | null;
  category: string | null;
  slug: string | null;
  episode_count: number;
}

interface RawEpisodeRow {
  uuid: string;
  podcast_uuid: string;
  title: string;
  slug: string | null;
  duration: number;
  played_up_to: number;
  published_at: string | null;
  completed: number | boolean;
  starred: number | boolean;
  completed_at: string | null;
  podcast_title: string;
  podcast_image_url: string | null;
  podcast_slug: string | null;
}

function mapListeningStats(row: RawListeningStatsRow): ListeningStats {
  return {
    date: String(row.date),
    timeListened: Number(row.time_listened) || 0,
    timeSilenceRemoval: Number(row.time_silence_removal) || 0,
    timeSkipping: Number(row.time_skipping) || 0,
    timeIntroSkipping: Number(row.time_intro_skipping) || 0,
    timeVariableSpeed: Number(row.time_variable_speed) || 0,
  };
}

function mapDailyStats(row: RawDailyStatsRow): DailyStats {
  return {
    date: String(row.date),
    timeListened: Number(row.time_listened) || 0,
    episodesStarted: Number(row.episodes_started) || 0,
    episodesCompleted: Number(row.episodes_completed) || 0,
  };
}

function mapEpisode(row: RawEpisodeRow): Episode {
  return {
    uuid: row.uuid,
    podcastUuid: row.podcast_uuid,
    podcastTitle: row.podcast_title,
    podcastImageUrl: row.podcast_image_url,
    podcastSlug: row.podcast_slug,
    title: row.title,
    slug: row.slug,
    duration: Number(row.duration) || 0,
    playedUpTo: Number(row.played_up_to) || 0,
    publishedAt: row.published_at,
    completedAt: row.completed_at,
    completed: Boolean(row.completed),
    starred: Boolean(row.starred),
  };
}

export async function fetchPodcastData(dbOverride?: D1Database | null): Promise<PodcastData | null> {
  const testData = (await getRuntimeFlag("SITE_TEST_DATA")) === "true";
  const requireLive = (await getRuntimeFlag("REQUIRE_LIVE_DATA")) === "true";

  if (testData) {
    if (requireLive) {
      throw new Error("Test data cannot be used in a live build");
    }
    return podcastFixture();
  }

  const db = dbOverride === undefined ? await getD1() : dbOverride;
  if (!db) {
    console.warn("D1 binding unavailable for podcast data");
    if (requireLive) {
      throw new Error("Required podcast data unavailable");
    }
    return null;
  }

  try {
    const now = new Date();
    const daysSinceStart = Math.floor(
      (now.getTime() - POCKETCASTS_START_DATE.getTime()) / (1000 * 60 * 60 * 24),
    );
    const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
    const firstOfMonth = `${now.toISOString().slice(0, 7)}-01`;

    const [
      statsRes,
      historyRes,
      dailyRes,
      yesterdayRes,
      monthlyRes,
      podcastsRes,
      recentRes,
      inProgressRes,
      completedRes,
      totalCountRes,
      completedCountRes,
    ] = await db.batch([
      db.prepare(`
        SELECT date, time_listened, time_silence_removal, time_skipping,
               time_intro_skipping, time_variable_speed
        FROM listening_stats
        ORDER BY date DESC
        LIMIT 1
      `),
      db.prepare(`
        SELECT date, time_listened, time_silence_removal, time_skipping,
               time_intro_skipping, time_variable_speed
        FROM listening_stats
        ORDER BY date ASC
      `),
      db.prepare(`
        SELECT date, time_listened, episodes_started, episodes_completed
        FROM daily_stats
        ORDER BY date DESC
        LIMIT 30
      `),
      db
        .prepare(`
          SELECT date, time_listened, episodes_started, episodes_completed
          FROM daily_stats
          WHERE date = ?1
        `)
        .bind(yesterday),
      db
        .prepare(`
          SELECT date, time_listened, episodes_started, episodes_completed
          FROM daily_stats
          WHERE date >= ?1
          ORDER BY date ASC
        `)
        .bind(firstOfMonth),
      db.prepare(`
        SELECT p.uuid, p.title, p.author, p.description, p.image_url, p.category, p.slug,
               COUNT(e.uuid) AS episode_count
        FROM podcasts p
        LEFT JOIN episodes e ON e.podcast_uuid = p.uuid
        WHERE p.is_subscribed = 1
        GROUP BY p.uuid, p.title, p.author, p.description, p.image_url, p.category, p.slug
        ORDER BY episode_count DESC, p.title ASC
      `),
      db.prepare(`
        SELECT e.uuid, e.podcast_uuid, e.title, e.slug, e.duration, e.played_up_to,
               e.published_at, e.completed, e.starred, e.completed_at,
               p.title AS podcast_title, p.image_url AS podcast_image_url, p.slug AS podcast_slug
        FROM episodes e
        JOIN podcasts p ON p.uuid = e.podcast_uuid
        ORDER BY e.first_seen_at DESC, e.published_at DESC
        LIMIT 20
      `),
      db.prepare(`
        SELECT e.uuid, e.podcast_uuid, e.title, e.slug, e.duration, e.played_up_to,
               e.published_at, e.completed, e.starred, e.completed_at,
               p.title AS podcast_title, p.image_url AS podcast_image_url, p.slug AS podcast_slug
        FROM episodes e
        JOIN podcasts p ON p.uuid = e.podcast_uuid
        WHERE e.completed = 0 AND e.played_up_to > 0
        ORDER BY (e.last_played_at IS NULL) ASC, e.last_played_at DESC, e.played_up_to DESC
        LIMIT 10
      `),
      db.prepare(`
        SELECT e.uuid, e.podcast_uuid, e.title, e.slug, e.duration, e.played_up_to,
               e.published_at, e.completed, e.starred, e.completed_at,
               p.title AS podcast_title, p.image_url AS podcast_image_url, p.slug AS podcast_slug
        FROM episodes e
        JOIN podcasts p ON p.uuid = e.podcast_uuid
        WHERE e.completed = 1 AND e.completed_at IS NOT NULL
        ORDER BY e.completed_at DESC
        LIMIT 10
      `),
      db.prepare(`SELECT COUNT(*) AS count FROM episodes`),
      db.prepare(`SELECT COUNT(*) AS count FROM episodes WHERE completed = 1`),
    ]);

    const latestRow = (statsRes.results?.[0] ?? null) as RawListeningStatsRow | null;
    const stats = latestRow ? mapListeningStats(latestRow) : null;
    const statsHistory = ((historyRes.results ?? []) as RawListeningStatsRow[]).map(mapListeningStats);
    const dailyStats = ((dailyRes.results ?? []) as RawDailyStatsRow[]).map(mapDailyStats);
    const yesterdayRow = (yesterdayRes.results?.[0] ?? null) as RawDailyStatsRow | null;
    const yesterdayStats = yesterdayRow ? mapDailyStats(yesterdayRow) : null;
    const monthlyStats = ((monthlyRes.results ?? []) as RawDailyStatsRow[]).map(mapDailyStats);

    const podcasts: Podcast[] = ((podcastsRes.results ?? []) as RawPodcastRow[]).map((row) => ({
      uuid: row.uuid,
      title: row.title,
      author: row.author,
      description: row.description,
      imageUrl: row.image_url,
      category: row.category,
      slug: row.slug,
      episodeCount: Number(row.episode_count) || 0,
    }));

    const podcastsByCategory = new Map<string, Podcast[]>();
    for (const podcast of podcasts) {
      const category = podcast.category || "Uncategorized";
      if (!podcastsByCategory.has(category)) {
        podcastsByCategory.set(category, []);
      }
      podcastsByCategory.get(category)!.push(podcast);
    }

    const recentEpisodes = ((recentRes.results ?? []) as RawEpisodeRow[]).map(mapEpisode);
    const inProgressEpisodes = ((inProgressRes.results ?? []) as RawEpisodeRow[]).map(mapEpisode);
    const recentlyCompleted = ((completedRes.results ?? []) as RawEpisodeRow[]).map(mapEpisode);
    const totalEpisodes = Number((totalCountRes.results?.[0] as { count?: number } | undefined)?.count ?? 0);
    const totalCompletedEpisodes = Number(
      (completedCountRes.results?.[0] as { count?: number } | undefined)?.count ?? 0,
    );

    if (!stats && podcasts.length === 0 && totalEpisodes === 0) {
      if (requireLive) {
        throw new Error("Required podcast data unavailable");
      }
      return null;
    }

    return {
      stats,
      statsHistory,
      dailyStats,
      monthlyStats,
      yesterdayStats,
      podcasts,
      podcastsByCategory,
      recentEpisodes,
      inProgressEpisodes,
      recentlyCompleted,
      totalEpisodes,
      totalCompletedEpisodes,
      daysSinceStart,
    };
  } catch (error) {
    console.error("Failed to fetch podcast data from D1:", error);
    if (requireLive) {
      throw new Error("Required podcast data unavailable");
    }
    return null;
  }
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function formatListeningTime(seconds: number): {
  days: number;
  hours: number;
  total: string;
} {
  const totalHours = seconds / 3600;
  const days = Math.floor(totalHours / 24);
  const hours = Math.round(totalHours % 24);
  return {
    days,
    hours,
    total: days > 0 ? `${days}d ${hours}h` : `${Math.round(totalHours)}h`,
  };
}
