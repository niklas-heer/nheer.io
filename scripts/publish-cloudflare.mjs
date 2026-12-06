import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Publish the tested Astro + Cloudflare Worker build (dist/server + dist/client) to Cloudflare:
// apply new D1 migrations first, then deploy the Worker, cron triggers, and static assets.
const required = ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID'];
if (required.some(key => !process.env[key])) throw new Error(`Publishing needs ${required.join(', ')}`);
if (!existsSync(resolve('dist/server/entry.mjs')) || !existsSync(resolve('dist/client/404.html'))) {
  throw new Error('Build the site first (npm run build) before publishing to Cloudflare');
}
if (process.env.SITE_TEST_DATA === 'true' || existsSync(resolve('dist/client/component-preview/index.html'))) {
  throw new Error('Cloudflare publishing requires a production build without SITE_TEST_DATA');
}
if (existsSync(resolve('dist/client/about/index.html')) && !readFileSync(resolve('dist/client/about/index.html'), 'utf8').includes('data-page-views')) {
  throw new Error('Rebuild with PUBLIC_PAGE_VIEWS_ENABLED=true before publishing to Cloudflare');
}

// Keep Wrangler's config and logs in the ignored .wrangler/ directory.
const state = resolve('.wrangler');
mkdirSync(join(state, 'logs'), { recursive: true });
const env = { ...process.env, CI: 'true', XDG_CONFIG_HOME: state, WRANGLER_LOG_PATH: join(state, 'logs'), WRANGLER_SEND_METRICS: 'false' };
const wrangler = resolve('node_modules/wrangler/bin/wrangler.js');
for (const [label, args] of [
  ['D1 migrations', ['d1', 'migrations', 'apply', 'nheer', '--remote']],
  ['Worker deployment', ['deploy']],
]) {
  const result = spawnSync(process.execPath, [wrangler, ...args], { stdio: 'inherit', env });
  // Wrangler never prints the token; do not print the environment either.
  if (result.error || result.status !== 0) {
    console.error(`Cloudflare ${label} failed`);
    process.exit(1);
  }
}
