import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const unavailableDatabase = 'postgres://unused:unused@127.0.0.1:1/unavailable?connect_timeout=1';

test('管理服務在資料庫不可連線時不開始監聽', () => {
  const result = spawnSync(process.execPath, ['--experimental-strip-types', 'src/admin-server.ts'], {
    cwd: project, env: { ...process.env, DATABASE_URL: unavailableDatabase,
      EVENT_RADAR_ADMIN_PASSWORD: 'local-test-password-only' },
    encoding: 'utf8', timeout: 10_000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /無法連接資料庫/);
  assert.doesNotMatch(result.stdout, /listening on/);
});

test('資料庫中斷時公開服務仍啟動：存活探測與導覽可用，資料查詢回 503，SIGTERM 正常結束', async () => {
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  const child = spawn(process.execPath, ['--experimental-strip-types', 'src/server.ts'], {
    cwd: project, env: { ...process.env, DATABASE_URL: unavailableDatabase, PORT: String(port), HOST: '127.0.0.1',
      PUBLIC_BASE_URL: 'https://host.example', CANONICAL_BASE_URL: 'https://main.example/site/' },
    stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise<void>((resolve, reject) => {
      child.stdout.on('data', (chunk: Buffer) => { if (/listening on/.test(chunk.toString())) resolve(); });
      child.once('exit', () => reject(new Error('服務提前結束')));
    });
    const status = async (path: string) => (await fetch(`http://127.0.0.1:${port}${path}`)).status;
    assert.equal(await status('/live'), 200);
    assert.equal(await status('/guides/ntmofa.html'), 200);
    const guide = await (await fetch(`http://127.0.0.1:${port}/en/guides/ntmofa.html`)).text();
    assert.ok(guide.includes('rel="canonical" href="https://main.example/site/en/guides/ntmofa.html"'));
    assert.ok(guide.includes('hreflang="zh-Hant" href="https://main.example/site/guides/ntmofa.html"'));
    assert.equal(await status('/sitemap.xml'), 404, '網站地圖只由正式網址提供');
    assert.equal(await status('/health'), 503);
    for (const path of ['/exhibitions?q=%00', '/exhibitions?asOf=0000-01-01']) assert.equal(await status(path), 400, path);
    assert.equal(await status(`/exhibitions/${'-'.repeat(36)}`), 404);
    const head = await fetch(`http://127.0.0.1:${port}/`, { method: 'HEAD' });
    assert.notEqual(head.status, 405);
    assert.equal(head.headers.get('x-content-type-options'), 'nosniff');
    const search = await fetch(`http://127.0.0.1:${port}/exhibitions`);
    assert.equal(search.status, 503);
    assert.equal(search.headers.get('retry-after'), '60');
    assert.doesNotMatch(await search.text(), /unused|127\.0\.0\.1/);
    const exited = new Promise<number | null>((resolve) => child.once('exit', (code) => resolve(code)));
    child.kill('SIGTERM');
    if (process.platform !== 'win32') assert.equal(await exited, 0);
  } finally { child.kill('SIGKILL'); }
});
