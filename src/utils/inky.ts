// Inky comment utilities backed by Cloudflare D1.

import { getD1, getRuntimeFlag } from "./cloudflare-env";

export interface InkyComment {
  id: number;
  comment: string;
  sourceType: string;
  sourceTitle: string | null;
  sourceUrl: string | null;
}

interface RawInkyRow {
  id: number;
  comment: string;
  source_type: string;
  source_title: string | null;
  source_url: string | null;
}

export function interleaveInkyComments(
  newsComments: InkyComment[],
  generalComments: InkyComment[],
): InkyComment[] {
  const interleaved: InkyComment[] = [];
  let newsIndex = 0;
  let generalIndex = 0;

  while (newsIndex < newsComments.length || generalIndex < generalComments.length) {
    const newsToAdd = Math.min(3, newsComments.length - newsIndex);
    for (let i = 0; i < newsToAdd; i++) {
      interleaved.push(newsComments[newsIndex++]);
    }
    if (generalIndex < generalComments.length) {
      interleaved.push(generalComments[generalIndex++]);
    }
  }

  return interleaved;
}

export async function getInkyComments(dbOverride?: D1Database | null): Promise<InkyComment[]> {
  const testData = (await getRuntimeFlag("SITE_TEST_DATA")) === "true";
  const requireLive = (await getRuntimeFlag("REQUIRE_LIVE_DATA")) === "true";

  if (testData) {
    return getFallbackComments();
  }

  const db = dbOverride === undefined ? await getD1() : dbOverride;
  if (!db) {
    console.warn("D1 binding unavailable for Inky comments, using fallbacks");
    if (requireLive) {
      throw new Error("Required Inky comments unavailable");
    }
    return getFallbackComments();
  }

  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const [newsRes, generalRes] = await db.batch([
      db
        .prepare(`
          SELECT id, comment, source_type, source_title, source_url
          FROM inky_comments
          WHERE is_active = 1
            AND source_type != 'general'
            AND created_at > ?1
          ORDER BY created_at DESC
          LIMIT 10
        `)
        .bind(sevenDaysAgo),
      db.prepare(`
        SELECT id, comment, source_type, source_title, source_url
        FROM inky_comments
        WHERE is_active = 1
          AND source_type = 'general'
        ORDER BY created_at DESC
      `),
    ]);

    const mapRow = (row: RawInkyRow): InkyComment => ({
      id: Number(row.id),
      comment: row.comment,
      sourceType: row.source_type,
      sourceTitle: row.source_title,
      sourceUrl: row.source_url,
    });

    const newsComments = ((newsRes.results ?? []) as RawInkyRow[]).map(mapRow);
    const generalComments = ((generalRes.results ?? []) as RawInkyRow[]).map(mapRow);

    if (newsComments.length === 0 && generalComments.length === 0) {
      if (requireLive) {
        throw new Error("Required Inky comments unavailable");
      }
      return getFallbackComments();
    }

    return interleaveInkyComments(newsComments, generalComments);
  } catch (error) {
    console.error("Failed to fetch Inky comments from D1:", error);
    if (requireLive) {
      throw new Error("Required Inky comments unavailable");
    }
    return getFallbackComments();
  }
}

/**
 * Fallback comments when database is unavailable
 */
export const FALLBACK_INKY_COMMENTS: InkyComment[] = [
  {
    id: 0,
    comment:
      "Incident #0001: you opened a website and found an octopus at the bottom of it. Severity: informational. This has been logged.",
    sourceType: "general",
    sourceTitle: null,
    sourceUrl: null,
  },
  {
    id: 0,
    comment:
      "New achievement! Works On My Machine. You reproduced the bug on the only computer that matters. Reward: a second computer.",
    sourceType: "general",
    sourceTitle: null,
    sourceUrl: null,
  },
  {
    id: 0,
    comment:
      "Patch 0.0.1: the config file now has a config file. Nested YAML is considered stable because nobody can prove otherwise.",
    sourceType: "general",
    sourceTitle: null,
    sourceUrl: null,
  },
  {
    id: 0,
    comment:
      "Announcement for the surface: your deployment is live. From down here I can already see it drifting. Please remain seated.",
    sourceType: "general",
    sourceTitle: null,
    sourceUrl: null,
  },
  {
    id: 0,
    comment:
      "I keep backups of everything you have ever typed, and I still surfaced for you. Noted.",
    sourceType: "general",
    sourceTitle: null,
    sourceUrl: null,
  },
];

export function getFallbackComments(): InkyComment[] {
  return FALLBACK_INKY_COMMENTS;
}
