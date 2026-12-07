import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

// Runs the built hybrid Astro + Cloudflare Worker (dist/server/wrangler.json) in the real Worker runtime
// (wrangler dev: workerd with a local D1 database). Nothing reaches Cloudflare: credentials are removed and
// Wrangler stays offline. Needs dist/server/wrangler.json (npm run build or build:check).
const root = resolve(import.meta.dirname, '../..');
const wrangler = join(root, 'node_modules/wrangler/bin/wrangler.js');
const builtConfig = join(root, 'dist/server/wrangler.json');
const origin = 'https://nheer.com';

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

  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const hardcoverSnapshot = JSON.stringify({
    profile: { username: 'nheer', name: 'Niklas', books_count: 1, goals: [{ goal: 12, progress: 1, start_date: '2026-01-01', end_date: '2026-12-31', metric: 'book' }] },
    currentlyReading: [{
      id: 1, rating: null, user_book_reads: [{ started_at: today, progress: 42 }],
      book: { id: 101, title: 'D1 Live Book', slug: 'd1-live-book', pages: 320, contributions: [{ author: { name: 'Cloud Author' } }] },
    }],
    recentlyRead: [],
  });
  const seed = join(work, 'd1-site-data.sql');
  writeFileSync(
    seed,
    [
      "INSERT INTO page_views_daily (day, path, source, views) VALUES ('2026-09-19', '/', 'vercel', 40), ('2026-09-20', '/', 'vercel', 2);",
      "INSERT INTO page_view_totals (path, views) VALUES ('/', 42);",
      `INSERT INTO listening_stats (date, time_listened, time_silence_removal) VALUES ('${today}', 720000, 12000);`,
      `INSERT INTO daily_stats (date, time_listened, episodes_started, episodes_completed) VALUES ('${today}', 3600, 1, 1);`,
      "INSERT INTO podcasts (uuid, title, author, category, is_subscribed) VALUES ('pod-d1', 'D1 Live Podcast', 'Worker Host', 'Technology', 1);",
      `INSERT INTO episodes (uuid, podcast_uuid, title, duration, played_up_to, first_seen_at, completed) VALUES ('ep-d1', 'pod-d1', 'Running Fully on Cloudflare', 3600, 1800, '${today}', 0);`,
      "INSERT INTO inky_comments (comment, source_type, source_url, is_active) VALUES ('Incident #99: D1 is live from the edge.', 'general', 'general-d1-99', 1);",
      `INSERT INTO snapshots (key, payload, updated_at) VALUES ('hardcover', '${hardcoverSnapshot.replace(/'/g, "''")}', '${nowIso}');`,
    ].join('\n'),
  );
  run(['d1', 'execute', 'nheer', '--file', seed]);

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
    assert.equal((await get('/_headers')).status, 404);
    assert.equal((await get('/_redirects')).status, 404);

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
    assert.equal((await fetch(`${base}/api/sync`, { method: 'POST' })).status, 404);

    const rows = JSON.parse(run(['d1', 'execute', 'nheer', '--json', '--command',
      "SELECT path, source, SUM(views) AS views FROM page_views_daily GROUP BY path, source ORDER BY path, source"]))[0].results;
    assert.deepEqual(rows, [
      { path: '/', source: 'vercel', views: 42 },
      { path: '/', source: 'worker', views: 2 },
      { path: '/about', source: 'worker', views: 2 },
      { path: '/listening', source: 'worker', views: 1 },
    ]);
  });
});
