import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import '../atlas.css';
import { loadData } from '../data-client';
import { appUrl } from '../runtime-url';
import { searchSnapshot } from '../snapshot';
import { englishEntries } from './atlas';
import { toEnglish, type EnglishExhibition } from './exhibitions';
import { Page } from './layout';

type Tile = { title: string; text: string; meta?: string; image?: string; alt?: string; credit?: string; creditUrl?: string; url: string; label?: string };
const out = { target: '_blank', rel: 'noopener noreferrer' } as const;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function Tiles({ items }: { items: Tile[] }) {
  return <div className="en-grid">{items.map((item) => <article className="en-tile" key={item.title}>{item.image && <img src={appUrl(item.image)} alt={item.alt} loading="lazy"/>}<div>
    <h3>{item.title}</h3>{item.meta && <small>{item.meta}</small>}<p>{item.text}</p>
    <a href={item.url} {...out}>{item.label ?? 'Official page'} ↗</a>{item.credit && <small>{item.credit}{item.creditUrl && <> <a href={item.creditUrl} {...out}>Photo source ↗</a></>}</small>}
  </div></article>)}</div>;
}
function Crumb({ name }: { name: string }) { return <div className="en-breadcrumb"><a href={appUrl('en/')}>Event Radar</a><span aria-hidden="true">/</span>{name}</div>; }

const pingtung = 'https://www.nmmba.gov.tw/cp.aspx?n=3A3E61574AC53193&s=D7F94F9DBC1C6F5D';
const taiwanAreas: Tile[] = [
  { title: 'Waters of Taiwan', text: 'Follow the water from mountain streams through estuary and tidal zone to the open sea.', url: pingtung },
  { title: 'Coral Kingdom', text: 'Go down a reef past living coral and reef fish to an undersea tunnel.', url: pingtung },
  { title: 'World Waters', text: 'Ancient seas, a kelp forest, the deep sea and the poles, partly shown with film and virtual displays.', url: pingtung }];
const taiwanAnimals: Tile[] = [
  { title: 'Formosan landlocked salmon', meta: 'Waters of Taiwan', text: 'A fish found only in Taiwan\'s cold mountain streams.', image: '/assets/species-formosan-salmon-commons.jpg', alt: 'Formosan salmon swimming in a stream in Wuling', credit: 'Photographed in the wild, not in the museum.', creditUrl: 'https://commons.wikimedia.org/wiki/File:Formosan_Landlocked_Salmon_in_Wuling_Farm,_Taichung,_Taiwan.jpg', url: 'https://www.nmmba.gov.tw/News_Cus2.aspx?CategorySN=100&n=10CA9F72C981FC4C' },
  { title: 'Beluga whale', meta: 'Coral Kingdom, beluga pool', text: 'Watch it surface to breathe. The museum also writes about its sounds and care.', image: '/assets/species-beluga-commons.jpg', alt: 'Beluga whale swimming', credit: 'Photographed in Canada.', creditUrl: 'https://commons.wikimedia.org/wiki/File:Beluga_whale.jpg', url: 'https://www.nmmba.gov.tw/News_Cus2.aspx?CategorySN=105&n=10CA9F72C981FC4C' },
  { title: 'Penguins', meta: 'World Waters, polar area', text: 'Compare how different penguins move in cold water. The species on show can change.', image: '/assets/species-nmmba-penguins-commons.jpg', alt: 'Penguins in a past display at the museum', credit: 'An earlier display at the museum.', creditUrl: 'https://commons.wikimedia.org/wiki/File:National_Museum_of_Marine_Biology_and_Aquarium,_Taiwan_02.jpg', url: 'https://www.nmmba.gov.tw/cp.aspx?n=c3b73a6100ac6f06&s=6CAFA8D4F7D63697' }];
const okinawaAreas: Tile[] = [
  { title: 'Coral Sea', meta: '3F', text: 'Living coral and reef animals in a tank open to natural light.', url: 'https://churaumi.okinawa/en/area/the-coral-reef/coral-sea/' },
  { title: 'Kuroshio Sea', meta: '2F', text: 'Whale sharks and rays in a very large tank.', image: '/assets/species-churaumi-whale-shark-commons.jpg', alt: 'Whale shark in the Kuroshio Sea tank', credit: 'An earlier display.', creditUrl: 'https://commons.wikimedia.org/wiki/File:Whale_shark_at_Churauma_Aquarium,_Okinawa.jpg', url: 'https://churaumi.okinawa/en/area/the-kuroshio/kuroshio/' },
  { title: 'Deep Sea', meta: '1F', text: 'Life at depths of 300 metres and more.', url: 'https://churaumi.okinawa/en/area/the-deep-sea/deep-sea/' }];

function Ocean() {
  const [shows, setShows] = useState<EnglishExhibition[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ museum: 'nmmba', status: 'active', limit: '100' });
    loadData<{ items: Parameters<typeof toEnglish>[0][] }>(`/exhibitions?${params}`, controller.signal,
      (snapshot) => searchSnapshot(snapshot.exhibitions, params, today()) as unknown as { items: Parameters<typeof toEnglish>[0][] })
      .then(({ data }) => setShows(data.items.map(toEnglish))).catch(() => { if (!controller.signal.aborted) setShows([]); });
    return () => controller.abort();
  }, []);
  return <><Crumb name="Ocean"/><div className="en-theme-hero"><h1>Two aquariums, two seas</h1><p>One is near Kenting at the southern tip of Taiwan, the other on Okinawa in Japan. See how they differ before you decide where to go. Live animals and displays change, so nothing here is a promise for your day.</p></div>
    <section className="en-section" aria-labelledby="taiwan"><h2 id="taiwan">National Museum of Marine Biology &amp; Aquarium, Pingtung</h2><p>Usually open 09:00–17:00 and closed on Tuesdays. Adult ticket NT$450, checked 2026-10-10.</p><Tiles items={taiwanAreas}/><h2 style={{ marginTop: '2.4rem' }}>Animals to look for</h2><Tiles items={taiwanAnimals}/>
      <h2 style={{ marginTop: '2.4rem' }}>Exhibitions on now</h2>{!shows ? <p>Loading…</p> : shows.length ? <ul>{shows.map((show) => <li key={show.id}><a href={show.sourceUrl} {...out}>{show.english.name ?? show.title} ↗</a> <span lang="zh-Hant">{show.english.name ? show.title : ''}</span>, {show.startDate} to {show.endDate}</li>)}</ul> : <p>No dated exhibition is available right now. Check the <a href="https://www.nmmba.gov.tw/News.aspx?n=3BA711487C292039" {...out}>museum's exhibition page ↗</a>.</p>}
      <p>Feeding times and talks change daily: <a href="https://www.nmmba.gov.tw/ActiveShow_D_Cus.aspx?n=33D045D1594ED637&sms=00C15C8CDECA96C3" {...out}>today's program (Chinese) ↗</a></p>
      <div className="en-more"><a href={appUrl('en/guides/nmmba.html')}>Tickets, bus and hostels in Hengchun</a></div></section>
    <section className="en-section deep" aria-labelledby="okinawa"><h2 id="okinawa">Okinawa Churaumi Aquarium, Japan</h2><p>Walk down from the reef to the deep sea. When we checked on 2026-10-16, rays were fed at 09:30 and whale sharks at 15:00 and 17:00 Japan time. Feeding can be cancelled for the animals' sake.</p><Tiles items={okinawaAreas}/>
      <div className="en-more"><a href={appUrl('en/guides/okinawa-churaumi.html')}>Hours and access from Naha Airport</a></div></section></>;
}

const fossils = 'https://www.penghu.gov.tw/phhcc/home.jsp?id=115';
const zuojhen = 'https://fossil.tnc.gov.tw/content/index.php?m2=58';
function Fossils() {
  return <><Crumb name="Fossils"/><div className="en-theme-hero"><h1>Fossils of Taiwan</h1><p>Two small museums keep the island's best-known fossils: a crocodile from Penghu and a rhinoceros from Tainan. Compiled by hand from official pages on 2026-10-16.</p></div>
    <section className="en-section" aria-labelledby="penghu"><h2 id="penghu">Penghu Fossil Museum</h2><p>On the islands of Penghu, reached by plane or ferry. The county lists 09:00–12:00 and 14:00–17:00, but official pages disagree about Tuesdays. Ask before you go.</p><Tiles items={[
      { title: 'Penghu crocodile', meta: 'Miocene, about 15 to 17 million years old', text: 'Look at the narrow skull first, then the complete skeleton and the story of its restoration.', image: '/assets/fossil-penghu-crocodile-gov.jpg', alt: 'Skeleton of the Penghu crocodile', credit: 'Penghu County, 2025.', creditUrl: 'https://www.penghu.gov.tw/ch/home.jsp?act=view&dataserno=202503120002&id=10087', url: fossils },
      { title: 'Straight-tusked elephant of the Penghu Channel', meta: 'Pleistocene', text: 'Teeth from the seabed show that elephants once lived where there is sea today.', image: '/assets/fossil-penghu-elephant-commons.jpg', alt: 'Fossil elephant tooth from the Penghu Channel', credit: 'Photographed in a Taipei museum, not in Penghu.', creditUrl: 'https://commons.wikimedia.org/wiki/File:古菱齒象齒化石.jpg', url: 'https://www.penghu.gov.tw/ch/home.jsp?act=buildview&dataserno=202510040002&id=10103' },
      { title: 'Bryde\'s whale', meta: '2F', text: 'A stranded whale that was given a new identification. These are bones, not fossils.', url: fossils }]}/>
      <div className="en-more"><a href={appUrl('en/guides/penghu-fossil.html')}>Visit Penghu Fossil Museum</a></div></section>
    <section className="en-section stone" aria-labelledby="zuojhen"><h2 id="zuojhen">Tainan Zuojhen Fossil Park</h2><p>Five halls in the hills of Tainan. Open 09:00–17:00, closed on Wednesdays, last entry 16:30. Adult ticket NT$100, checked 2026-10-25.</p><Tiles items={[
      { title: 'Hayasaka rhinoceros', meta: 'Pleistocene, Cailiao River', text: 'The skeleton stands for the large mammals of prehistoric Taiwan.', image: '/assets/fossil-zuojhen-rhino-commons.jpg', alt: 'Skeleton of the Hayasaka rhinoceros', credit: 'An earlier display.', creditUrl: 'https://commons.wikimedia.org/wiki/File:Nesorhinus_hayasakai_01.jpg', url: zuojhen },
      { title: 'Ancient crocodile of Taiwan', meta: 'Pleistocene, Xinhua hills', text: 'Jaws and teeth identify a crocodile that has disappeared.', image: '/assets/fossil-zuojhen-crocodile-commons.jpg', alt: 'Fossil jaw of an ancient crocodile', credit: 'An earlier record of the collection.', creditUrl: 'https://commons.wikimedia.org/wiki/File:臺灣鱷化石.jpg', url: 'https://fossil.tnc.gov.tw/fossil/index.php?m2=31&sid=5' },
      { title: 'Evolution of Life Hall', text: 'A path winds down through a high hall, with ancient animals hanging above you.', image: '/assets/zuojhen-evolution-hall-user.jpg', alt: 'Atrium with hanging models and skeletons', credit: 'Visitor photograph.', url: 'https://fossil.tnc.gov.tw/content/index.php?m2=59' }]}/>
      <div className="en-more"><a href={appUrl('en/guides/zuojhen-fossil.html')}>Visit the fossil park</a></div></section></>;
}

const fromUrl = () => englishEntries.find((entry) => entry.museum === new URLSearchParams(location.search).get('museum')) ?? englishEntries[0]!;
function Collections() {
  const [entry, setEntry] = useState(fromUrl);
  const heading = useRef<HTMLHeadingElement>(null);
  const [category, setCategory] = useState('All');
  useEffect(() => { const back = () => setEntry(fromUrl()); window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back); }, []);
  useEffect(() => { document.title = `${entry.title} | Event Radar`; }, [entry]);
  const visible = englishEntries.filter((item) => category === 'All' || item.category === category);
  const select = (museum: string, move = true) => {
    const url = new URL(location.href);
    url.searchParams.set('museum', museum);
    history.pushState(null, '', url);
    setEntry(fromUrl());
    if (move) requestAnimationFrame(() => { document.getElementById('atlas-record')?.scrollIntoView({ block: 'start', behavior: 'instant' }); heading.current?.focus({ preventScroll: true }); });
  };
  const filter = (next: string) => { setCategory(next); if (next !== 'All' && entry.category !== next) select(englishEntries.find((item) => item.category === next)!.museum, false); };
  return <><Crumb name="Collections"/><section className="collection-atlas" aria-labelledby="atlas-title">
    <div className="atlas-heading"><h1 id="atlas-title">One highlight from each venue</h1><p>Some things make you stop and look twice. We chose one from each of 14 venues.</p><div className="atlas-editor-note">Edited 2026-10-26.<br/>These are stories about objects and themes, not a list of what is on display today. All pictures here are AI concept illustrations.</div></div>
    <div className="atlas-filters" role="group" aria-label="Filter by theme">{['All', ...new Set(englishEntries.map((item) => item.category))].map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => filter(item)}>{item}</button>)}</div>
    <div className="atlas-layout"><nav className="atlas-index" aria-label="Choose a venue"><p>Venues <span>{visible.length} / {englishEntries.length}</span></p>{visible.map((item) => <button key={item.museum} type="button" aria-pressed={entry.museum === item.museum} onClick={() => select(item.museum)}><i aria-hidden="true">◈</i><span>{item.venue}<small>{item.title}</small></span><b aria-hidden="true">›</b></button>)}</nav>
      <article className="atlas-record" id="atlas-record" aria-labelledby="atlas-record-title"><div className="atlas-record-top"><span>{entry.category}</span><span>{englishEntries.indexOf(entry) + 1} / {englishEntries.length}</span></div>
        <div className="atlas-object"><figure><div className="atlas-image illustration"><img key={entry.image} src={appUrl(entry.image)} alt={`AI concept illustration: ${entry.alt}`} width="800" height="800"/><span>AI concept illustration</span></div><figcaption>{entry.imageNote}</figcaption></figure>
          <div className="atlas-object-copy"><p className="atlas-venue">{entry.venue}</p><h2 id="atlas-record-title" ref={heading} tabIndex={-1}>{entry.title}</h2><p className="atlas-era">{entry.era}</p><p className="atlas-relationship">{entry.relationship}</p><a className="atlas-guide-link" href={appUrl(`en/guides/${entry.museum}.html`)}>Plan a visit ↗</a></div></div>
        <div className="atlas-reading"><div><h3>The story</h3><p>{entry.introduction}</p><h3>Details to look for</h3><ol>{entry.observations.map((point) => <li key={point}>{point}</li>)}</ol></div><aside><p>{entry.question}</p><h3>Sources</h3><a href={entry.source.url} {...out}>{entry.source.title} ↗</a>{entry.extension && <a href={entry.extension.url} {...out}>{entry.extension.title} ↗</a>}</aside></div>
      </article></div></section></>;
}

const theme = document.body.dataset.theme as 'ocean' | 'fossils' | 'collections';
const Content = { ocean: Ocean, fossils: Fossils, collections: Collections }[theme];
createRoot(document.getElementById('root')!).render(<Page chinese={`${appUrl(`explore/${theme}/`)}${theme === 'collections' ? location.search : ''}`} current={theme} skip="#top"><main id="top"><Content/></main></Page>);
