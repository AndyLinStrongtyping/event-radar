// Completes the GitHub Pages build after `npm run build:web`: static guides, images and,
// when DATABASE_URL is available, a dated copy of the public API for backend outages.
import { spawn } from 'node:child_process';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { rewriteForBase, snapshotIsUsable } from './pages-html.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = `${root}web/react-build/`;
const base = process.env.VITE_BASE_PATH?.trim() || '/';
const canonical = process.env.VITE_CANONICAL_URL?.trim() || null;

await cp(`${root}web/assets`, `${out}assets`, { recursive: true });
await mkdir(`${out}guides`, { recursive: true });
await mkdir(`${out}en/guides`, { recursive: true });
const pages = ['photo-credits.html', 'privacy.html',
  ...(await readdir(`${root}web/guides`)).filter((name) => name.endsWith('.html')).flatMap((name) => [`guides/${name}`, `en/guides/${name}`])];
for (const page of pages) {
  await writeFile(`${out}${page}`, rewriteForBase(await readFile(`${root}web/${page}`, 'utf8'), base, canonical, page));
}
await writeFile(`${out}styles.css`, (await readFile(`${root}web/styles.css`, 'utf8'))
  .replace(/url\((['"]?)\/(?!\/)/g, `url($1${base}`));
for (const file of ['transport.js', 'back-to-top.js', 'trip.js', 'trip.css', 'visit-plan.js']) await cp(`${root}web/${file}`, `${out}${file}`);
for (const file of ['chimei-activities.json', 'travel.json', 'hostels.json']) await cp(`${root}data/${file}`, `${out}${file}`);

async function exportFromDatabase() {
  const port = 4398;
  const server = spawn(process.execPath, ['--experimental-strip-types', 'src/server.ts'],
    { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: 'ignore' });
  try {
    const get = async (path) => {
      const response = await fetch(`http://127.0.0.1:${port}${path}`, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`${path.split('?')[0]} HTTP ${response.status}`);
      return response.json();
    };
    for (let attempt = 1; ; attempt++) {
      try { await get('/live'); break; }
      catch (error) { if (attempt === 20) throw error; await new Promise((done) => setTimeout(done, 250)); }
    }
    const museums = await get('/museums');
    const exhibitions = [];
    for (;;) {
      const page = await get(`/exhibitions?status=all&limit=100&offset=${exhibitions.length}`);
      exhibitions.push(...page.items);
      if (!page.items.length || exhibitions.length >= page.total) break;
    }
    const performances = await get('/performances?period=upcoming&limit=100');
    return { generatedAt: new Date().toISOString(), museums, exhibitions, performances };
  } finally { server.kill(); }
}

async function previouslyPublished() {
  const url = process.env.PREVIOUS_SNAPSHOT_URL;
  if (!url) return null;
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  return response.ok ? response.json() : null;
}

let snapshot = null;
for (const [label, load] of [['資料庫', process.env.DATABASE_URL ? exportFromDatabase : async () => null],
  ['上一次發布', previouslyPublished]]) {
  try {
    const candidate = await load();
    if (snapshotIsUsable(candidate)) { snapshot = candidate; process.stdout.write(`資料備份來源：${label}\n`); break; }
  } catch (error) { process.stderr.write(`${label}備份無法取得：${error instanceof Error ? error.message : error}\n`); }
}
if (snapshot) {
  const { items } = JSON.parse(await readFile(`${root}data/exhibition-names-en.json`, 'utf8'));
  const missing = snapshot.exhibitions.filter((row) => !row.isSample && row.exhibitionStatus !== 'ended' && !Object.hasOwn(items, row.title));
  if (missing.length) process.stderr.write(`::warning::英文版尚無展名：${missing.map((row) => row.title).join('；')}\n`);
  await writeFile(`${out}snapshot.json`, JSON.stringify(snapshot));
  process.stdout.write(`已寫入 ${snapshot.exhibitions.length} 筆展覽備份（${snapshot.generatedAt}）。\n`);
} else process.stderr.write('::warning::沒有可用的展覽資料備份；後端中斷時頁面只會提供館方連結。\n');
