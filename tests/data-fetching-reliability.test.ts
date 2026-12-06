import { afterAll, afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
import { setCloudflareEnvOverride } from "../src/utils/cloudflare-env";
import { fetchPodcastData } from "../src/utils/database";
import { getInkyComments } from "../src/utils/inky";
import { fetchStats } from "../src/utils/pocketcasts";
import { acquireLease, releaseLease } from "../src/worker/lease";
import { publicRepoTargets } from "../src/worker/sync-snapshots";

const originalRequireLive = process.env.REQUIRE_LIVE_DATA;
const originalTestData = process.env.SITE_TEST_DATA;
const originalFetch = globalThis.fetch;

function makeFakeD1(options: {
  fail?: boolean;
  batchResults?: Array<{ results: unknown[] }>;
} = {}) {
  let batchCalls = 0;
  const leases = new Map<string, { owner: string; expires_at: string }>();

  const makeStmt = (sql: string, args: unknown[] = []) => ({
    sql,
    args,
    bind(...next: unknown[]) {
      return makeStmt(sql, next);
    },
    async first<T = Record<string, unknown>>(): Promise<T | null> {
      if (options.fail) throw new Error("D1 query failed");
      if (sql.includes("INSERT INTO sync_leases")) {
        const [name, owner, expiresAt, nowIso] = args as [string, string, string, string];
        const existing = leases.get(name);
        if (!existing || existing.expires_at <= nowIso) {
          leases.set(name, { owner, expires_at: expiresAt });
          return { owner } as T;
        }
        return null;
      }
      return null;
    },
    async all<T = Record<string, unknown>>() {
      if (options.fail) throw new Error("D1 query failed");
      return { results: [] as T[] };
    },
    async run() {
      if (options.fail) throw new Error("D1 query failed");
      if (sql.includes("DELETE FROM sync_leases")) {
        const [name, owner] = args as [string, string];
        const existing = leases.get(name);
        if (existing?.owner === owner) leases.delete(name);
      }
      return { success: true };
    },
  });

  const db = {
    get batchCalls() {
      return batchCalls;
    },
    prepare(sql: string) {
      return makeStmt(sql);
    },
    async batch(stmts: Array<{ sql: string }>) {
      batchCalls++;
      if (options.fail) throw new Error("D1 batch failed");
      if (options.batchResults) return options.batchResults;
      return stmts.map((stmt) => ({
        results: stmt.sql.includes("COUNT(*)") ? [{ count: 0 }] : [],
      }));
    },
  };

  return db as unknown as D1Database & { batchCalls: number };
}

beforeEach(() => {
  process.env.REQUIRE_LIVE_DATA = "false";
  process.env.SITE_TEST_DATA = "false";
  setCloudflareEnvOverride(null);
  spyOn(console, "error").mockImplementation(() => {});
  spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  setCloudflareEnvOverride(undefined);
  mock.restore();
});

afterAll(() => {
  if (originalRequireLive === undefined) delete process.env.REQUIRE_LIVE_DATA;
  else process.env.REQUIRE_LIVE_DATA = originalRequireLive;
  if (originalTestData === undefined) delete process.env.SITE_TEST_DATA;
  else process.env.SITE_TEST_DATA = originalTestData;
});

describe("D1 database reads", () => {
  test("missing D1 binding uses fallbacks cleanly", async () => {
    setCloudflareEnvOverride(null);
    expect(await fetchPodcastData()).toBeNull();
    expect((await getInkyComments()).length).toBe(5);
  });

  test("sample-data builds return fixture podcasts and fallback Inky lines without touching D1", async () => {
    const db = makeFakeD1();
    setCloudflareEnvOverride({ DB: db });
    process.env.SITE_TEST_DATA = "true";

    const podcasts = await fetchPodcastData();
    const comments = await getInkyComments();
    expect(podcasts?.stats).not.toBeNull();
    expect(comments).toHaveLength(5);
    expect(comments.every((comment) => comment.sourceType === "general")).toBe(true);
    expect(db.batchCalls).toBe(0);
  });

  test("D1 query errors return fallbacks when live data is optional", async () => {
    const db = makeFakeD1({ fail: true });
    setCloudflareEnvOverride({ DB: db });
    expect(await fetchPodcastData()).toBeNull();
    expect((await getInkyComments()).length).toBe(5);
    expect(db.batchCalls).toBe(2);
  });

  test("empty D1 tables return null podcasts and fallback Inky lines", async () => {
    const db = makeFakeD1();
    setCloudflareEnvOverride({ DB: db });
    expect(await fetchPodcastData()).toBeNull();
    expect((await getInkyComments()).length).toBe(5);
    expect(db.batchCalls).toBe(2);
  });

  test("required live mode rejects missing, empty, or failing D1 reads", async () => {
    process.env.REQUIRE_LIVE_DATA = "true";
    setCloudflareEnvOverride(null);
    await expect(fetchPodcastData()).rejects.toThrow("Required podcast data unavailable");
    await expect(getInkyComments()).rejects.toThrow("Required Inky comments unavailable");

    setCloudflareEnvOverride({ DB: makeFakeD1({ fail: true }) });
    await expect(fetchPodcastData()).rejects.toThrow("Required podcast data unavailable");
    await expect(getInkyComments()).rejects.toThrow("Required Inky comments unavailable");
  });

  test("fixture mode cannot masquerade as a required live build", async () => {
    process.env.SITE_TEST_DATA = "true";
    process.env.REQUIRE_LIVE_DATA = "true";
    await expect(fetchPodcastData()).rejects.toThrow("Test data cannot be used in a live build");
  });
});

describe("D1 sync leases and private-repo isolation", () => {
  test("lease prevents overlapping syncs until released or expired", async () => {
    const db = makeFakeD1();
    const t0 = new Date("2026-12-06T22:00:00.000Z");
    const t1 = new Date("2026-12-06T22:01:00.000Z");
    const tExpired = new Date("2026-12-06T22:10:00.000Z");

    expect(await acquireLease(db, "pocketcasts", "owner-a", 300_000, t0)).toBe(true);
    expect(await acquireLease(db, "pocketcasts", "owner-b", 300_000, t1)).toBe(false);
    // Releasing by a non-owner does not steal the lease.
    await releaseLease(db, "pocketcasts", "owner-b");
    expect(await acquireLease(db, "pocketcasts", "owner-b", 300_000, t1)).toBe(false);
    // Expired leases can be reclaimed automatically.
    expect(await acquireLease(db, "pocketcasts", "owner-b", 300_000, tExpired)).toBe(true);
    // Explicit release frees the lease immediately.
    await releaseLease(db, "pocketcasts", "owner-b");
    expect(await acquireLease(db, "pocketcasts", "owner-c", 300_000, tExpired)).toBe(true);
  });

  test("publicRepoTargets strictly excludes private:* snapshot keys", () => {
    const targets = publicRepoTargets({
      repos: {
        "niklas-heer/focal": { syncedAt: "2026-12-06" },
        "morrow-lang/morrow": { syncedAt: "2026-12-06" },
        "private:bloom": { syncedAt: "2026-12-06" },
        "private:tripfilm": { syncedAt: "2026-12-06" },
        "private:homelab": { syncedAt: "2026-12-06" },
      },
    });
    expect(targets).toEqual(["niklas-heer/focal", "morrow-lang/morrow"]);
  });
});

describe("Pocket Casts cumulative stats", () => {
  const validStats = {
    timeListened: 120,
    timeSilenceRemoval: 0,
    timeSkipping: 15,
    timeIntroSkipping: 0,
    timeVariableSpeed: 3.5,
  };

  function respond(body: unknown, status = 200) {
    globalThis.fetch = mock(async (_url: unknown, options?: RequestInit) => {
      expect(options?.signal).toBeInstanceOf(AbortSignal);
      return new Response(JSON.stringify(body), { status });
    }) as typeof fetch;
  }

  test("accepts legitimate values, including zeros and fractions", async () => {
    respond(validStats);
    expect(await fetchStats("test-token")).toEqual(validStats);
  });

  test("an HTTP error never becomes a writable zero snapshot", async () => {
    respond({ error: "rate limited" }, 429);
    await expect(fetchStats("test-token")).rejects.toThrow("Pocket Casts statistics request failed");
  });

  test("normalizes live numeric strings and supports omitted optional counters", async () => {
    respond({ timeListened: "123.5" });
    expect(await fetchStats("test-token")).toEqual({
      timeListened: 123.5,
      timeSilenceRemoval: 0,
      timeSkipping: 0,
      timeIntroSkipping: 0,
      timeVariableSpeed: 0,
    });
  });

  for (const [label, body] of [
    ["API error", { error: "unexpected response" }],
    ["null", null],
    ["missing required field", { timeSkipping: 123 }],
    ["invalid numeric string", { ...validStats, timeListened: "123 seconds" }],
    ["negative value", { ...validStats, timeListened: -1 }],
  ] as const) {
    test(`rejects ${label} instead of inventing zeros`, async () => {
      respond(body);
      await expect(fetchStats("test-token")).rejects.toThrow("Pocket Casts statistics request failed");
    });
  }

  test("invalid JSON and network failures abort the sync", async () => {
    globalThis.fetch = mock(async () => new Response("not JSON")) as typeof fetch;
    await expect(fetchStats("test-token")).rejects.toThrow("Pocket Casts statistics request failed");
    globalThis.fetch = mock(async () => {
      throw new Error("Request timed out");
    }) as typeof fetch;
    await expect(fetchStats("test-token")).rejects.toThrow("Pocket Casts statistics request failed");
  });
});
