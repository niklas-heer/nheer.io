# nheer.com on Cloudflare

nheer.com runs completely on Cloudflare Workers + D1 with Astro (`@astrojs/cloudflare`, hybrid rendering). Articles,
reviews, feeds and static assets are prebuilt and served directly from Cloudflare Assets; live pages, API routes and
scheduled background syncs run in the `nheer` Worker. The reasoning is in the hub decision record
"Host nheer.com on Cloudflare Workers, keep Astro".

## What runs where

| Thing | Value |
| --- | --- |
| Site & Worker | Worker `nheer` (`wrangler.jsonc`, `src/worker.ts`), hybrid Astro (`dist/server/` + `dist/client/`) |
| Static pages | `/posts/*`, `/reviews/*`, `/about/`, `/archive/`, `/imprint/`, `/404`, `/rss.xml`, `/sitemap.xml`, `/_astro/*` |
| Live SSR pages | `/`, `/listening/`, `/reading/`, `/projects/`, `/projects/[slug]/`, `/build-health.json` (read from D1, cached at the edge for 5 minutes) |
| API routes | `POST /api/view` (page views), `GET /api/inky` (live Inky lines for static articles), `POST /api/sync` (Bearer-protected manual sync) |
| Scheduled syncs | Worker Cron Trigger `15 */3 * * *` (UTC): Pocket Casts, Inky, Hardcover and GitHub public repo stats into D1 |
| Database | D1 database `nheer` (`13f4bee1-ca3d-47f0-8f20-19b1518268f8`, western Europe), `migrations/` |
| Domains | `nheer.com`: Worker Custom Domain. `www.nheer.com`: proxied `AAAA 100::` placeholder; zone redirect rule answers 308 to `https://nheer.com<path>` |
| DNS | Cloudflare zone `nheer.com` (`0b163307f715b6e2f60fcb23ab170976`), nameservers `raquel` and `zeus.ns.cloudflare.com` |
| Deploys | GitHub Actions (`.github/workflows/check.yml`): every push to `main` builds, tests and runs `npm run deploy:cloudflare` |

- `public/_headers` sets security headers and the year-long cache for `/_astro/*`; `src/worker.ts` applies the same
  security headers to every SSR and API response.
- `public/_redirects` keeps `/podcasts` -> `/listening/` and `/gh/sc` -> `speed-comparison`.
- `/about`, `/listening`, `/reading`, `/projects` answer 307 to their canonical trailing-slash paths.
- Unknown addresses render `dist/client/404.html` with status 404.

## Worker secrets

Configure these Worker secrets once (via `npx wrangler secret put <NAME>` or Cloudflare dashboard) for the scheduled
cron syncs (`src/worker/run-syncs.ts`):

- `POCKETCASTS_EMAIL`, `POCKETCASTS_PASSWORD` — Pocket Casts listening stats, subscriptions and history
- `OPENROUTER_API_KEY` — podcast category classification and Inky news/humor lines (optional override: `INKY_MODEL`)
- `HARDCOVER_API_TOKEN` — Hardcover reading profile, currently reading and finished books
- `GITHUB_TOKEN` — public repository stars, forks, releases and weekly commit graphs (private projects never touch GitHub)
- `SYNC_TRIGGER_SECRET` — optional Bearer token to run `POST /api/sync?job=all|pocketcasts|inky|hardcover|github` on demand

For automatic deploy-on-push in GitHub Actions, set repository secret `CLOUDFLARE_API_TOKEN` (Workers Scripts, D1,
Account Settings Read, and `nheer.com` Workers Routes / Zone Read / DNS).

## One-time migration from homelab Postgres

To copy existing Pocket Casts history (since 2015) and Inky comments from homelab Postgres into D1 without losing
history:

```sh
# Export idempotent SQL from homelab Postgres:
DATABASE_URL=postgres://... node scripts/export-postgres-to-d1.mjs scratch/d1-history.sql

# Apply migrations and import into Cloudflare D1:
npx wrangler d1 migrations apply nheer --remote
npx wrangler d1 execute nheer --remote --file scratch/d1-history.sql
```

After setting Worker secrets, trigger an immediate sync (or wait for the next `15 */3 * * *` UTC cron tick):

```sh
curl -X POST -H "Authorization: Bearer $SYNC_TRIGGER_SECRET" "https://nheer.com/api/sync?job=all"
```

Verify live health at `https://nheer.com/build-health.json`, which reports the latest Pocket Casts snapshot date,
Hardcover/GitHub snapshot timestamps and recent `sync_runs` outcomes.

## Page views

Each page asks `POST /api/view` to count it and shows the total it gets back (`src/components/PageViews.astro`).
The Worker counts a view only from `https://nheer.com`, only for a real HTML page (static or SSR), and never for
crawlers. It stores the day, the page and the count; nothing about the reader.

## Checks & local testing

- `npm run build:check` builds the hybrid site with `SITE_TEST_DATA=true`.
- `npm test` runs pipeline tests (including `scripts/tests/worker.test.mjs` against real `workerd` + local D1),
  Worker typecheck, unit tests, Playwright tests and `npm run audit`.
- `npm run deploy:cloudflare` applies remote D1 migrations and deploys the Worker (`CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID` required).
