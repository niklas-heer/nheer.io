// Custom Cloudflare Worker entrypoint for nheer.com.
// - Static pages (/posts/*, /reviews/*, /about/, /rss.xml, /sitemap.xml, /_astro/*) are served
//   directly from Cloudflare Assets without invoking this Worker.
// - Dynamic pages (/, /listening/, /reading/, /projects/*, /build-health.json) render on demand
//   through Astro reading live data from D1.
// - /api/view counts page views in D1; /api/inky returns fresh Inky comments for static articles;
//   /api/sync triggers an authenticated manual sync.
// - scheduled() runs Pocket Casts, Inky, Hardcover, and GitHub syncs into D1 on Cloudflare Cron.

import { handle } from "@astrojs/cloudflare/handler";
import type { SiteWorkerEnv } from "./utils/cloudflare-env";
import { getInkyComments } from "./utils/inky";
import { ALL_SYNC_JOBS, runSyncJobs, type SyncJobName } from "./worker/run-syncs";

const securityHeaders: Record<string, string> = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

// Crawlers and link previews that run scripts are not readers.
const automated = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor/i;

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...securityHeaders,
      ...headers,
    },
  });
}

function withSecurityHeaders(response: Response): Response {
  const next = new Response(response.body, response);
  for (const [key, value] of Object.entries(securityHeaders)) {
    if (!next.headers.has(key)) next.headers.set(key, value);
  }
  return next;
}

/** The page a view is for, in the form the counts are kept in, or null when it is not a page address. */
export function pagePath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300 || !value.startsWith("/") || value.startsWith("//")) return null;
  if (/[?#\\\s]/.test(value) || value.split("/").some((part) => part === "." || part === "..")) return null;
  const path = value.replace(/\/+$/, "") || "/";
  if (path === "/drafts" || path.startsWith("/drafts/") || path === "/404" || path === "/404.html") return null;
  return path;
}

async function isRealHtmlPage(
  path: string,
  origin: string,
  env: SiteWorkerEnv,
  ctx: ExecutionContext,
): Promise<boolean> {
  const targetUrl = new URL(path === "/" ? "/" : `${path}/`, origin);
  // Check static assets first (articles, about, reviews).
  if (env.ASSETS) {
    const asset = await env.ASSETS.fetch(new Request(targetUrl, { method: "HEAD" }));
    if (asset.status === 200 && asset.headers.get("Content-Type")?.startsWith("text/html")) {
      return true;
    }
  }
  // Check SSR routes (home, listening, reading, projects).
  const rendered = await handle(new Request(targetUrl, { method: "HEAD" }), env as any, ctx);
  return rendered.status === 200 && Boolean(rendered.headers.get("Content-Type")?.startsWith("text/html"));
}

async function countView(request: Request, env: SiteWorkerEnv, ctx: ExecutionContext) {
  if (request.method !== "POST") return json({ error: "Use POST" }, 405, { Allow: "POST" });
  const siteOrigin = env.SITE_ORIGIN ?? "https://nheer.com";
  if (request.headers.get("Origin") !== siteOrigin) return json({ error: "Forbidden" }, 403);
  if (automated.test(request.headers.get("User-Agent") ?? "")) {
    return new Response(null, { status: 204, headers: securityHeaders });
  }

  const body = await request.text();
  if (body.length > 1024) return json({ error: "Too large" }, 413);
  let path: string | null = null;
  try {
    path = pagePath((JSON.parse(body) as { path?: unknown })?.path);
  } catch {
    // Falls through to the 400 below.
  }
  if (!path) return json({ error: "Not a page" }, 400);

  if (!(await isRealHtmlPage(path, siteOrigin, env, ctx))) {
    return json({ error: "Not a page" }, 404);
  }

  if (!env.DB) return json({ error: "Database unavailable" }, 503);

  const day = new Date().toISOString().slice(0, 10);
  const [, total] = await env.DB.batch<{ views: number }>([
    env.DB.prepare(
      `INSERT INTO page_views_daily (day, path, source, views) VALUES (?1, ?2, 'worker', 1)
       ON CONFLICT (day, path, source) DO UPDATE SET views = views + 1`,
    ).bind(day, path),
    env.DB.prepare(
      `INSERT INTO page_view_totals (path, views) VALUES (?1, 1)
       ON CONFLICT (path) DO UPDATE SET views = views + 1 RETURNING views`,
    ).bind(path),
  ]);
  return json({ views: total.results[0]?.views ?? 0 });
}

async function timingSafeEqualStrings(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) diff |= bytesA[i] ^ bytesB[i];
  return diff === 0;
}

async function handleManualSync(request: Request, env: SiteWorkerEnv) {
  if (request.method !== "POST") return json({ error: "Use POST" }, 405, { Allow: "POST" });
  const secret = env.SYNC_TRIGGER_SECRET;
  if (!secret) return json({ error: "Not configured" }, 404);

  const auth = request.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || !(await timingSafeEqualStrings(token, secret))) {
    return json({ error: "Unauthorized" }, 401);
  }

  const jobParam = new URL(request.url).searchParams.get("job") ?? "all";
  let jobs: SyncJobName[];
  if (jobParam === "all") {
    jobs = ALL_SYNC_JOBS;
  } else if (ALL_SYNC_JOBS.includes(jobParam as SyncJobName)) {
    jobs = [jobParam as SyncJobName];
  } else {
    return json({ error: `Unknown job: ${jobParam}` }, 400);
  }

  const results = await runSyncJobs(env, jobs);
  const ok = results.every((r) => r.status !== "error");
  return json({ ok, results }, ok ? 200 : 207);
}

async function handleInkyApi(request: Request, env: SiteWorkerEnv) {
  if (request.method !== "GET") return json({ error: "Use GET" }, 405, { Allow: "GET" });
  const comments = await getInkyComments(env.DB ?? null);
  return json({ comments }, 200, { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" });
}

export default {
  async fetch(request: Request, env: SiteWorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/view") return countView(request, env, ctx);
    if (url.pathname === "/api/inky") return handleInkyApi(request, env);
    if (url.pathname === "/api/sync") return handleManualSync(request, env);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return json({ error: "Not found" }, 404);
    }

    // Preserve canonical trailing slashes on SSR routes (matching Cloudflare auto-trailing-slash).
    const ssrNoSlash = /^\/(?:listening|reading|projects(?:\/[a-z0-9-]+)?)$/;
    if ((request.method === "GET" || request.method === "HEAD") && ssrNoSlash.test(url.pathname)) {
      url.pathname += "/";
      return withSecurityHeaders(Response.redirect(url.toString(), 307));
    }

    const response = await handle(request, env as any, ctx);
    return withSecurityHeaders(response);
  },

  async scheduled(_controller: ScheduledController, env: SiteWorkerEnv, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      runSyncJobs(env).then((results) => {
        console.log("Scheduled sync results:", JSON.stringify(results));
      }),
    );
  },
} satisfies ExportedHandler<SiteWorkerEnv>;
