const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const root = join(__dirname, 'web');
const port = Number(process.env.PORT || 4180);
const files = {
  '/assets/zuojhen-evolution-hall-user.jpg': ['assets/zuojhen-evolution-hall-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-evolution-path-user.jpg': ['assets/zuojhen-evolution-path-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-evolution-tree-user.jpg': ['assets/zuojhen-evolution-tree-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-ammonite-model-user.jpg': ['assets/zuojhen-ammonite-model-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-ammonite-fossils-user.jpg': ['assets/zuojhen-ammonite-fossils-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-crocodile-user.jpg': ['assets/zuojhen-crocodile-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-elephant-user.jpg': ['assets/zuojhen-elephant-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-deer-user.jpg': ['assets/zuojhen-deer-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-shark-jaw-user.jpg': ['assets/zuojhen-shark-jaw-user.jpg', 'image/jpeg'],
  '/explore/collections/': ['react-build/explore/collections/index.html', 'text/html; charset=utf-8'],
  ...Object.fromEntries(['bell', 'ewer', 'music', 'map', 'coins', 'chip', 'buffalo', 'mummy', 'switchboard', 'crocodile', 'rhino', 'theater', 'beluga-3d', 'whaleshark-3d', 'beluga-3d-aged-v2', 'whaleshark-3d-aged-v2'].map((name) => [`/assets/atlas-${name}.webp`, [`assets/atlas-${name}.webp`, 'image/webp']])),
  '/': ['react-build/index.html', 'text/html; charset=utf-8'],
  '/explore/ocean/': ['react-build/explore/ocean/index.html', 'text/html; charset=utf-8'],
  '/explore/fossils/': ['react-build/explore/fossils/index.html', 'text/html; charset=utf-8'],
  '/guides/chimei.html': ['guides/chimei.html', 'text/html; charset=utf-8'],
  '/guides/nmns.html': ['guides/nmns.html', 'text/html; charset=utf-8'],
  '/guides/ntm.html': ['guides/ntm.html', 'text/html; charset=utf-8'],
  '/guides/nmth.html': ['guides/nmth.html', 'text/html; charset=utf-8'],
  '/guides/npm-south.html': ['guides/npm-south.html', 'text/html; charset=utf-8'],
  '/guides/npm-north.html': ['guides/npm-north.html', 'text/html; charset=utf-8'],
  '/guides/nmmba.html': ['guides/nmmba.html', 'text/html; charset=utf-8'],
  '/guides/okinawa-churaumi.html': ['guides/okinawa-churaumi.html', 'text/html; charset=utf-8'],
  '/guides/penghu-fossil.html': ['guides/penghu-fossil.html', 'text/html; charset=utf-8'],
  '/guides/zuojhen-fossil.html': ['guides/zuojhen-fossil.html', 'text/html; charset=utf-8'],
  '/guides/nstm.html': ['guides/nstm.html', 'text/html; charset=utf-8'],
  '/guides/ntsec.html': ['guides/ntsec.html', 'text/html; charset=utf-8'],
  '/guides/ntmofa.html': ['guides/ntmofa.html', 'text/html; charset=utf-8'],
  '/guides/ntt.html': ['guides/ntt.html', 'text/html; charset=utf-8'],
  '/photo-credits.html': ['photo-credits.html', 'text/html; charset=utf-8'],
  '/chimei-activities.json': ['../data/chimei-activities.json', 'application/json; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/transport.js': ['transport.js', 'text/javascript; charset=utf-8'],
  '/back-to-top.js': ['back-to-top.js', 'text/javascript; charset=utf-8'],
  '/assets/hero-ruins.png': ['assets/hero-ruins.png', 'image/png'],
  '/assets/egypt-writing-user.jpg': ['assets/egypt-writing-user.jpg', 'image/jpeg'],
  '/assets/nstm-switchboard.jpg': ['assets/nstm-switchboard.jpg', 'image/jpeg'],
  '/assets/nmns-mummy-commons.jpg': ['assets/nmns-mummy-commons.jpg', 'image/jpeg'],
  '/assets/nmns-dinosaur-user.jpg': ['assets/nmns-dinosaur-user.jpg', 'image/jpeg'],
  '/assets/nmns-amethyst-user.jpg': ['assets/nmns-amethyst-user.jpg', 'image/jpeg'],
  '/assets/nmns-fluorescent-minerals-user.jpg': ['assets/nmns-fluorescent-minerals-user.jpg', 'image/jpeg'],
  '/assets/chimei-instrument-hall-commons.jpg': ['assets/chimei-instrument-hall-commons.jpg', 'image/jpeg'],
  '/assets/npm-south-building-commons.jpg': ['assets/npm-south-building-commons.jpg', 'image/jpeg'],
  '/assets/npm-north-building-commons.jpg': ['assets/npm-north-building-commons.jpg', 'image/jpeg'],
  '/assets/nmmba-kelp-commons.jpg': ['assets/nmmba-kelp-commons.jpg', 'image/jpeg'],
  '/assets/okinawa-churaumi-commons.jpg': ['assets/okinawa-churaumi-commons.jpg', 'image/jpeg'],
  '/assets/species-formosan-salmon-commons.jpg': ['assets/species-formosan-salmon-commons.jpg', 'image/jpeg'],
  '/assets/species-beluga-commons.jpg': ['assets/species-beluga-commons.jpg', 'image/jpeg'],
  '/assets/species-nmmba-penguins-commons.jpg': ['assets/species-nmmba-penguins-commons.jpg', 'image/jpeg'],
  '/assets/species-churaumi-whale-shark-commons.jpg': ['assets/species-churaumi-whale-shark-commons.jpg', 'image/jpeg'],
  '/assets/species-giant-manta-commons.jpg': ['assets/species-giant-manta-commons.jpg', 'image/jpeg'],
  '/assets/fossil-penghu-elephant-commons.jpg': ['assets/fossil-penghu-elephant-commons.jpg', 'image/jpeg'],
  '/assets/fossil-penghu-crocodile-gov.jpg': ['assets/fossil-penghu-crocodile-gov.jpg', 'image/jpeg'],
  '/assets/fossil-zuojhen-rhino-commons.jpg': ['assets/fossil-zuojhen-rhino-commons.jpg', 'image/jpeg'],
  '/assets/fossil-zuojhen-crocodile-commons.jpg': ['assets/fossil-zuojhen-crocodile-commons.jpg', 'image/jpeg'],
  '/assets/fossil-zuojhen-building-commons.jpg': ['assets/fossil-zuojhen-building-commons.jpg', 'image/jpeg'],
  '/assets/zuojhen-shop-overview-user.jpg': ['assets/zuojhen-shop-overview-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-shop-specimens-user.jpg': ['assets/zuojhen-shop-specimens-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-shop-eggshell-user.jpg': ['assets/zuojhen-shop-eggshell-user.jpg', 'image/jpeg'],
  '/assets/zuojhen-shop-coprolite-user.jpg': ['assets/zuojhen-shop-coprolite-user.jpg', 'image/jpeg'],
  '/assets/npm-teacup-commons.jpg': ['assets/npm-teacup-commons.jpg', 'image/jpeg'],
  '/assets/ntm-building-commons.jpg': ['assets/ntm-building-commons.jpg', 'image/jpeg'],
  '/assets/nmth-building-commons.jpg': ['assets/nmth-building-commons.jpg', 'image/jpeg'],
  '/assets/ntsec-building-commons.jpg': ['assets/ntsec-building-commons.jpg', 'image/jpeg'],
  '/assets/ntmofa-building-commons.jpg': ['assets/ntmofa-building-commons.jpg', 'image/jpeg'],
  '/assets/ntt-building-commons.jpg': ['assets/ntt-building-commons.jpg', 'image/jpeg'],
};
for (const name of ['trip.js', 'visit-plan.js']) files[`/${name}`] = [name, 'text/javascript; charset=utf-8'];
files['/trip.css'] = ['trip.css', 'text/css; charset=utf-8'];
for (const name of ['travel.json', 'hostels.json']) files[`/${name}`] = [`../data/${name}`, 'application/json; charset=utf-8'];
for (const path of Object.keys(files)) {
  if (path.startsWith('/guides/')) files[`/en${path}`] = [`en${path}`, 'text/html; charset=utf-8'];
  else if (path === '/' || path.startsWith('/explore/')) files[`/en${path}`] = [`react-build/en${path}index.html`, 'text/html; charset=utf-8'];
}
const museums = [
  { id: 'chimei', name: '奇美博物館', city: '臺南市', homepageUrl: 'https://www.chimeimuseum.org/', sourceStatus: 'curated' },
  { id: 'nmns', name: '國立自然科學博物館', city: '臺中市', homepageUrl: 'https://www.nmns.edu.tw/', sourceStatus: 'open_data' },
  { id: 'npm-south', name: '國立故宮博物院南部院區', city: '嘉義縣', homepageUrl: 'https://south.npm.gov.tw/', sourceStatus: 'official_page' },
  { id: 'npm-north', name: '國立故宮博物院北部院區', city: '臺北市', homepageUrl: 'https://www.npm.gov.tw/', sourceStatus: 'open_data' },
  { id: 'nmmba', name: '國立海洋生物博物館', city: '屏東縣', homepageUrl: 'https://www.nmmba.gov.tw/', sourceStatus: 'open_data' },
  { id: 'ntm', name: '國立臺灣博物館', city: '臺北市', homepageUrl: 'https://www.ntm.gov.tw/', sourceStatus: 'planned' },
  { id: 'nmth', name: '國立臺灣歷史博物館', city: '臺南市', homepageUrl: 'https://www.nmth.gov.tw/', sourceStatus: 'planned' },
  { id: 'nstm', name: '國立科學工藝博物館', city: '高雄市', homepageUrl: 'https://www.nstm.gov.tw/', sourceStatus: 'planned' },
  { id: 'ntsec', name: '國立臺灣科學教育館', city: '臺北市', homepageUrl: 'https://www.ntsec.gov.tw/', sourceStatus: 'planned' },
];

createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', 'http://localhost');
    if (/^(?:\/en)?\/explore\/(?:ocean|fossils|collections)$/.test(url.pathname) || url.pathname === '/en') {
      response.writeHead(308, { location: `${url.pathname}/${url.search}` });
      response.end();
      return;
    }
    if (/^\/react-assets\/[a-zA-Z0-9_-]+\.(js|css)$/.test(url.pathname)) {
      const content = await readFile(join(root, 'react-build', url.pathname.slice(1)));
      response.writeHead(200, { 'content-type': url.pathname.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' });
      response.end(content);
      return;
    }
    if (files[url.pathname]) {
      const [name, type] = files[url.pathname];
      const content = await readFile(join(root, name));
      response.writeHead(200, { 'content-type': type });
      response.end(content);
      return;
    }
    response.setHeader('content-type', 'application/json; charset=utf-8');
    if (url.pathname === '/preview-status') {
      response.end(JSON.stringify({ preview: true }));
      return;
    }
    if (url.pathname === '/museums') {
      const { museumTickets } = await import('./src/ticketing.ts');
      response.end(JSON.stringify({ items: museums.map((museum) => ({ ...museum,
        lastSuccessAt: null, lastOfficialSuccessAt: null, lastAttemptStatus: null,
        lastAttemptAt: null, dataStatus: 'snapshot',
        generalAdmission: museumTickets[museum.id] ?? null,
      })) }));
      return;
    }
    if (url.pathname === '/visit-status') {
      const { visitStatus } = await import('./src/visit-status.ts');
      const museum = url.searchParams.get('museum') || '';
      const date = url.searchParams.get('date') || '';
      try { response.end(JSON.stringify(await visitStatus(museum, date))); }
      catch {
        response.statusCode = 400;
        response.end(JSON.stringify({ error: { code: 'BAD_REQUEST', message: '館所或日期無效' } }));
      }
      return;
    }
    if (url.pathname === '/exhibitions') {
      const { ticketingForExhibition } = await import('./src/ticketing.ts');
      const data = JSON.parse(await readFile(join(root, 'demo.json'), 'utf8'));
      const q = url.searchParams;
      const today = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(new Date());
      const asOf = q.get('asOf') || today;
      const status = q.get('status') || 'active';
      const admission = q.get('admission') || 'all';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || Number.isNaN(Date.parse(`${asOf}T00:00:00Z`))
        || new Date(`${asOf}T00:00:00Z`).toISOString().slice(0, 10) !== asOf
        || !['active', 'ongoing', 'upcoming', 'ended', 'all'].includes(status)
        || !['all', 'free'].includes(admission)) {
        response.statusCode = 400;
        response.end(JSON.stringify({ error: { code: 'BAD_REQUEST', message: '篩選參數無效' } }));
        return;
      }
      const free = (item) => ['免費', '免費入場', '免門票'].includes(item.priceNote);
      const items = data.filter((item) =>
        (q.get('includeSample') === 'true' || !item.isSample)
        && (!q.get('city') || item.city === q.get('city'))
        && (!q.get('museum') || item.museumId === q.get('museum'))
        && (!q.get('q') || item.title.includes(q.get('q')))
        && (!q.get('from') || item.endDate >= q.get('from'))
        && (!q.get('to') || item.startDate <= q.get('to'))
        && (status === 'all' || status === 'active' && item.endDate >= asOf
          || status === 'ongoing' && item.startDate <= asOf && item.endDate >= asOf
          || status === 'upcoming' && item.startDate > asOf
          || status === 'ended' && item.endDate < asOf)
        && (admission === 'all' || free(item)))
        .map((item) => ({ ...item,
          ticketing: ticketingForExhibition(item),
          exhibitionStatus: item.endDate < asOf ? 'ended' : item.startDate > asOf ? 'upcoming' : 'ongoing',
          admissionStatus: free(item) ? 'free' : 'unknown',
        }));
      items.sort((a, b) => status === 'ended' ? b.endDate.localeCompare(a.endDate)
        : status === 'ongoing' ? a.endDate.localeCompare(b.endDate)
        : status === 'all' ? b.startDate.localeCompare(a.startDate)
        : a.startDate.localeCompare(b.startDate));
      const limitText = q.get('limit') || '20';
      const offsetText = q.get('offset') || '0';
      if (!/^\d+$/.test(limitText) || !/^\d+$/.test(offsetText)
        || Number(limitText) < 1 || Number(limitText) > 100 || Number(offsetText) > 100000) {
        response.statusCode = 400;
        response.end(JSON.stringify({ error: { code: 'BAD_REQUEST', message: '分頁參數無效' } }));
        return;
      }
      const limit = Number(limitText);
      const offset = Number(offsetText);
      response.end(JSON.stringify({ items: items.slice(offset, offset + limit), total: items.length, limit, offset }));
      return;
    }
    response.statusCode = 404;
    response.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: '找不到路徑' } }));
  } catch (error) {
    if (response.headersSent) { response.destroy(); return; }
    const missing = error.code === 'ENOENT';
    response.writeHead(missing ? 404 : 500, { 'content-type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: { code: missing ? 'NOT_FOUND' : 'PREVIEW_ERROR', message: missing ? '找不到檔案' : '預覽暫時無法讀取資料' } }));
  }
}).listen(port, '127.0.0.1', () => {
  process.stdout.write(`Event Radar preview: http://127.0.0.1:${port}/\n`);
});
