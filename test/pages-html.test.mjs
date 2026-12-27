import test from 'node:test';
import assert from 'node:assert/strict';
import { rewriteForBase, sitemapXml, snapshotIsUsable } from '../scripts/pages-html.mjs';

test('GitHub Pages 導覽頁改用子路徑並保留 canonical；殘缺備份不發布', () => {
  const html = rewriteForBase('<head></head><a href="/#guides"><img src=\'/assets/x.jpg\'><a href="https://a.tw/"><a href="//cdn">',
    '/event-radar/', 'https://example.org/', 'guides/a.html');
  assert.match(html, /href="\/event-radar\/#guides"/);
  assert.match(html, /src='\/event-radar\/assets\/x\.jpg'/);
  assert.match(html, /href="https:\/\/a\.tw\/"/);
  assert.match(html, /href="\/\/cdn"/);
  assert.match(html, /rel="canonical" href="https:\/\/example\.org\/guides\/a\.html"/);
  assert.equal(snapshotIsUsable({ generatedAt: '2026-12-27T00:00:00Z', museums: { items: [1] }, exhibitions: [], performances: { items: [] } }), false);
  assert.equal(snapshotIsUsable(null), false);
});

test('正式站頁面可收錄，中英互相標示；預覽建置仍禁止收錄', () => {
  const root = 'https://example.org/site/';
  const html = rewriteForBase('<head></head>', '/site/', root, 'en/guides/a.html', { translated: true });
  assert.doesNotMatch(html, /noindex/);
  assert.ok(html.includes('rel="canonical" href="https://example.org/site/en/guides/a.html"'));
  assert.ok(html.includes('hreflang="zh-Hant" href="https://example.org/site/guides/a.html"'));
  assert.ok(html.includes('hreflang="en" href="https://example.org/site/en/guides/a.html"'));
  assert.match(rewriteForBase('<head></head>', '/site/', root, 'a.html', { noindex: true }), /noindex/);
  assert.match(sitemapXml(['', 'en/'], root), /<loc>https:\/\/example\.org\/site\/<\/loc>[\s\S]*<loc>https:\/\/example\.org\/site\/en\/<\/loc>/);
});
