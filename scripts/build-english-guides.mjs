// Writes web/en/guides/*.html. With --check it only reports files that are out of date.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { guides, museum } from './english-guides-content.mjs';

const external = (href, text) => (href.startsWith('/') ? `<a href="${href}">${text} ↗</a>`
  : `<a href="${href}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`);
const figure = (photo) => `<figure class="guide-photo"><img src="${photo.src}" alt="${photo.alt}" loading="lazy" decoding="async"><figcaption>${photo.caption}</figcaption></figure>`;

export function renderGuide(id, guide) {
  const number = String(Object.keys(guides).indexOf(id) + 1).padStart(2, '0');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#142b30">
  <meta name="description" content="${guide.description}">
  <title>${guide.name}: visitor guide | Event Radar Taiwan</title>
  <link rel="stylesheet" href="/styles.css">
  <script type="module" src="/visit-plan.js"></script>
</head>
<body class="en">
  <a class="skip" href="#guide-content">Skip to the guide</a>
  <header class="topbar"><a class="brand" href="/en/" aria-label="Event Radar home"><span class="brand-mark" aria-hidden="true">✧</span> EVENT RADAR</a><nav class="site-nav" aria-label="Main"><a href="/en/#guides">All venues</a><a href="/en/#exhibitions">Exhibitions</a><a class="lang-switch" href="/guides/${id}.html" lang="zh-Hant" hreflang="zh-Hant">中文</a></nav></header>
  <main id="guide-content" class="field-guide">
    <div class="guide-banner"><p class="eyebrow">VENUE GUIDE ${number} / ${guide.city.toUpperCase()}</p><h1>${guide.name}</h1><p class="guide-zh" lang="zh-Hant">${guide.zh}</p><p>${guide.lede}</p>${external(...guide.main)}</div>
    <div class="guide-content">
      <nav class="guide-jump" aria-label="On this page"><a href="#hours-title">Opening hours</a>${guide.tickets ? '<a href="#tickets-title">Tickets</a>' : ''}<a href="#getting-there">Getting there and hostels</a><a href="#route-title">What to see</a></nav>
      <section class="opening-hours" aria-labelledby="hours-title"><span>PLAN YOUR VISIT</span><h2 id="hours-title">Usual opening hours</h2>${guide.hours}<p class="hours-alert">${guide.hoursNote}</p><small>Checked by hand on ${guide.hoursChecked}. This is not a live opening status.</small></section>
${guide.tickets ? `      <section class="opening-hours" aria-labelledby="tickets-title"><span>TICKETS</span><h2 id="tickets-title">Tickets</h2>${guide.tickets}<small>Checked by hand on ${guide.ticketsChecked}. Follow the venue's price on the day.</small></section>\n` : ''}      <section class="trip-section" id="getting-there" aria-label="Getting there and where to stay"></section>
      <noscript><p class="guide-caveat">Turn on JavaScript to see airport routes, fares and nearby hostels.</p></noscript>
      <div class="guide-lede"><span>WHAT TO SEE</span><h2 id="route-title">${guide.routeTitle}</h2><p>${guide.routeIntro}</p></div>
      ${figure(guide.photo)}
${guide.more ? `      <div class="guide-photo-grid">${guide.more.map(figure).join('')}</div>\n` : ''}      <div class="trail-list">
${guide.trails.map(([tag, title, text, href]) => `        <article class="trail"><span>${tag}</span><div><h3>${title}</h3><p>${text}</p>${external(href, museum)}</div></article>`).join('\n')}
      </div>
${guide.finds ? `      <section class="artifact-section" aria-labelledby="finds-title"><span>${guide.finds[0].toUpperCase()}</span><h2 id="finds-title">${guide.finds[1]}</h2><div class="artifact-grid">${guide.finds[2].map(([tag, title, text, href]) => `<article class="artifact-card"><span>${tag}</span><h3>${title}</h3><p>${text}</p>${external(href, museum)}</article>`).join('')}</div></section>\n` : ''}${guide.extra ? `      ${guide.extra}\n` : ''}      <p class="guide-caveat">${guide.caveat} Many linked museum pages are in Chinese only. We have not verified the amount of English on labels inside the venue.</p>
      <p class="atlas-guide-entry"><a href="/en/explore/collections/?museum=${id}">◈ A closer look at one highlight of this venue ↗</a></p>
      <div class="guide-next"><p>${guide.next[0]}</p>${external(guide.next[1], guide.next[2])}</div>
    </div>
  </main>
  <footer><span>EVENT RADAR <small>© 2026</small></span><p>An independent guide, not an official museum website. The venue's own information always comes first.</p></footer>
  <script src="/back-to-top.js"></script>
</body>
</html>
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = fileURLToPath(new URL('../web/en/guides/', import.meta.url));
  await mkdir(out, { recursive: true });
  const stale = [];
  for (const [id, guide] of Object.entries(guides)) {
    const html = renderGuide(id, guide);
    if (await readFile(`${out}${id}.html`, 'utf8').catch(() => '') === html) continue;
    stale.push(id);
    if (!process.argv.includes('--check')) await writeFile(`${out}${id}.html`, html);
  }
  if (process.argv.includes('--check') && stale.length) throw new Error(`英文導覽需要重新產生：${stale.join('、')}`);
  process.stdout.write(`英文導覽 ${Object.keys(guides).length} 篇，更新 ${stale.length} 篇。\n`);
}
