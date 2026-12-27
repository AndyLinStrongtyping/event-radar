import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { museumTickets } from '../src/ticketing.ts';
import { selectHostels, isHostel, cleanName } from '../scripts/update-hostels.mjs';
import { planRoute } from '../web/trip.js';

const read = (path ) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const travel = JSON.parse(await read('data/travel.json'));
const guideIds = (await readdir(new URL('../web/guides/', import.meta.url))).map((name) => name.replace('.html', '')).sort();

test('路線費用只加總已核對票價，未核對的路段會標示', () => {
  assert.deepEqual(Object.keys(travel.venues).sort(), guideIds);
  const palace = planRoute(travel, 'npm-north', 'tpe');
  assert.deepEqual([palace.low, palace.high, palace.partial], [200, 200, false]);
  const direct = planRoute(travel, 'npm-north', 'tsa');
  assert.deepEqual([direct.low, direct.steps.length], [45, 2]);
  const science = planRoute(travel, 'nmns', 'tpe');
  assert.deepEqual([science.low, science.high, science.partial], [585, 605, true]);
  assert.equal(planRoute(travel, 'nstm', 'khh').low, 57);
  assert.ok(planRoute(travel, 'okinawa-churaumi', 'tpe').island);
  for (const venue of Object.keys(travel.venues)) for (const origin of Object.keys(travel.origins)) {
    const plan = planRoute(travel, venue, origin);
    assert.ok(plan.island || plan.steps.length, `${origin} → ${venue}`);
    for (const step of plan.steps) assert.ok(step.hsr || (step.text.en && step.text.zh));
    for (const step of plan.steps) if (step.fare) assert.ok(step.fare[0] <= step.fare[1]);
  }
});

test('旅宿清單排除未登記與停業者，資料異常時不覆寫', () => {
  const hotel = (id , extra = {}) => ({ HotelID: id, HotelName: `Hostel ${id}`, HotelLicenseNumber: '臺北市旅館1號', PositionLat: 25.048, PositionLon: 121.517,
    ServiceStatus: 1, PostalAddress: { City: 'Taipei', StreetAddress: 'No. 1' }, WebsiteURL: '', ...extra });
  const filler = Array.from({ length: 8000 }, (_, index) => hotel(`F${index}`, { HotelName: 'Grand Hotel', PositionLat: 24 }));
  const make = (rows) => ({ UpdateTime: '2026-12-26T02:31:14+08:00', Hotels: [...filler, ...rows] });
  const rows = [hotel('ok', { HotelName: "Let& #39;s <b>hostel" }), hotel('closed', { ServiceStatus: 2 }), hotel('unlicensed', { HotelLicenseNumber: '' }), hotel('js', { WebsiteURL: 'javascript:alert(1)' })];
  const zh = rows.map((row) => ({ ...row, HotelName: `${row.HotelID}青旅` }));
  const result = selectHostels(make(rows), make(zh));
  assert.deepEqual(result.areas['taipei-main'].hostels.map((row) => row.id), ['js', 'ok']);
  assert.equal(result.areas['taipei-main'].hostels[0].website, null);
  assert.equal(cleanName("Let& #39;s <b>hostel"), "Let's bhostel");
  assert.equal(isHostel('Mu Hotel', '野趣旅舍'), false);
  assert.throws(() => selectHostels({ Hotels: rows, UpdateTime: '2026-12-26' }, { Hotels: zh }), /筆數異常/);
});

test('英文票價、展名與導覽和中文資料一致', async () => {
  const { venues } = await import('../frontend/src/en/venues.ts');
  assert.deepEqual(venues.map((venue) => venue.id).sort(), guideIds);
  for (const venue of venues) {
    const ticket = museumTickets[venue.id];
    if (!ticket) continue;
    assert.equal(venue.ticket.checkedOn, ticket.checkedOn, venue.id);
    const amounts = ticket.price.match(/NT\$[\d,]+/g) ?? [];
    if (amounts.length) assert.ok(amounts.includes(venue.ticket.price), `${venue.id} 票價不一致`);
    else assert.equal(venue.ticket.price, 'Free');
  }
  const names = JSON.parse(await read('data/exhibition-names-en.json')).items;
  for (const [title, name] of Object.entries(names)) assert.doesNotMatch(`${name.en}${name.where}`, /\p{Script=Han}/u, title);
});

test('每篇英文導覽都已重新產生，且與中文頁互相切換', async () => {
  const { guides } = await import('../scripts/english-guides-content.mjs');
  const { renderGuide } = await import('../scripts/build-english-guides.mjs');
  for (const id of guideIds) {
    const english = await read(`web/en/guides/${id}.html`);
    assert.equal(english, renderGuide(id, guides[id]), `${id}：請執行 npm run build:guides:en`);
    assert.match(english, new RegExp(`href="/guides/${id}\\.html" lang="zh-Hant"`));
    assert.match(await read(`web/guides/${id}.html`), new RegExp(`href="/en/guides/${id}\\.html" lang="en"`));
  }
});
