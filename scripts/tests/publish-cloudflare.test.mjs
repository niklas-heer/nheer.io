import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('the Cloudflare publisher refuses sample-data builds and missing credentials before invoking Wrangler', async t => {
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
