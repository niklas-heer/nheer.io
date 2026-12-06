import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { buildMigrationSql } from '../export-postgres-to-d1.mjs';
import { seedSql } from '../seed-page-views.mjs';

// Runs the built hybrid Astro + Cloudflare Worker (dist/server/wrangler.json) in the real Worker runtime
// (wrangler dev: workerd with a local D1 database). Nothing reaches Cloudflare: credentials are removed and
// Wrangler stays offline. Needs dist/server/wrangler.json (npm run build or build:check).
const root = resolve(import.meta.dirname, '../..');
const wrangler = join(root, 'node_modules/wrangler/bin/wrangler.js');
const builtConfig = join(root, 'dist/server/wrangler.json');
const origin = 'https://nheer.com';

test('seed SQL replaces the copied history and recomputes totals', () => {
  const sql = seedSql([{ day: '2026-09-19', path: "/it's", views: '3' }]);
  assert.match(sql, /DELETE FROM page_views_daily WHERE source = 'vercel';/);
  assert.match(sql, /\('2026-09-19', '\/it''s', 'vercel', 3\)/);
  assert.match(sql, /INSERT OR REPLACE INTO page_view_totals/);
  assert.doesNotMatch(seedSql([]), /VALUES/);
  for (const row of [{ day: '2026-9-1', path: '/', views: 1 }, { day: '2026-09-19', path: 'x', views: 1 }, { day: '2026-09-19', path: '/', views: -1 }]) {
    assert.throws(() => seedSql([row]), /Invalid/);
  }
});

test('Postgres-to-D1 migration SQL builder produces idempotent upserts', () => {
  const sql = buildMigrationSql({
    listeningStats: [{ date: '2026-12-06', time_listened: 360000, time_silence_removal: 1200 }],
    dailyStats: [{ date: '2026-12-06', time_listened: 1800, episodes_started: 1, episodes_completed: 1 }],
    podcasts: [{ uuid: 'pod-1', title: "Builder's Radio", author: 'Host', is_subscribed: true, category: 'Technology' }],
    episodes: [{ uuid: 'ep-1', podcast_uuid: 'pod-1', title: 'Episode 1', duration: 1800, played_up_to: 1800, completed: true, first_seen_at: '2026-12-06' }],
    episodeHistory: [{ episode_uuid: 'ep-1', date: '2026-12-06', played_up_to: 1800, delta_seconds: 1800, completed: true }],
    inkyComments: [{ comment: 'Incident #42: all tests pass.', source_type: 'general', source_url: 'general-42' }],
  });
  assert.match(sql, /INSERT INTO listening_stats/);
  assert.match(sql, /Builder''s Radio/);
  assert.match(sql, /INSERT INTO episodes/);
  assert.match(sql, /INSERT INTO inky_comments/);
});

const freePort = () => new Promise((done, fail) => {
  const server = createServer().on('error', fail).listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => done(port));
  });
});

test('the Worker serves static + SSR pages from D1, counts page views, and guards syncs', { skip: !existsSync(builtConfig) && 'needs dist/server/wrangler.json', timeout: 120000 }, async t => {
  const work = mkdtempSync(join(tmpdir(), 'nheer-worker-'));
  const state = join(work, 'state');
  const env = { ...process.env, CI: 'true', CLOUDFLARE_CF_FETCH_ENABLED: 'false', WRANGLER_SEND_METRICS: 'false', XDG_CONFIG_HOME: join(work, 'config'), WRANGLER_LOG_PATH: join(work, 'logs') };
  for (const key of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']) delete env[key];
  const run = args => {
    const result = spawnSync(process.execPath, [wrangler, ...args, '--config', builtConfig, '--local', '--persist-to', state], { cwd: root, env, encoding: 'utf8' });
    assert.equal(result.status, 0, `wrangler ${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
    return result.stdout;
  };
  run(['d1', 'migrations', 'apply', 'nheer']);

  const seed = join(work, 'seed.sql');
  writeFileSync(seed, seedSql([{ day: '2026-09-19', path: '/', views: 40 }, { day: '2026-09-20', path: '/', views: 2 }]));
  run(['d1', 'execute', 'nheer', '--file', seed]);

  // Seed live D1 data (listening, Inky, Hardcover snapshot) so we test real D1 SSR rendering!
  const today = new Date().toISOString().slice(0, 10);
  const d1Seed = join(work, 'd1-site-data.sql');
  const hardcoverSnapshot = JSON.stringify({
    profile: { username: 'nheer', name: 'Niklas', books_count: 1, goals: [{ goal: 12, progress: 1, start_date: '2026-01-01', end_date: '2026-12-31', metric: 'book' }] },
    currentlyReading: [{
      id: 1, rating: null, user_book_reads: [{ started_at: today, progress: 42 }],
      book: { id: 101, title: 'D1 Live Book', slug: 'd1-live-book', pages: 320, contributions: [{ author: { name: 'Cloud Author' } }] },
    }],
    recentlyRead: [],
  });
  const historySql = buildMigrationSql({
    listeningStats: [{ date: today, time_listened: 720000, time_silence_removal: 12000 }],
    dailyStats: [{ date: today, time_listened: 3600, episodes_started: 1, episodes_completed: 1 }],
    podcasts: [{ uuid: 'pod-d1', title: 'D1 Live Podcast', author: 'Worker Host', is_subscribed: true, category: 'Technology' }],
    episodes: [{ uuid: 'ep-d1', podcast_uuid: 'pod-d1', title: 'Running Fully on Cloudflare', duration: 3600, played_up_to: 1800, completed: false, first_seen_at: today }],
    episodeHistory: [{ episode_uuid: 'ep-d1', date: today, played_up_to: 1800, delta_seconds: 1800, completed: false }],
    inkyComments: [{ comment: 'Incident #99: D1 is live from the edge.', source_type: 'general', source_url: 'general-d1-99' }],
  });
  writeFileSync(
    d1Seed,
    `${historySql}\nINSERT OR REPLACE INTO snapshots (key, payload, updated_at) VALUES ('hardcover', '${hardcoverSnapshot.replace(/'/g, "''")}', '${new Date().toISOString()}');\n`,
  );
  run(['d1', 'execute', 'nheer', '--file', d1Seed]);

  const port = await freePort();
  let log = '';
  const dev = spawn(
    process.execPath,
    [
      wrangler, 'dev',
      '--config', builtConfig,
      '--local', '--persist-to', state,
      '--ip', '127.0.0.1', '--port', String(port),
      '--var', 'SITE_TEST_DATA:false',
      '--show-interactive-dev-session=false',
    ],
    { cwd: root, env, detached: true },
  );
  dev.stdout.on('data', chunk => { log += chunk; });
  dev.stderr.on('data', chunk => { log += chunk; });
  t.after(() => {
    try { process.kill(-dev.pid, 'SIGTERM'); } catch {}
    rmSync(work, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${port}`;
  for (let attempt = 0; ; attempt++) {
    try { await fetch(base); break; } catch {
      if (attempt > 200 || dev.exitCode !== null) assert.fail(`wrangler dev did not start\n${log.slice(-3000)}`);
      await new Promise(done => setTimeout(done, 250));
    }
  }
  const get = path => fetch(base + path, { redirect: 'manual' });
  const view = (body, headers = {}) => fetch(`${base}/api/view`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body),
  });

  await t.test('pages, feeds, live D1 SSR, and headers', async () => {
    for (const path of ['/', '/about/', '/posts/', '/reading/', '/listening/', '/projects/', '/projects/focal/', '/rss.xml', '/sitemap.xml', '/robots.txt']) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('x-frame-options'), 'DENY', path);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path);
      assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', path);
    }
    const asset = readdirSync(join(root, 'dist/client/_astro')).find(file => file.endsWith('.js'));
    assert.equal((await get(`/_astro/${asset}`)).headers.get('cache-control'), 'public, max-age=31536000, immutable');
    assert.notEqual((await get('/')).headers.get('cache-control'), 'public, max-age=31536000, immutable');
    // Cloudflare's rules files are read, not served.
    assert.equal((await get('/_headers')).status, 404);
    assert.equal((await get('/_redirects')).status, 404);

    // Live D1 data renders directly on SSR routes and API endpoints.
    const listeningHtml = await (await get('/listening/')).text();
    assert.match(listeningHtml, /D1 Live Podcast/);
    const readingHtml = await (await get('/reading/')).text();
    assert.match(readingHtml, /D1 Live Book/);
    const inkyPayload = await (await get('/api/inky')).json();
    assert.equal(inkyPayload.comments[0]?.comment, 'Incident #99: D1 is live from the edge.');
    const health = await (await get('/build-health.json')).json();
    assert.equal(health.source, 'live');
    assert.equal(health.snapshot, today);
  });

  await t.test('redirects and the 404 page', async () => {
    const expectRedirect = async (path, status, location) => {
      const response = await get(path);
      assert.equal(response.status, status, path);
      assert.equal(new URL(response.headers.get('location'), base).href, new URL(location, base).href, path);
    };
    await expectRedirect('/about', 307, '/about/');
    await expectRedirect('/listening', 307, '/listening/');
    await expectRedirect('/reading', 307, '/reading/');
    await expectRedirect('/projects', 307, '/projects/');
    await expectRedirect('/podcasts', 301, '/listening/');
    await expectRedirect('/podcasts/', 301, '/listening/');
    for (const path of ['/gh/sc', '/gh/sc/', '/gh/speed-comparison']) await expectRedirect(path, 301, 'https://github.com/niklas-heer/speed-comparison');
    const missing = await get('/missing-page-for-worker-test');
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /<html/i);
    assert.equal(missing.headers.get('x-frame-options'), 'DENY');
  });

  await t.test('page views on both static and SSR pages, plus sync endpoint guard', async () => {
    let response = await view({ path: '/' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { views: 43 });
    assert.deepEqual(await (await view({ path: '/' })).json(), { views: 44 });
    assert.deepEqual(await (await view({ path: '/about/' })).json(), { views: 1 });
    assert.deepEqual(await (await view({ path: '/about' })).json(), { views: 2 });
    assert.deepEqual(await (await view({ path: '/listening/' })).json(), { views: 1 });

    // Not counted: other sites, crawlers, non-pages, drafts, malformed requests.
    assert.equal((await view({ path: '/' }, { Origin: 'https://example.com' })).status, 403);
    assert.equal((await fetch(`${base}/api/view`, { method: 'POST', body: '{"path":"/"}' })).status, 403);
    assert.equal((await view({ path: '/' }, { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' })).status, 204);
    for (const path of ['/missing-page', '/rss.xml', '/drafts/x', '//example.com', '/a/../b', '/?x=1', 'about', 42]) {
      assert.ok([400, 404].includes((await view({ path })).status), String(path));
    }
    assert.equal((await view('not json')).status, 400);
    assert.equal((await view({ path: '/', pad: 'x'.repeat(2000) })).status, 413);
    assert.equal((await get('/api/view')).status, 405);
    assert.equal((await get('/api/other')).status, 404);
    // Manual sync stays closed when SYNC_TRIGGER_SECRET is not set.
    assert.equal((await fetch(`${base}/api/sync`, { method: 'POST' })).status, 404);

    const rows = JSON.parse(run(['d1', 'execute', 'nheer', '--json', '--command',
      "SELECT path, source, SUM(views) AS views FROM page_views_daily GROUP BY path, source ORDER BY path, source"]))[0].results;
    assert.deepEqual(rows, [
      { path: '/', source: 'vercel', views: 42 },
      { path: '/', source: 'worker', views: 2 },
      { path: '/about', source: 'worker', views: 2 },
      { path: '/listening', source: 'worker', views: 1 },
    ]);

    // Seeding again replaces the copied history and keeps the counted views.
    run(['d1', 'execute', 'nheer', '--file', seed]);
    const totals = JSON.parse(run(['d1', 'execute', 'nheer', '--json', '--command', 'SELECT path, views FROM page_view_totals ORDER BY path']))[0].results;
    assert.deepEqual(totals, [{ path: '/', views: 44 }, { path: '/about', views: 2 }, { path: '/listening', views: 1 }]);
  });
});
