// Runtime access to Cloudflare Workers bindings (D1, secrets, vars).
// Inside workerd, Astro 7 / @astrojs/cloudflare exposes `env` from `cloudflare:workers`.
// Outside workerd (unit tests under Bun, Node prerendering), this resolves cleanly to null.

export interface SiteWorkerEnv {
  ASSETS?: Fetcher;
  DB?: D1Database;
  SITE_ORIGIN?: string;
  SITE_TEST_DATA?: string;
  REQUIRE_LIVE_DATA?: string;
  PREVIEW_DRAFTS?: string;
  POCKETCASTS_EMAIL?: string;
  POCKETCASTS_PASSWORD?: string;
  OPENROUTER_API_KEY?: string;
  INKY_MODEL?: string;
  HARDCOVER_API_TOKEN?: string;
  GITHUB_TOKEN?: string;
  SYNC_TRIGGER_SECRET?: string;
}

let envOverride: SiteWorkerEnv | null | undefined;
let workerEnvPromise: Promise<SiteWorkerEnv | null> | undefined;

/** Test hook to inject a fake D1/env without mocking `cloudflare:workers`. */
export function setCloudflareEnvOverride(override: SiteWorkerEnv | null | undefined): void {
  envOverride = override;
}

export async function getCloudflareEnv(): Promise<SiteWorkerEnv | null> {
  if (envOverride !== undefined) return envOverride;
  if (!workerEnvPromise) {
    workerEnvPromise = (async () => {
      try {
        const mod = (await import("cloudflare:workers")) as { env?: SiteWorkerEnv };
        return mod.env ?? null;
      } catch {
        return null;
      }
    })();
  }
  return workerEnvPromise;
}

export async function getD1(): Promise<D1Database | null> {
  const env = await getCloudflareEnv();
  return env?.DB ?? null;
}

declare const __BUILD_TEST_DATA__: boolean | undefined;

export async function getRuntimeFlag(name: keyof SiteWorkerEnv): Promise<string | undefined> {
  const cfEnv = await getCloudflareEnv();
  const fromWorker = cfEnv?.[name];
  if (typeof fromWorker === "string" && fromWorker.length > 0) return fromWorker;
  const fromProcess = typeof process !== "undefined" ? process.env?.[name] : undefined;
  if (typeof fromProcess === "string" && fromProcess.length > 0) return fromProcess;
  const fromMeta = ((import.meta as unknown as { env?: Record<string, unknown> }).env)?.[name];
  if (typeof fromMeta === "string" && fromMeta.length > 0) return fromMeta;
  if (name === "SITE_TEST_DATA" && typeof __BUILD_TEST_DATA__ !== "undefined" && __BUILD_TEST_DATA__) {
    return "true";
  }
  return undefined;
}
