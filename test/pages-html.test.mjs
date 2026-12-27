import test from 'node:test';
import assert from 'node:assert/strict';
import { rewriteForBase, snapshotIsUsable } from '../scripts/pages-html.mjs';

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
