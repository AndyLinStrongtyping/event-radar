import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import { loadData, retryBackend } from '../data-client';
import { appUrl } from '../runtime-url';
import { daysLeft } from '../snapshot';
import { TripPlanner } from '../TripPlanner';
import { matchingVenues, searchEnglish, toEnglish, type EnglishExhibition } from './exhibitions';
import { Page } from './layout';
import { venues } from './venues';

type Row = Parameters<typeof toEnglish>[0];
type Filters = { q: string; city: string; museum: string; status: string; free: boolean; date: string };
const statuses = [['active', 'On now or coming up'], ['ongoing', 'On now'], ['upcoming', 'Coming up'], ['ended', 'Ended'], ['all', 'All']] as const;
const searchable = venues.filter((venue) => venue.searchable);
const cities = [...new Set(searchable.map((venue) => venue.city))];
const empty: Filters = { q: '', city: '', museum: '', status: 'active', free: false, date: '' };
const pageSize = 12;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const longDate = (value: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00Z`));
const stamp = (value: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

function fromAddress(): Filters {
  const query = new URLSearchParams(location.search);
  const museum = query.get('museum') ?? '';
  const city = query.get('city') ?? '';
  const status = query.get('status') ?? '';
  const date = query.get('date') ?? '';
  return { q: (query.get('q') ?? '').slice(0, 100), museum: searchable.some((venue) => venue.id === museum) ? museum : '',
    city: cities.includes(city) ? city : '', status: statuses.some(([id]) => id === status) ? status : 'active',
    free: query.get('free') === '1', date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '' };
}

function Card({ item, date }: { item: EnglishExhibition; date: string }) {
  const left = daysLeft(item.startDate, item.endDate, date);
  const status = { ongoing: 'On now', upcoming: 'Coming up', ended: 'Ended' }[item.exhibitionStatus] ?? 'Check dates';
  const ending = left === 1 ? 'last day' : left !== null && left <= 14 ? `${left} days left` : '';
  return <article className="exhibit-card en-card"><div className="exhibit-card-body">
    <p className="exhibit-status"><span className="status-dot"/>{status}{ending && <b className="ending-soon"> · {ending}</b>}{item.admissionStatus === 'free' ? ' · Free' : ''}</p>
    <h3>{item.english.name ?? <span lang="zh-Hant">{item.title}</span>}</h3>
    {item.english.name ? <p className="en-original"><span lang="zh-Hant">{item.title}</span>{!item.english.official && <small>Unofficial translation</small>}</p>
      : <p className="en-original"><small>New listing, English name not added yet</small></p>}
    <p className="exhibit-place">{item.museumEnglish.includes(item.cityEnglish) ? item.museumEnglish : `${item.museumEnglish}, ${item.cityEnglish}`}</p>
    <div className="date-ribbon"><strong><time dateTime={item.startDate}>{longDate(item.startDate)}</time> – <time dateTime={item.endDate}>{longDate(item.endDate)}</time></strong></div>
    {item.english.where && <p className="exhibit-summary">{item.english.where}</p>}
  </div><div className="exhibit-actions"><a href={appUrl(`en/guides/${item.museumId}.html`)}>Plan a visit</a><a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`Official page for ${item.english.name ?? item.title}`}>Official page ↗</a></div></article>;
}

function Home() {
  const [rows, setRows] = useState<EnglishExhibition[] | null>(null);
  const [error, setError] = useState(false);
  const [copiedAt, setCopiedAt] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [filters, setFilters] = useState<Filters>(fromAddress);
  const [shown, setShown] = useState(pageSize);
  useEffect(() => {
    const controller = new AbortController();
    setRows(null); setError(false);
    (async () => {
      const all: Row[] = [];
      for (;;) {
        const { data, snapshotAt } = await loadData<{ items: Row[]; total: number }>(`/exhibitions?status=all&limit=100&offset=${all.length}`, controller.signal,
          (snapshot) => ({ items: snapshot.exhibitions.slice(all.length) as Row[], total: snapshot.exhibitions.length }));
        setCopiedAt(snapshotAt);
        all.push(...data.items);
        if (!data.items.length || all.length >= data.total) break;
      }
      setRows(all.filter((row) => !row.isSample).map(toEnglish));
    })().catch((reason: Error) => { if (!controller.signal.aborted) { console.error(reason); setError(true); } });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(filters)) if (value && value !== empty[name as keyof Filters]) query.set(name, value === true ? '1' : String(value));
    history.replaceState(history.state, '', `${location.pathname}${query.size ? `?${query}` : ''}${location.hash}`);
    setShown(pageSize);
  }, [filters]);
  useEffect(() => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }, []);
  const date = filters.date || today();
  const found = useMemo(() => (rows ? searchEnglish(rows, filters, today()) : []), [rows, filters]);
  const guides = useMemo(() => matchingVenues(filters.q), [filters.q]);
  const update = (change: Partial<Filters>) => setFilters((current) => ({ ...current, ...change }));
  const chinese = `${appUrl()}${filters.museum ? `?museum=${filters.museum}#explore-title` : ''}`;

  return <Page chinese={chinese} skip="#exhibitions"><main id="top">
    <section className="hero en-hero" aria-labelledby="hero-title"><div className="hero-grain" aria-hidden="true"/><div className="hero-inner"><div className="hero-copy-block">
      <h1 id="hero-title">Museum exhibitions <span>in Taiwan</span></h1>
      <p className="hero-lede">See what is on now, what it costs, how to get there from the airport and where to find a hostel nearby. In English, with a link to the official page every time.</p>
      <div className="hero-actions"><a className="primary-cta" href="#exhibitions">See what is on <span aria-hidden="true">↓</span></a><a className="text-cta" href="#plan">Plan the trip from the airport</a></div>
    </div><div className="hero-art"><span className="art-corner art-corner-top"/><img src={appUrl('/assets/npm-north-building-commons.jpg')} alt="Main building and entrance steps of the National Palace Museum in Taipei"/><span className="art-corner art-corner-bottom"/><div className="artifact-tag"><strong>National Palace Museum</strong><small>Taipei, photographed in 2017</small></div></div></div></section>

    <section className="explore-section" id="exhibitions" aria-labelledby="exhibitions-title"><div className="explore-heading"><div><h2 id="exhibitions-title">What is on</h2><p>Special exhibitions at seven museums. We refresh them every week where the museum's site allows it.</p></div></div>
      <div className="search-panel" role="search" aria-label="Search exhibitions"><div className="search-top">
        <label className="search-keyword"><span>Search</span><input type="search" value={filters.q} onChange={(event) => update({ q: event.target.value })} placeholder="Try pharaoh, ocean or Taichung" autoComplete="off"/></label>
        <label><span>City</span><select value={filters.city} onChange={(event) => update({ city: event.target.value, museum: '' })}><option value="">All of Taiwan</option>{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
        <label><span>Museum</span><select value={filters.museum} onChange={(event) => update({ museum: event.target.value })}><option value="">All museums</option>{searchable.filter((venue) => !filters.city || venue.city === filters.city).map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}</select></label>
      </div><div className="search-bottom"><div className="status-tabs" role="group" aria-label="Exhibition status">{statuses.map(([id, label]) => <button key={id} type="button" className={filters.status === id ? 'active' : ''} aria-pressed={filters.status === id} onClick={() => update({ status: id })}>{label}</button>)}</div>
        <label className="en-date"><span>Date of your visit</span><input type="date" value={filters.date} onChange={(event) => update({ date: event.target.value })}/></label></div></div>
      {copiedAt && <p className="preview-note" role="status"><strong>Showing a saved copy from {stamp(copiedAt)} (Taipei time).</strong> Dates may have changed since, so open the official page before you go.</p>}
      <div className="results-heading"><h3 aria-live="polite">{error ? 'Exhibitions could not be loaded' : !rows ? 'Loading exhibitions…' : `${found.length} ${found.length === 1 ? 'exhibition' : 'exhibitions'}`}</h3></div>
      {guides.length > 0 && <div className="en-venue-match"><strong>Venues that match, with permanent galleries</strong>{guides.map((venue) => <a key={venue.id} href={appUrl(`en/guides/${venue.id}.html`)}>{venue.name}: {venue.line}</a>)}</div>}
      <div className="results-region" aria-busy={!rows && !error}>
        {error ? <div className="empty-state"><p>Please try again, or use the museum links in the venue list below.</p><button type="button" onClick={() => { retryBackend(); setAttempt((value) => value + 1); }}>Try again</button></div>
          : !rows ? <p className="preview-note">Connecting. This can take a few seconds.</p>
          : found.length ? <><div className="exhibit-grid">{found.slice(0, shown).map((item) => <Card key={item.id} item={item} date={date}/>)}</div>
            {found.length > shown && <div className="more-results"><span>{shown} of {found.length}</span><button type="button" onClick={() => setShown(shown + pageSize)}>Show more ↓</button></div>}</>
          : <div className="empty-state"><strong>No listed exhibition matches</strong><p>Try fewer words, another city or another date. The museums may still have shows that we do not list.</p><button type="button" onClick={() => setFilters(empty)}>Clear filters</button></div>}
      </div>
    </section>

    <section className="guides-section" id="plan" aria-labelledby="plan-title"><div className="intro-heading"><h2 id="plan-title">From the airport to the museum</h2><p>Pick where you land and where you want to go. Fares come from Taiwan's transport ministry; when we could not verify one, we say so.</p></div>
      <TripPlanner lang="en" venue={filters.museum || undefined}/></section>

    <section className="guides-section" id="guides" aria-labelledby="guides-title"><div className="intro-heading"><h2 id="guides-title">Venue guides</h2><p>Hours, tickets, routes, hostels and what to look for. {venues.length} venues, including one aquarium in Okinawa, Japan.</p></div>
      <div className="guide-grid">{venues.map((venue) => <a className="guide-card" key={venue.id} href={appUrl(`en/guides/${venue.id}.html`)}><div className="guide-image"><img src={appUrl(venue.image)} alt={venue.alt} loading="lazy"/></div><div className="guide-card-copy"><span>{venue.city}</span><h3>{venue.name}</h3><p>{venue.line}</p><p className="en-facts">{venue.ticket ? <b>{venue.ticket.price}</b> : null}<b>{venue.closed.startsWith('Confirm') ? 'Confirm closing days' : `Closed ${venue.closed}s`}</b></p></div></a>)}</div>
      <p className="guide-photo-note">Some photographs show buildings or past displays, not what is on view today. <a href={appUrl('photo-credits.html')}>Photo credits ↗</a></p></section>

    <section className="tickets-section" id="tickets" aria-labelledby="tickets-title"><div className="intro-heading"><h2 id="tickets-title">Tickets and closing days</h2><p>Adult prices for general admission or permanent galleries. A special exhibition often needs its own ticket.</p></div>
      <div className="en-table" role="region" aria-label="Tickets and opening hours" tabIndex={0}><table><thead><tr><th scope="col">Venue</th><th scope="col">Adult</th><th scope="col">Usual hours</th><th scope="col">Closed</th><th scope="col">Official links</th></tr></thead><tbody>
        {venues.filter((venue) => venue.ticket).map((venue) => <tr key={venue.id}><th scope="row"><a href={appUrl(`en/guides/${venue.id}.html`)}>{venue.name}</a><small>{venue.city}</small></th><td><strong>{venue.ticket!.price}</strong><small>{venue.ticket!.note}</small></td><td>{venue.hours}</td><td>{venue.closed}</td><td><a href={venue.ticket!.infoUrl} target="_blank" rel="noopener noreferrer">Prices ↗</a>{venue.ticket!.buyUrl && <a href={venue.ticket!.buyUrl} target="_blank" rel="noopener noreferrer">Buy ↗</a>}<small>Checked {venue.ticket!.checkedOn}</small></td></tr>)}
      </tbody></table></div></section>

    <section className="guides-section en-tips" aria-labelledby="tips-title"><h2 id="tips-title">Before you go</h2><ul>
      <li><strong>Monday is the usual closing day,</strong> but Chimei Museum and the Zuojhen Fossil Park close on Wednesdays and the aquarium in Pingtung on Tuesdays. Plan your route around that.</li>
      <li><strong>Lunar New Year changes everything.</strong> Museums, trains and hostels all follow holiday schedules. Check each official page if you travel in late January or February.</li>
      <li><strong>Bring your passport.</strong> Student, age and other discounts need ID, and hostels ask for it at check-in.</li>
      <li><strong>Save the Chinese name.</strong> Every guide shows it, and you can hold it up for a taxi driver.</li>
      <li><strong>English inside the museums varies.</strong> We have not verified it at every venue. Many linked pages are only in Chinese; a browser translation helps.</li>
      <li><strong>Performances are not listed in English yet.</strong> See the <a href="https://www.npac-ntt.org/pgcalendar" target="_blank" rel="noopener noreferrer">National Taichung Theater calendar ↗</a>.</li>
    </ul></section>
  </main></Page>;
}
createRoot(document.getElementById('root')!).render(<Home/>);
