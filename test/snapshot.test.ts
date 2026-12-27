import test from 'node:test';
import assert from 'node:assert/strict';
import { daysLeft, searchSnapshot, type SnapshotExhibition } from '../frontend/src/snapshot.ts';

const row = (id: string, startDate: string, endDate: string, extra: Partial<SnapshotExhibition> = {}): SnapshotExhibition =>
  ({ id, title: `展覽${id}`, museumId: 'ntmofa', museumName: '國立臺灣美術館', city: '臺中市', startDate, endDate,
    isSample: false, admissionStatus: 'unknown', exhibitionStatus: 'stale', ...extra });
const rows = [row('a', '2026-10-01', '2026-12-27'), row('b', '2026-11-01', '2027-02-28'),
  row('c', '2027-01-05', '2027-03-01', { admissionStatus: 'free' }), row('d', '2026-01-01', '2026-02-01'),
  row('e', '2026-10-01', '2027-02-01', { isSample: true })];
const ids = (query: string) => searchSnapshot(rows, new URLSearchParams(query), '2026-12-27').items.map((item) => item.id);

test('備份搜尋與 API 使用相同狀態、排序與測試資料規則', () => {
  assert.deepEqual(ids(''), ['a', 'b', 'c']);
  assert.deepEqual(ids('status=ongoing'), ['a', 'b']);
  assert.deepEqual(ids('status=upcoming'), ['c']);
  assert.deepEqual(ids('status=ended'), ['d']);
  assert.deepEqual(ids('status=all'), ['c', 'b', 'a', 'd']);
  assert.deepEqual(ids('asOf=2026-12-28&status=ongoing'), ['b']);
  assert.deepEqual(ids('admission=free'), ['c']);
  assert.equal(searchSnapshot(rows, new URLSearchParams(), '2027-01-06').items.at(-1)!.exhibitionStatus, 'ongoing',
    '狀態須依當天重算，不能沿用備份時的狀態');
});

test('關鍵字可找館名與城市，台／臺視為相同，分頁保留總數', () => {
  assert.equal(ids('q=台中').length, 3);
  assert.equal(ids('q=臺灣美術館').length, 3);
  assert.deepEqual(ids('q=奇美'), []);
  const page = searchSnapshot(rows, new URLSearchParams('limit=1&offset=1'), '2026-12-27');
  assert.deepEqual([page.items[0].id, page.total], ['b', 3]);
});

test('剩餘天數含當天；未開展與已結束不顯示', () => {
  assert.equal(daysLeft('2026-10-01', '2026-12-27', '2026-12-27'), 1);
  assert.equal(daysLeft('2026-10-01', '2027-01-03', '2026-12-27'), 8);
  assert.equal(daysLeft('2027-01-01', '2027-02-01', '2026-12-27'), null);
  assert.equal(daysLeft('2026-01-01', '2026-02-01', '2026-12-27'), null);
});
