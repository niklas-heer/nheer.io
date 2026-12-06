import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { packageVercel } from '../package-vercel.mjs';

test('Vercel package preserves tested assets, routes, redirects, 404 and static page counters', async t => {
  const root = await mkdtemp(join(tmpdir(), 'nheer-vercel-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'dist/posts/example'), { recursive: true });
  for (const file of ['index.html', '404.html', 'posts/example/index.html', 'cv.pdf', '_headers', '_redirects']) {
    await writeFile(join(root, 'dist', file), 'unchanged-' + file);
  }
  await writeFile(join(root, 'dist/build-health.json'), JSON.stringify({ source: 'sample' }));
  await packageVercel({ root });
  const output = join(root, '.vercel/output');
  assert.equal(await readFile(join(output, 'static/cv.pdf'), 'utf8'), 'unchanged-cv.pdf');
  // Cloudflare's rules files would be served as plain files on Vercel.
  for (const file of ['_headers', '_redirects']) await assert.rejects(readFile(join(output, 'static', file)), { code: 'ENOENT' });
  const { routes } = JSON.parse(await readFile(join(output, 'config.json'), 'utf8'));
  const route = path => routes.find(route => route.dest && route.src && new RegExp(`^(?:${route.src})$`).test(path));
  assert.equal(route('/').dest, '/index.html');
  assert.equal(route('/posts/example').dest, '/posts/example/index.html');
  assert.equal(route('/posts/example/').dest, '/posts/example/index.html');
  assert.equal(routes.at(-1).status, 404);
  const cache = path => routes.find(route => route.headers?.['Cache-Control'] && new RegExp(route.src).test(path))?.headers['Cache-Control'];
  assert.equal(cache('/_astro/page.Df3cxLSt.js'), 'public, max-age=31536000, immutable');
  assert.equal(cache('/posts/example/'), undefined);
  assert.equal(cache('/build-health.json'), undefined);
  // The header route must fall through to the filesystem, which then serves the file.
  const cacheRoute = routes.findIndex(route => route.headers?.['Cache-Control']);
  assert.equal(routes[cacheRoute].continue, true);
  assert.ok(cacheRoute < routes.findIndex(route => route.handle === 'filesystem'));
  assert.equal(routes.find(route => route.status === 301).headers.Location, 'https://github.com/niklas-heer/speed-comparison');
  assert.equal(routes.find(route => route.src === '^/podcasts/?$').headers.Location, '/listening/');
  await assert.rejects(readFile(join(output, 'functions/api/views.func/index.mjs')), { code: 'ENOENT' });
  // Repackaging removes stale files from previous builds.
  await writeFile(join(output, 'static/stale.txt'), 'stale');
  await packageVercel({ root });
  await assert.rejects(readFile(join(output, 'static/stale.txt')), { code: 'ENOENT' });
});

test('the Vercel publisher refuses sample-data builds before invoking the CLI', async t => {
  const root = await mkdtemp(join(tmpdir(), 'nheer-no-publish-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'dist'));
  await writeFile(join(root, 'dist/build-health.json'), JSON.stringify({ source: 'sample', snapshot: new Date().toISOString() }));
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../publish-vercel.mjs', import.meta.url))], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, VERCEL_TOKEN: 'test-secret', VERCEL_ORG_ID: 'team_test', VERCEL_PROJECT_ID: 'prj_test' },
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /requires a live-data build/);
  assert.doesNotMatch(result.stderr, /test-secret/);
  await assert.rejects(readFile(join(root, '.vercel/output/config.json')), { code: 'ENOENT' });
});

test('the Cloudflare publisher refuses sample-data builds before invoking Wrangler', async t => {
  const root = await mkdtemp(join(tmpdir(), 'nheer-no-publish-cf-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'dist/server'), { recursive: true });
  await mkdir(join(root, 'dist/client/component-preview'), { recursive: true });
  await mkdir(join(root, 'dist/client/about'), { recursive: true });
  await writeFile(join(root, 'dist/server/entry.mjs'), 'export default {};');
  await writeFile(join(root, 'dist/client/404.html'), '<html></html>');
  await writeFile(join(root, 'dist/client/about/index.html'), '<p data-page-views></p>');
  await writeFile(join(root, 'dist/client/component-preview/index.html'), '<html></html>');
  const script = fileURLToPath(new URL('../publish-cloudflare.mjs', import.meta.url));
  const publish = env => spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } });
  let result = publish({ CLOUDFLARE_API_TOKEN: '', CLOUDFLARE_ACCOUNT_ID: '' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Publishing needs CLOUDFLARE_API_TOKEN/);
  result = publish({ CLOUDFLARE_API_TOKEN: 'test-secret', CLOUDFLARE_ACCOUNT_ID: 'test-account' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /requires a production build without SITE_TEST_DATA/);
  assert.doesNotMatch(result.stderr + result.stdout, /test-secret/);
  await assert.rejects(readFile(join(root, '.wrangler/logs')), { code: 'ENOENT' });
});
