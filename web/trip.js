// Airport routes, fares and hostels. Shared by the static guides (Chinese and English) and both React home pages.
const copy = {
  en: {
    route: 'Getting there and what it costs', from: 'Starting from', to: 'Going to', total: 'Public transport, one adult, one way',
    more: 'plus the legs without a listed fare', free: 'on foot', unknown: 'fare not verified, see the operator', dash: '–',
    hsr: (a, b) => `High Speed Rail from ${a} to ${b}. The lower fare is a non-reserved seat, the higher one a reserved seat.`,
    late: 'Landing late? The Airport MRT and High Speed Rail do not run overnight. Check the last train before you book an onward ticket.',
    card: 'An EasyCard or iPASS works on the metro, city buses and local trains. High Speed Rail needs its own ticket.',
    live: 'Live transit directions (Google Maps)', official: 'Museum transport page', checked: 'Fares checked',
    fares: 'Standard adult single fares. Timetables and prices can change; follow the operator on the day.',
    stay: 'Where to stay', booking: (city) => `See rooms and prices in ${city} on Booking.com`, agoda: 'Agoda', hw: 'Hostelworld',
    stayNote: 'Room prices, vacancies and reviews are on the booking sites. We have no partnership with them and earn nothing from these links.',
    hostels: (place) => `Registered hostels ${place}`, km: (km, from) => `${km} km from ${from}`,
    maps: 'Open now? Google Maps', find: 'Find on booking sites', site: 'Website', of: (shown, total) => `Showing the ${shown} closest of ${total}.`,
    register: (date) => `From Taiwan's Tourism Administration lodging register, dated ${date}. We refresh the list every week and closed registrations drop off. Being on the register does not prove a hostel is open or has beds tonight, so confirm before you go.`,
    old: 'This list is more than two weeks old and may be out of date.', none: 'The hostel list could not be loaded. Use the booking sites above.', source: 'Data source',
  },
  zh: {
    route: '怎麼去、要花多少錢', from: '出發地', to: '目的地', total: '大眾運輸・成人單程',
    more: '另加未列票價的路段', free: '步行', unknown: '票價尚未核對，請查業者', dash: '–',
    hsr: (a, b) => `高鐵${a}站到${b}站。較低為自由座，較高為標準廂對號座。`,
    late: '深夜抵達請注意：機場捷運與高鐵沒有通宵行駛，訂接駁票前請先查末班車。',
    card: '捷運、公車與臺鐵區間車可用悠遊卡或一卡通；高鐵需另購車票。',
    live: '即時大眾運輸路線（Google 地圖）', official: '館方交通資訊', checked: '票價核對日期',
    fares: '為成人單程全票。班次與票價可能調整，請以當日業者公告為準。',
    stay: '附近住哪裡', booking: (city) => `到 Booking.com 查${city}空房與房價`, agoda: 'Agoda', hw: 'Hostelworld',
    stayNote: '房價、空房與評價請看訂房平台。本站與平台沒有合作，也不從連結獲得收入。',
    hostels: (place) => `${place}的合法背包旅館`, km: (km, from) => `距${from}約 ${km} 公里`,
    maps: '查目前是否營業（Google 地圖）', find: '到訂房網站找這間', site: '官網', of: (shown, total) => `共 ${total} 間，列出最近的 ${shown} 間。`,
    register: (date) => `資料來自交通部觀光署旅宿登記，版本 ${date}。清單每週更新，停業註銷者會自動移除。列入登記不代表當天營業或有空床，出發前請再確認。`,
    old: '這份清單已超過兩週沒有更新，可能有異動。', none: '旅宿清單暫時無法載入，請使用上方訂房平台。', source: '資料來源',
  },
};

/** Steps and the sum of verified fares; `partial` means at least one leg has no verified fare. */
export function planRoute(travel, venueId, originId) {
  const venue = travel.venues[venueId];
  if (!venue || !travel.origins[originId]) return null;
  if (!venue.hub) return { island: venue.island, steps: [], low: 0, high: 0, partial: true };
  const hsr = (from) => ({ hsr: [from, venue.hub], minutes: null, fare: travel.hsr[from][venue.hub] });
  const inHub = (hub) => venue.hub === hub;
  let steps;
  let last = venue.last;
  if (originId === 'tpe') steps = inHub('taipei') ? [travel.legs['tpe>taipei']] : [travel.legs['tpe>taoyuan-hsr'], hsr('taoyuan')];
  else if (originId === 'taipei') steps = inHub('taipei') ? [] : [hsr('taipei')];
  else if (originId === 'zuoying') steps = inHub('kaohsiung') ? [] : [hsr('zuoying')];
  else if (originId === 'tsa') {
    if (venue.tsa) { steps = [travel.legs[venue.tsa]]; last = last.slice(1); }
    else steps = [travel.legs['tsa>taipei'], ...(inHub('taipei') ? [] : [hsr('taipei')])];
  } else {
    steps = [travel.legs[venue.khh ?? 'khh>zuoying'], ...(inHub('kaohsiung') ? [] : [hsr('zuoying')])];
    last = venue.khhLast ?? last;
  }
  steps = [...steps, ...last];
  const known = steps.filter((step) => step.fare);
  return { steps, low: known.reduce((sum, step) => sum + step.fare[0], 0), high: known.reduce((sum, step) => sum + step.fare[1], 0),
    partial: known.length < steps.length };
}

/** Plain text of one route, so the published HTML can carry it before any script runs. */
export function describeRoute(travel, venueId, originId, lang) {
  const c = copy[lang] ?? copy.zh;
  const say = (value) => value?.[lang] ?? value?.zh ?? '';
  const plan = planRoute(travel, venueId, originId);
  if (!plan) return null;
  if (plan.island) return { island: say(plan.island) };
  const station = (id) => say(travel.stations[id === 'zuoying' ? 'kaohsiung' : id]);
  return { label: c.total, total: plan.high ? money([plan.low, plan.high]) : plan.partial ? c.unknown : c.free,
    more: plan.partial && plan.high ? c.more : '',
    steps: plan.steps.map((step) => {
      const fare = !step.fare ? c.unknown : step.fare[1] === 0 ? (step.minutes ? '' : c.free) : money(step.fare);
      return { text: step.hsr ? c.hsr(...step.hsr.map(station)) : say(step.text), detail: [say(step.minutes), fare].filter(Boolean).join(' · ') };
    }) };
}
// The weekly job publishes the newest hostel list here; other hosts carry the copy from their last deployment.
const publishedHostels = 'https://andylinstrongtyping.github.io/event-radar/hostels.json';
async function loadHostels(url, signal) {
  const read = (address) => fetch(address, { signal }).then((response) => (response.ok ? response.json() : null)).then((data) => (data?.areas ? data : null)).catch(() => null);
  const own = await read(url);
  if (own && Date.now() - Date.parse(own.sourceUpdatedAt) < 8 * 86_400_000) return own;
  const published = new URL(url, location.href).href === publishedHostels ? null : await read(publishedHostels);
  return published && (!own || published.sourceUpdatedAt > own.sourceUpdatedAt) ? published : own;
}
const money = ([low, high]) => `NT$${low.toLocaleString('en-US')}${high !== low ? `–${high.toLocaleString('en-US')}` : ''}`;
function make(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name === 'text') node.textContent = value;
    else if (value !== null && value !== undefined) node.setAttribute(name, value);
  }
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}
const link = (href, text, className) => make('a', { href, text: `${text} ↗`, class: className, target: '_blank', rel: 'noopener noreferrer' });
const mapSearch = (query) => `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query })}`;

/** Draws the planner into `root`. Without `venue` the visitor picks one. Returns a cleanup function. */
export function mountTripPlanner(root, { lang, travel, hostelsUrl, venue = null }) {
  const c = copy[lang] ?? copy.zh;
  const say = (value) => value?.[lang] ?? value?.zh ?? '';
  const controller = new AbortController();
  const id = `trip-${Math.random().toString(36).slice(2, 8)}`;
  let hostels;
  const origin = make('select', { id: `${id}-from` }, ...Object.entries(travel.origins).map(([key, name]) => make('option', { value: key, text: say(name) })));
  const target = venue ? null : make('select', { id: `${id}-to` }, ...Object.entries(travel.venues).map(([key, item]) => make('option', { value: key, text: say(item.name) })));
  const fields = make('div', { class: 'trip-fields' }, make('label', { for: `${id}-from` }, make('span', { text: c.from }), origin),
    target ? make('label', { for: `${id}-to` }, make('span', { text: c.to }), target) : null);
  const result = make('div', { class: 'trip-result', 'aria-live': 'polite' });
  const stay = make('div', { class: 'trip-stay' });
  root.replaceChildren(make('div', { class: 'trip-planner' }, make('h3', { text: c.route }), fields, result, stay));
  const current = () => venue ?? target.value;

  function drawRoute() {
    const item = travel.venues[current()];
    fields.querySelector('label').hidden = !item.hub;
    const plan = describeRoute(travel, current(), origin.value, lang);
    const maps = `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', ...(item.hub ? { origin: travel.mapsOrigin[origin.value] } : {}), destination: item.maps, travelmode: 'transit' })}`;
    const parts = [];
    if (plan.island) parts.push(make('p', { class: 'trip-island', text: plan.island }));
    else {
      parts.push(make('p', { class: 'trip-total' }, make('span', { text: plan.label }), make('strong', { text: plan.total }),
        plan.more ? make('small', { text: plan.more }) : null));
      parts.push(make('ol', { class: 'trip-steps' }, ...plan.steps.map((step) => make('li', {}, make('p', { text: step.text }), make('small', { text: step.detail })))));
      if (origin.value === 'tpe') parts.push(make('p', { class: 'trip-tip', text: c.late }));
      parts.push(make('p', { class: 'trip-tip', text: c.card }));
    }
    parts.push(make('div', { class: 'trip-links' }, link(maps, c.live, 'trip-button'), link(item.official, c.official)));
    if (!plan.island) parts.push(make('p', { class: 'trip-source' }, `${c.fares} ${c.checked}: ${travel.checkedOn}. ${c.source}: `,
      ...travel.sources.flatMap((source, index) => [index ? ' · ' : '', link(source.url, say(source.name))])));
    result.replaceChildren(...parts);
  }

  function drawStay() {
    const base = travel.bases[travel.venues[current()].base];
    stay.hidden = !base;
    if (!base) return;
    const parts = [make('h3', { text: c.stay }), make('div', { class: 'trip-links' }, link(base.booking, c.booking(say(base.cityName)), 'trip-button'),
      link('https://www.agoda.com/country/taiwan.html', c.agoda), link('https://www.hostelworld.com/hostels/', c.hw)), make('p', { class: 'trip-tip', text: c.stayNote })];
    const area = hostels?.areas?.[travel.venues[current()].base];
    if (hostels === null) parts.push(make('p', { class: 'trip-tip', text: c.none }));
    if (area?.hostels.length) {
      const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date(hostels.sourceUpdatedAt));
      parts.push(make('h4', { text: c.hostels(say(base.name)) }), make('ul', { class: 'trip-hostels' }, ...area.hostels.map((hostel) => {
        const [first, second] = lang === 'en' ? [hostel.name, hostel.nameZh] : [hostel.nameZh, hostel.name];
        const query = `${hostel.nameZh} ${hostel.addressZh}`;
        return make('li', {}, make('strong', { text: first }), second !== first ? make('span', { text: second, lang: lang === 'en' ? 'zh-Hant' : 'en' }) : null,
          make('small', { text: `${c.km(hostel.km, lang === 'en' ? area.from : area.fromZh)} · ${lang === 'en' ? hostel.address : hostel.addressZh}` }),
          make('div', { class: 'trip-links' }, link(mapSearch(query), c.maps),
            link(`https://www.google.com/search?${new URLSearchParams({ q: `${hostel.name} ${hostel.nameZh} booking.com agoda` })}`, c.find),
            hostel.website ? link(hostel.website, c.site) : null));
      })), make('p', { class: 'trip-source' }, `${c.of(area.hostels.length, area.total)} ${c.register(date)} `, link(hostels.source, c.source)));
      if (Date.now() - Date.parse(hostels.sourceUpdatedAt) > 15 * 86_400_000) parts.push(make('p', { class: 'trip-warning', text: c.old }));
    }
    stay.replaceChildren(...parts);
  }
  const draw = () => { drawRoute(); drawStay(); };
  origin.addEventListener('change', drawRoute);
  target?.addEventListener('change', draw);
  draw();
  loadHostels(hostelsUrl, controller.signal).then((data) => { if (!controller.signal.aborted) { hostels = data; drawStay(); } });
  return { destroy: () => controller.abort(), choose: (next) => { if (target && travel.venues[next]) { target.value = next; draw(); } } };
}
