// Refreshes data/hostels.json from the Tourism Administration's open lodging register
// (政府資料開放授權條款第1版). Hostels missing from the current register drop out by themselves.
// Usage: node scripts/update-hostels.mjs [output]; HOSTEL_DATA_DIR reads already unzipped files.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const datasetPage = 'https://data.gov.tw/dataset/73280';
const files = 'https://media.taiwan.net.tw/XMLReleaseAll_public/v2.0';
const perBase = 6;
/** Where a visitor would realistically sleep; distances are straight lines from this point. */
export const bases = {
  'taipei-main': { name: 'Taipei Main Station', nameZh: '臺北車站', lat: 25.0478, lon: 121.5170, radius: 2.5 },
  'taichung-west': { name: 'the National Museum of Natural Science', nameZh: '科博館', lat: 24.1573, lon: 120.6660, radius: 4 },
  'chiayi-station': { name: 'Chiayi Railway Station', nameZh: '臺鐵嘉義站', lat: 23.4791, lon: 120.4411, radius: 3 },
  'tainan-station': { name: 'Tainan Railway Station', nameZh: '臺鐵臺南站', lat: 22.9971, lon: 120.2127, radius: 3 },
  'kaohsiung-main': { name: 'Kaohsiung Main Station', nameZh: '高雄車站', lat: 22.6394, lon: 120.3021, radius: 3 },
  'hengchun': { name: 'Hengchun Old Town', nameZh: '恆春古城', lat: 22.0040, lon: 120.7440, radius: 9 },
  'magong': { name: 'central Magong', nameZh: '馬公市區', lat: 23.5655, lon: 119.5663, radius: 4 },
};

export function kilometres(a, b) {
  const rad = (value) => value * Math.PI / 180;
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export function cleanName(value) {
  return String(value ?? '').replace(/&\s*#0?39;/g, "'").replace(/&\s*amp;/g, '&').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
}
export function isHostel(nameEn, nameZh) {
  return /hostel|backpack|capsule/i.test(nameEn) || /青年旅[館舍店]|青旅|背包|膠囊/.test(nameZh);
}

/** Never publishes an empty or suspiciously short register: the caller keeps the previous file instead. */
export function selectHostels(english, chinese, checkedAt = new Date()) {
  if (!Array.isArray(english?.Hotels) || !Array.isArray(chinese?.Hotels)
    || Math.min(english.Hotels.length, chinese.Hotels.length) < 8000) throw new Error('旅宿登記資料筆數異常，保留上一版');
  const updated = Date.parse(english.UpdateTime);
  if (Number.isNaN(updated)) throw new Error('旅宿登記資料沒有更新時間');
  const zhById = new Map(chinese.Hotels.map((hotel) => [hotel.HotelID, hotel]));
  const candidates = [];
  for (const hotel of english.Hotels) {
    const zh = zhById.get(hotel.HotelID);
    const name = cleanName(hotel.HotelName);
    const nameZh = cleanName(zh?.HotelName);
    const at = { lat: Number(hotel.PositionLat), lon: Number(hotel.PositionLon) };
    if (hotel.ServiceStatus !== 1 || !hotel.HotelLicenseNumber || !name || !nameZh || !at.lat || !at.lon || !isHostel(name, nameZh)) continue;
    let website = null;
    try { const url = new URL(hotel.WebsiteURL); if (url.protocol === 'https:') website = url.href; } catch { /* none given */ }
    const city = zh.PostalAddress ?? {};
    candidates.push({ id: hotel.HotelID, name, nameZh, address: cleanName(hotel.PostalAddress?.StreetAddress),
      addressZh: cleanName(`${city.City ?? ''}${city.Town ?? ''}${city.StreetAddress ?? ''}`), licence: cleanName(hotel.HotelLicenseNumber), website, at });
  }
  const areas = {};
  for (const [id, base] of Object.entries(bases)) {
    const seen = new Set();
    const near = candidates.map(({ at, ...hostel }) => ({ ...hostel, km: Math.round(kilometres(base, at) * 10) / 10 }))
      .filter((hostel) => hostel.km <= base.radius).sort((a, b) => a.km - b.km || a.id.localeCompare(b.id))
      .filter((hostel) => !seen.has(hostel.nameZh) && seen.add(hostel.nameZh));
    areas[id] = { from: base.name, fromZh: base.nameZh, total: near.length, hostels: near.slice(0, perBase) };
  }
  if (!Object.values(areas).some((area) => area.total)) throw new Error('沒有找到任何背包旅館，保留上一版');
  return { source: datasetPage, sourceUpdatedAt: new Date(updated).toISOString(), checkedAt: checkedAt.toISOString(), areas };
}

async function register(language, directory) {
  let text;
  if (process.env.HOSTEL_DATA_DIR) text = await readFile(`${process.env.HOSTEL_DATA_DIR}/${language}.json`, 'utf8');
  else {
    const response = await fetch(`${files}/${language}/Hotel-json.zip`, { signal: AbortSignal.timeout(90_000) });
    if (!response.ok) throw new Error(`旅宿登記資料 HTTP ${response.status}`);
    const zip = `${directory}/${language}.zip`;
    await writeFile(zip, Buffer.from(await response.arrayBuffer()));
    text = execFileSync('unzip', ['-p', zip, 'HotelList.json'], { maxBuffer: 200 * 1024 * 1024, encoding: 'utf8' });
  }
  return JSON.parse(text.replace(/^\uFEFF/, ''));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = process.argv[2] ?? fileURLToPath(new URL('../data/hostels.json', import.meta.url));
  const directory = await mkdtemp(`${tmpdir()}/hostels-`);
  const result = selectHostels(await register('En', directory), await register('Zh_tw', directory));
  await writeFile(output, `${JSON.stringify(result, null, 1)}\n`);
  process.stdout.write(`${Object.entries(result.areas).map(([id, area]) => `${id} ${area.total}`).join('、')}\n`);
}
