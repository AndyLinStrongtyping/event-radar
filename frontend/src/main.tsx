import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { Performances } from './DomainProgrammes';
import { TripPlanner } from './TripPlanner';
import { appUrl, backendUrl } from './runtime-url';
import { loadData, retryBackend, unavailableMessage } from './data-client';
import { daysLeft, searchSnapshot } from './snapshot';
import { trackExhibitionDetailOpen, trackExhibitionSearchCompleted, trackOfficialExhibitionClick } from './analytics';

type Ticket = { label: string; price: string; note: string; infoUrl: string; purchaseUrl?: string | null; checkedOn: string };
type Museum = {
  id: string; name: string; city: string; venueType: 'museum' | 'art_museum'; homepageUrl: string; sourceStatus: string;
  dataStatus: string; lastSuccessAt: string | null; lastOfficialSuccessAt: string | null;
  coverageStatus: 'baseline_created' | 'checked' | 'deferred_partial' | null;
  pendingReviewCount: number;
  generalAdmission: Ticket | null;
};
type Exhibition = {
  id: string; title: string; museumId: string; museumName: string; city: string;
  venue: string | null; startDate: string; endDate: string; summary: string | null;
  sourceUrl: string; sourceStatus: string; isSample: boolean; exhibitionStatus: string;
  admissionStatus: string; priceNote: string | null; lastSeenAt: string | null;
  ticketing?: { exhibition?: Ticket | null; generalAdmission?: Ticket | null };
  art: { artistNames: string[]; curatorNames: string[]; exhibitionType: string;
    venueArea: string | null; floor: string | null;
    relatedEvents: Array<{ title: string; sourceUrl: string; eventType: string }> } | null;
};
type Visit = { status: 'open' | 'closed' | 'unknown'; message: string; sourceUrl: string; newsUrl?: string | null; checkedAt?: string | null };
type Filters = { q: string; city: string; museum: string; status: string; admission: string; asOf: string; includeSample: boolean };
type ChimeiActivitySnapshot = { checkedAt: string; sourceUrl: string; items: Array<{
  id: string; title: string; dateText: string; type: string | null; sourceUrl: string;
}> };

const cities = ['臺北市', '臺中市', '臺南市', '嘉義縣', '高雄市', '屏東縣'];
const statusOptions = [
  { value: 'active', label: '未結束' }, { value: 'ongoing', label: '展出中' },
  { value: 'upcoming', label: '即將開始' }, { value: 'ended', label: '已結束' },
  { value: 'all', label: '全部展覽' },
];
const officialSites = [
  { name: '故宮', url: 'https://www.npm.gov.tw/' }, { name: '科博館', url: 'https://www.nmns.edu.tw/' },
  { name: '國美館', url: 'https://www.ntmofa.gov.tw/' }, { name: '奇美博物館', url: 'https://www.chimeimuseum.org/' },
  { name: '科工館', url: 'https://www.nstm.gov.tw/' }, { name: '海生館', url: 'https://www.nmmba.gov.tw/' },
];
const pageSize = 18;
const guides = [
  { id: 'chimei', city: '臺南', name: '奇美博物館', line: '藝術、樂器與跨越時代的文明線索', tag: '藝術與古文明', image: '/assets/chimei-instrument-hall-commons.jpg', alt: '奇美博物館樂器廳內的弦樂器展櫃' },
  { id: 'nmns', city: '臺中', name: '國立自然科學博物館', line: '從恐龍骨骼走進生命與地球歷史', tag: '自然史', image: '/assets/nmns-dinosaur-user.jpg', alt: '科博館展櫃內的恐龍骨骼展示' },
  { id: 'npm-south', city: '嘉義', name: '故宮南院', line: '亞洲藝術、茶文化與織品的旅程', tag: '亞洲文物', image: '/assets/npm-south-building-commons.jpg', alt: '故宮南院一館的建築外觀' },
  { id: 'npm-north', city: '臺北', name: '故宮北院', line: '沿著玉器、青銅器與陶瓷讀文明', tag: '典藏', image: '/assets/npm-north-building-commons.jpg', alt: '故宮北院主建築與入口階梯' },
  { id: 'ntm', city: '臺北', name: '國立臺灣博物館', line: '島嶼的自然與人群故事', tag: '臺灣', image: '/assets/ntm-building-commons.jpg', alt: '二二八和平紀念公園內的國立臺灣博物館正面' },
  { id: 'nmth', city: '臺南', name: '國立臺灣歷史博物館', line: '從最初抵岸到當代生活', tag: '歷史', image: '/assets/nmth-building-commons.jpg', alt: '國立臺灣歷史博物館的光電雲牆外觀' },
  { id: 'nstm', city: '高雄', name: '國立科學工藝博物館', line: '機械與工業如何改變生活', tag: '科技', image: '/assets/nstm-switchboard.jpg', alt: '科工館電信展廳的磁石式電話交換機' },
  { id: 'ntsec', city: '臺北', name: '國立臺灣科學教育館', line: '用實驗和互動探索科學', tag: '科學', image: '/assets/ntsec-building-commons.jpg', alt: '士林國立臺灣科學教育館的建築外觀' },
  { id: 'nmmba', city: '屏東', name: '國立海洋生物博物館', line: '從臺灣水域游向世界海洋', tag: '海洋', image: '/assets/nmmba-kelp-commons.jpg', alt: '海生館世界水域館的海藻森林展示缸' },
  { id: 'ntmofa', city: '臺中', name: '國立臺灣美術館', line: '從典藏與當期展覽閱讀臺灣美術', tag: '美術', image: '/assets/ntmofa-building-commons.jpg', alt: '2009 年拍攝的國立臺灣美術館建築外觀' },
  { id: 'ntt', city: '臺中', name: '臺中國家歌劇院', line: '沿著曲牆與三座劇場走進表演藝術', tag: '表演場館', image: '/assets/ntt-building-commons.jpg', alt: '臺中國家歌劇院的曲面外牆與玻璃立面，2024 年攝影' },
  { id: 'okinawa-churaumi', city: '沖繩', name: '沖繩美麗海水族館', line: '從珊瑚礁、黑潮游向沖繩深海', tag: '海洋・日本', image: '/assets/okinawa-churaumi-commons.jpg', alt: '沖繩美麗海水族館黑潮之海大水槽的鯨鯊與觀眾' },
  { id: 'penghu-fossil', city: '澎湖', name: '澎湖化石館', line: '從澎湖水道走近潘氏澎湖鱷', tag: '化石・古生物', image: '/assets/fossil-penghu-crocodile-gov.jpg', alt: '澎湖縣政府 2025 年拍攝的潘氏澎湖鱷骨架展場照片' },
  { id: 'zuojhen-fossil', city: '臺南', name: '臺南左鎮化石園區', line: '沿菜寮溪尋找早坂犀與古鱷', tag: '化石・地層', image: '/assets/fossil-zuojhen-building-commons.jpg', alt: '臺南左鎮化石園區過往館舍外觀照片' },
];

function officialUrl(value: string | null | undefined) {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
  catch { return null; }
}
function formatTaipei(value: string | null | undefined) {
  if (!value || Number.isNaN(Date.parse(value))) return null;
  return new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
function sourceMessage(museum: Museum) {
  const imported = formatTaipei(museum.lastSuccessAt);
  const official = formatTaipei(museum.lastOfficialSuccessAt);
  const coverageWarning = museum.coverageStatus === 'deferred_partial'
    ? '官方展覽清單疑似不完整，本次暫緩下架判定；請核對館方原頁。' : '';
  const reviewWarning = museum.pendingReviewCount > 0
    ? `另有 ${museum.pendingReviewCount} 筆來源紀錄待人工核對（可能包含歷史資料），未列入搜尋。` : '';
  let message: string;
  switch (museum.dataStatus) {
    case 'manual': message = imported ? `人工核對；最後匯入：${imported}。展期變動請查館方。` : '人工核對資料；請查館方最新公告。'; break;
    case 'recent': message = `最近 14 天內曾成功取得官方來源（${official}）；各館展覽仍請以官網為準。`; break;
    case 'stale': message = `超過 14 天沒有成功取得官方來源；上次成功：${official}。請查館方原頁。`; break;
    case 'failed': message = `最近一次同步失敗；${official ? `上次取得官方來源：${official}。` : '尚無成功取得官方來源紀錄。'}請查館方原頁。`; break;
    case 'untracked': message = imported ? `已有匯入資料（${imported}），但沒有可核對的官方同步紀錄；請查館方原頁。` : '官方同步狀態尚無法核對；請查館方原頁。'; break;
    case 'snapshot': message = '本機展示快照，沒有線上同步；展期請查館方公告。'; break;
    case 'never': message = imported ? `已有匯入資料（${imported}），尚無成功取得官方來源紀錄；請查館方公告。` : '尚無成功取得官方來源紀錄；請查館方最新公告。'; break;
    default: message = '無法核對資料更新狀態；請查館方最新公告。';
  }
  return [coverageWarning, message, reviewWarning].filter(Boolean).join(' ');
}
function sourceLabel(item: Exhibition) {
  if (item.isSample) return '模擬資料';
  if (item.sourceStatus === 'curated') return '人工核對';
  if (item.sourceStatus === 'official_page') return '館方頁同步';
  return '公開資料';
}
function todayTaipei() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function searchParams(filters: Filters, offset = 0) {
  const params = new URLSearchParams();
  for (const name of ['q', 'city', 'museum', 'status', 'admission', 'asOf'] as const) {
    const value = filters[name].trim();
    if (value) params.set(name, value);
  }
  if (filters.includeSample) params.set('includeSample', 'true');
  params.set('limit', String(pageSize));
  if (offset) params.set('offset', String(offset));
  return params;
}

const emptyFilters: Filters = { q: '', city: '', museum: '', status: 'active', admission: 'all', asOf: '', includeSample: false };
/** Filters live in the address so Back from a guide page, and shared links, keep the search. */
function filtersFromAddress(): Filters {
  const query = new URLSearchParams(location.search);
  const status = query.get('status') ?? '';
  const asOf = query.get('asOf') ?? '';
  return { ...emptyFilters, q: (query.get('q') ?? '').slice(0, 100), museum: query.get('museum') ?? '',
    city: cities.includes(query.get('city') ?? '') ? query.get('city')! : '',
    status: statusOptions.some((option) => option.value === status) ? status : 'active',
    admission: query.get('admission') === 'free' ? 'free' : 'all',
    asOf: /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? asOf : '' };
}
function saveFiltersToAddress(filters: Filters) {
  const query = new URLSearchParams(location.search);
  for (const name of ['q', 'city', 'museum', 'status', 'admission', 'asOf'] as const) {
    if (filters[name].trim() && filters[name] !== emptyFilters[name]) query.set(name, filters[name].trim());
    else query.delete(name);
  }
  const text = query.toString();
  history.replaceState(history.state, '', `${location.pathname}${text ? `?${text}` : ''}${location.hash}`);
}

function CompassIcon() {
  return <svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="1.5"/><circle cx="32" cy="32" r="20" stroke="currentColor" opacity=".4"/><path d="m39 25-5 10-10 5 5-10 10-5Z" fill="currentColor"/><path d="M32 2v8M32 54v8M2 32h8M54 32h8" stroke="currentColor" strokeWidth="1.5"/></svg>;
}

function ExcavationLoader() {
  return <div className="excavation-loader" role="status" aria-live="polite">
    <div className="dig-window" aria-hidden="true"><span className="dig-sun"/><span className="dig-relic">◇</span><span className="dig-brush"/><span className="dig-layer dig-layer-one"/><span className="dig-layer dig-layer-two"/></div>
    <div><strong>正在拂去資料塵土</strong><p>尋找展覽檔案中的新線索…</p></div>
  </div>;
}

function ExhibitionCard({ item, number, museum, asOf, expanded, onToggle }: { item: Exhibition; asOf: string; number: number; museum?: Museum; expanded: boolean; onToggle: () => void }) {
  const url = officialUrl(item.sourceUrl);
  const special = item.ticketing?.exhibition;
  const general = item.ticketing?.generalAdmission;
  const admission = special?.price ?? (item.admissionStatus === 'free' ? '免費（以館方公告為準）' : item.priceNote || '尚未核對，請查展覽官方頁');
  const status = { ongoing: '展出中', upcoming: '即將開始', ended: '已結束' }[item.exhibitionStatus as 'ongoing' | 'upcoming' | 'ended'] ?? '展期待核對';
  const left = daysLeft(item.startDate, item.endDate, asOf);
  const ending = left === 1 ? '最後一天' : left !== null && left <= 14 ? `剩 ${left} 天` : '';
  return <article className={`exhibit-card${expanded ? ' is-open' : ''}${item.isSample ? ' is-sample' : ''}`}>
    <div className="exhibit-card-head"><span>DISCOVERY FILE / {String(number).padStart(3, '0')}</span><span className="stamp">{sourceLabel(item)}</span></div>
    <div className="exhibit-card-body"><p className="exhibit-status"><span className="status-dot"/>{status}{ending && <b className="ending-soon"> · {ending}</b>}{item.admissionStatus === 'free' ? ' · 免費' : ''}</p>
      <h3>{item.title}</h3><p className="exhibit-place">{item.museumName} <span>／</span> {item.city}</p>
      <div className="date-ribbon"><small>展覽日期</small><strong>{item.startDate} — {item.endDate}</strong></div>
      <p className="exhibit-summary">{item.summary || '前往官方頁面查看展覽介紹與參觀資訊。'}</p>
    </div>
    <div className="exhibit-actions"><button type="button" aria-expanded={expanded} onClick={onToggle}>{expanded ? '收起檔案' : '翻開展覽檔案'} <span aria-hidden="true">{expanded ? '−' : '+'}</span></button>{url && <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`前往 ${item.title} 的官方頁面`} onClick={() => trackOfficialExhibitionClick(item)}>館方原頁 ↗</a>}</div>
    {expanded && <div className="exhibit-details">
      <dl><div><dt>展區</dt><dd>{item.art?.venueArea || item.venue || '以館方公告為準'}{item.art?.floor ? `（${item.art.floor}）` : ''}</dd></div><div><dt>本展票價</dt><dd>{admission}</dd></div>{general && <div><dt>一般入館</dt><dd>{general.price}（{general.label}；不代表本展票價）</dd></div>}{item.lastSeenAt && <div><dt>資料更新</dt><dd>{formatTaipei(item.lastSeenAt)}</dd></div>}{item.art?.artistNames.length ? <div><dt>參展藝術家</dt><dd>{item.art.artistNames.join('、')}</dd></div> : null}{item.art?.curatorNames.length ? <div><dt>策展人</dt><dd>{item.art.curatorNames.join('、')}</dd></div> : null}</dl>
      {item.art?.relatedEvents.length ? <div className="detail-links"><span>相關活動（場次可能已結束，請查館方）：</span>{item.art.relatedEvents.map((event) => <a key={event.sourceUrl} href={officialUrl(event.sourceUrl) || '#explore-title'} target="_blank" rel="noopener noreferrer">{event.title} ↗</a>)}</div> : null}
      {museum && (museum.dataStatus !== 'recent' || museum.coverageStatus === 'deferred_partial' || museum.pendingReviewCount > 0) && <p className="source-note">{sourceMessage(museum)}</p>}
      {(special || general) && <><p className="ticket-caveat">票務最後人工核對：{special?.checkedOn || general?.checkedOn}。票種與是否另購特展票，以館方為準。</p><div className="detail-links">
        {special && <><a href={officialUrl(special.infoUrl) || '#tickets'} target="_blank" rel="noopener noreferrer">特展票價 ↗</a>{officialUrl(special.purchaseUrl) && <a href={special.purchaseUrl || ''} target="_blank" rel="noopener noreferrer">特展購票 ↗</a>}</>}
        {general && <><a href={officialUrl(general.infoUrl) || '#tickets'} target="_blank" rel="noopener noreferrer">一般票價 ↗</a>{officialUrl(general.purchaseUrl) && <a href={general.purchaseUrl || ''} target="_blank" rel="noopener noreferrer">一般入館購票 ↗</a>}</>}
      </div></>}
    </div>}
  </article>;
}

function App() {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const returningToTop = useRef(false);
  const [museums, setMuseums] = useState<Museum[]>([]);
  const [museumError, setMuseumError] = useState('');
  const [filters, setFilters] = useState<Filters>(filtersFromAddress);
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [items, setItems] = useState<Exhibition[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [slowLoading, setSlowLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const demoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const searchGeneration = useRef(0);
  const searchIntent = useRef(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visit, setVisit] = useState<Visit | null>(null);
  const [visitLoading, setVisitLoading] = useState(false);
  const [visitError, setVisitError] = useState(false);
  const [preview, setPreview] = useState(false);
  const [ticketCity, setTicketCity] = useState('');
  const [chimeiActivities, setChimeiActivities] = useState<ChimeiActivitySnapshot | null>(null);
  const [activityError, setActivityError] = useState(false);

  useEffect(() => () => { if (demoTimer.current) clearTimeout(demoTimer.current); }, []);

  useEffect(() => {
    if (!loading) { setSlowLoading(false); return; }
    const timer = setTimeout(() => setSlowLoading(true), 8000);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    const update = () => {
      if (window.scrollY <= 1) returningToTop.current = false;
      setShowBackToTop(window.scrollY >= 600 || returningToTop.current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    if (location.hash === '#explore-title') {
      const frame = requestAnimationFrame(() => document.getElementById('explore-title')?.scrollIntoView());
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData<{ items: Museum[] }>('/museums', controller.signal,
      (snapshot) => snapshot.museums as { items: Museum[] }).then(({ data }) => {
      setMuseumError('');
      setMuseums(data.items);
      const requested = new URLSearchParams(location.search).get('museum');
      const found = data.items.find((entry) => entry.id === requested && entry.sourceStatus !== 'planned');
      setFilters((current) => (found ? { ...current, city: found.city, museum: found.id }
        : current.museum ? { ...current, museum: '' } : current));
    }).catch((error: Error) => { if (error.name !== 'AbortError') setMuseumError(error.message); });
    fetch(backendUrl('/preview-status')).then((response) => response.ok ? response.json() : null).then((data) => setPreview(Boolean(data?.preview))).catch(() => {});
    fetch(appUrl('chimei-activities.json'), { signal: controller.signal }).then((response) => {
      if (!response.ok) throw new Error('奇美活動快照暫時無法載入');
      return response.json();
    }).then((data: ChimeiActivitySnapshot) => setChimeiActivities(data))
      .catch((error: Error) => { if (error.name !== 'AbortError') setActivityError(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const generation = ++searchGeneration.current;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    setLoading(true);
    setLoadingMore(false);
    setSearchError('');
    setLoadMoreError('');
    const delay = filters.q ? 220 : 0;
    timer = setTimeout(async () => {
      try {
        const params = searchParams(filters);
        const { data, snapshotAt: copiedAt } = await loadData<{ items: Exhibition[]; total: number }>(
          `/exhibitions?${params}`, controller.signal,
          (snapshot) => searchSnapshot(snapshot.exhibitions, params, todayTaipei()) as { items: Exhibition[]; total: number });
        if (generation !== searchGeneration.current) return;
        setSnapshotAt(copiedAt);
        setItems(data.items);
        setTotal(data.total);
        setExpandedId(null);
        setLoading(false);
        if (searchIntent.current) {
          searchIntent.current = false;
          trackExhibitionSearchCompleted(filters, data.total);
        }
      } catch (error) {
        if (controller.signal.aborted || generation !== searchGeneration.current) return;
        setSearchError(error instanceof Error ? error.message : unavailableMessage);
        setLoading(false);
        searchIntent.current = false;
      }
    }, delay);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [filters, refreshKey]);

  async function loadMore() {
    if (loading || loadingMore || items.length >= total) return;
    const generation = searchGeneration.current;
    setLoadingMore(true);
    setLoadMoreError('');
    try {
      const params = searchParams(filters, items.length);
      const { data } = await loadData<{ items: Exhibition[]; total: number }>(
        `/exhibitions?${params}`, new AbortController().signal,
        (snapshot) => searchSnapshot(snapshot.exhibitions, params, todayTaipei()) as { items: Exhibition[]; total: number });
      if (generation !== searchGeneration.current) return;
      setItems((current) => [...current, ...data.items]);
      setTotal(data.total);
    } catch (error) {
      if (generation !== searchGeneration.current) return;
      setLoadMoreError('後續展覽暫時無法載入');
    } finally {
      if (generation === searchGeneration.current) setLoadingMore(false);
    }
  }

  function replayDig() {
    if (demoTimer.current) clearTimeout(demoTimer.current);
    setDemoLoading(true);
    demoTimer.current = setTimeout(() => { setDemoLoading(false); demoTimer.current = null; }, 6000);
  }

  useEffect(() => {
    if (!filters.museum) { setVisit(null); setVisitError(false); return; }
    const controller = new AbortController();
    setVisitLoading(true);
    setVisitError(false);
    const date = filters.asOf || todayTaipei();
    fetch(backendUrl(`/visit-status?${new URLSearchParams({ museum: filters.museum, date })}`), { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error('開館資訊暫時無法核對'); return response.json(); })
      .then((info: Visit) => { setVisit(info); setVisitLoading(false); })
      .catch((error: Error) => { if (error.name !== 'AbortError') { setVisitError(true); setVisitLoading(false); } });
    return () => controller.abort();
  }, [filters.museum, filters.asOf]);

  const availableMuseums = useMemo(() => museums.filter((museum) => museum.sourceStatus !== 'planned'), [museums]);
  const museumOptions = availableMuseums.filter((museum) => !filters.city || museum.city === filters.city);
  const selectedMuseum = availableMuseums.find((museum) => museum.id === filters.museum);
  const ticketMuseums = museums.filter((museum) => museum.generalAdmission && (!ticketCity || museum.city === ticketCity));
  const ticketCities = [...new Set(museums.filter((museum) => museum.generalAdmission).map((museum) => museum.city))];
  const activitySnapshotOld = chimeiActivities && Date.now() - Date.parse(chimeiActivities.checkedAt) > 14 * 86400_000;
  useEffect(() => { saveFiltersToAddress(filters); }, [filters]);
  const updateFilter = <K extends keyof Filters>(name: K, value: Filters[K]) => {
    searchIntent.current = true;
    setFilters((current) => ({ ...current, [name]: value }));
  };
  const retrySearch = () => { searchIntent.current = true; retryBackend(); setRefreshKey((value) => value + 1); };

  return <>
    <a className="skip-link" href="#results">跳到展覽結果</a>
    <header className="site-header"><div className="header-inner"><a className="brand" href={appUrl()} aria-label="展館雷達首頁"><span className="brand-glyph">✧</span><span>展館 <b>雷達</b><small>博物館・美術館・表演與自然探索</small></span></a><nav aria-label="主要導覽"><a href="#explore-title">找展覽</a><a href="#activities">奇美活動</a><a href="#performances">表演節目</a><a href={appUrl('explore/ocean/')}>深海探勘</a><a href={appUrl('explore/fossils/')}>化石探勘</a><a href={appUrl('explore/collections/')}>館藏圖鑑</a><a href="#guides">博物館與美術館</a><a href="#trip">交通與住宿</a><a href="#tickets">票務索引</a></nav><a className="lang-switch" href={appUrl(`en/${filters.museum ? `?museum=${filters.museum}#exhibitions` : ''}`)} lang="en" hrefLang="en">EN</a></div></header>
    <nav className="desktop-section-nav" aria-label="頁面快速跳轉" hidden={!showBackToTop}>
      <span>快速跳轉</span>
      <a className="section-jump exhibitions" href="#explore-title" aria-label="找展覽" title="找展覽"><i aria-hidden="true">⌕</i><span><b>找展覽</b><small>近期特展</small></span></a>
      <a className="section-jump chimei" href="#activities" aria-label="奇美活動" title="奇美活動"><i aria-hidden="true">♜</i><span><b>奇美活動</b><small>活動與節目</small></span></a>
      <a className="section-jump performance" href="#performances" aria-label="表演節目" title="表演節目"><i aria-hidden="true">◒</i><span><b>表演節目</b><small>場次與舞台</small></span></a>
      <a className="section-jump ocean" href={appUrl('explore/ocean/')} aria-label="深海探勘" title="深海探勘"><i aria-hidden="true">≈</i><span><b>深海探勘</b><small>海洋生物</small></span></a>
      <a className="section-jump fossils" href={appUrl('explore/fossils/')} aria-label="化石探勘" title="化石探勘"><i aria-hidden="true">◌</i><span><b>化石探勘</b><small>遠古生命</small></span></a>
      <a className="section-jump guides" href="#guides" aria-label="館所圖鑑" title="館所圖鑑"><i aria-hidden="true">⌂</i><span><b>館所圖鑑</b><small>認識館舍</small></span></a>
      <a className="section-jump tickets" href="#tickets" aria-label="票務索引" title="票務索引"><i aria-hidden="true">↗</i><span><b>票務索引</b><small>出發前核對</small></span></a>
      <a className="desktop-section-nav-top" href="#hero-title" aria-label="回到上方" title="回到上方">↑ 回到上方</a>
    </nav>
    <main>
      <section className="hero" aria-labelledby="hero-title"><div className="hero-grain" aria-hidden="true"/><div className="hero-inner"><div className="hero-copy-block"><p className="eyebrow"><span className="eyebrow-line"/> 展館雷達 ／ EXHIBITION &amp; VENUE RADAR</p><h1 id="hero-title">探索台灣<br/><span>近期展覽</span></h1><p className="hero-lede">整理台灣博物館、美術館與特色特展資訊，快速查詢展覽日期、地點與官方資訊。出發前，再到館方確認最新公告。</p><div className="hero-actions"><a className="primary-cta" href="#explore-title">找近期展覽 <span aria-hidden="true">↗</span></a><a className="text-cta" href="#guides">先認識博物館 <span aria-hidden="true">→</span></a></div><div className="hero-coordinate">25° N — 22° N <span>／</span> TAIWAN VENUE GUIDES</div></div><div className="hero-art" aria-label="古文明展品的考古檔案視覺"><span className="art-corner art-corner-top"/><img src={appUrl('/assets/egypt-writing-user.jpg')} alt="博物館內的羅塞塔石碑複製品展示，表面刻有古代文字"/><span className="art-corner art-corner-bottom"/><div className="artifact-tag"><span>FIELD NOTE / 001</span><strong>文字留下的線索</strong><small>古文明 · 自攝展品照片</small></div><div className="art-seal" aria-hidden="true"><CompassIcon/></div></div></div><div className="hero-bottom"><span>SCROLL TO DISCOVER</span><span className="hero-bottom-line"/><span>考古不是回到過去，而是重新看見現在。</span></div></section>

      <section className="discover-intro" aria-labelledby="discover-title"><div className="section-kicker"><span>01</span> START WITH A CLUE</div><div className="intro-heading"><h2 id="discover-title">每座博物館，<em>都是一處新現場。</em></h2><p>從古文明、遠古生命到海洋深處，先選一條線索，再走進自己的探索路線。照片是展品或場館現場紀錄；詳細展覽與開放資訊請以館方為準。</p></div><div className="story-grid"><a className="story-card" href={appUrl('?museum=chimei#explore-title')}><div className="story-image"><img src={appUrl('/assets/egypt-writing-user.jpg')} alt="古埃及文字展示品" loading="lazy"/></div><div className="story-content"><span>CLUE 01 / ANCIENT WORLDS</span><h3>文字與古文明</h3><p>自攝古文明展品作為探索主題示意；點入查看奇美相關展覽，照片並非奇美館藏介紹。</p><b>探索奇美相關展覽 ↗</b></div></a><a className="story-card" href={appUrl('explore/fossils/')}><div className="story-image"><img src={appUrl('/assets/nmns-dinosaur-user.jpg')} alt="科博館展櫃內的恐龍骨骼，作為化石主題示意" loading="lazy"/></div><div className="story-content"><span>CLUE 02 / DEEP TIME</span><h3>化石與遠古生命</h3><p>從澎湖與左鎮兩座化石館開始，沿地層讀古生物的線索。</p><b>進入化石探勘 ↗</b></div></a><a className="story-card sea-story" href={appUrl('explore/ocean/')}><div className="story-image"><img src={appUrl('/assets/nmmba-kelp-commons.jpg')} alt="國立海洋生物博物館世界水域館的海藻森林展示缸" loading="lazy"/></div><div className="story-content"><span>CLUE 03 / OCEAN DEPTHS</span><h3>深海與海洋生物</h3><p>沿著海藻森林下潛，認識海生館與沖繩美麗海的真實展區、特色生物與水下觀察。</p><b>進入深海探勘 ↘</b></div></a></div></section>

      <section className="explore-section" aria-labelledby="explore-title"><div className="section-kicker light"><span>02</span> THE EXHIBITION ARCHIVE</div><div className="explore-heading"><div><h2 id="explore-title">近期展覽與特展</h2><p>輸入展名、館所或城市，或用下方條件篩選。</p></div><div className="explore-emblem" aria-hidden="true"><CompassIcon/></div></div>
        {preview && <p className="preview-note" role="status">本機展示快照：展覽資料並非即時同步，模擬資料需主動勾選才顯示。</p>}
        <div className="search-panel" role="search" aria-label="搜尋特展"><div className="search-top"><label className="search-keyword"><span>01 / 展名、館所或城市</span><input type="search" value={filters.q} onChange={(event) => updateFilter('q', event.target.value)} placeholder="例如：法老、奇美、臺中" autoComplete="off"/></label><label><span>02 / 選擇城市</span><select value={filters.city} onChange={(event) => { searchIntent.current = true; setFilters((current) => ({ ...current, city: event.target.value, museum: '' })); }}><option value="">全臺灣</option>{cities.map((city) => <option key={city} value={city}>{city}</option>)}</select></label><label><span>03 / 指定館所</span><select value={filters.museum} onChange={(event) => updateFilter('museum', event.target.value)}><option value="">{filters.city ? '該地區所有博物館' : '所有博物館'}</option>{museumOptions.map((museum) => <option key={museum.id} value={museum.id}>{museum.name}</option>)}</select></label></div><div className="search-bottom"><div className="status-tabs" role="group" aria-label="展覽狀態">{statusOptions.map((option) => <button key={option.value} type="button" className={filters.status === option.value ? 'active' : ''} aria-pressed={filters.status === option.value} onClick={() => updateFilter('status', option.value)}>{option.label}</button>)}</div><button type="button" className="refresh-button" onClick={retrySearch}>重新查詢 ↗</button></div><div className="advanced-filters"><label>入場資訊<select value={filters.admission} onChange={(event) => updateFilter('admission', event.target.value)}><option value="all">不限票價</option><option value="free">明確標示免費</option></select></label><label>想去的日期<input type="date" value={filters.asOf} onChange={(event) => updateFilter('asOf', event.target.value)} aria-label="以此日期判斷展覽狀態"/></label><label className="sample-check"><input type="checkbox" checked={filters.includeSample} onChange={(event) => updateFilter('includeSample', event.target.checked)}/> 顯示測試資料</label></div></div>
        <p className="search-note">狀態依展期與你選的日期計算；「免費」只收錄明確標示免費的資料。未提供票價不推斷為免費。</p>
        <div className="status-panels"><aside className={`status-panel${selectedMuseum && (selectedMuseum.dataStatus !== 'recent' || selectedMuseum.coverageStatus === 'deferred_partial' || selectedMuseum.pendingReviewCount > 0) ? ' caution' : ''}`} aria-live="polite"><span>資料來源狀態</span><strong>{selectedMuseum ? selectedMuseum.name : '各館資料更新方式不同'}</strong><p>{selectedMuseum ? sourceMessage(selectedMuseum) : '選擇一間博物館，查看最後成功匯入與官方同步狀態。參觀前請開啟展覽的官方連結核對。'}</p>{officialUrl(selectedMuseum?.homepageUrl) && <a href={selectedMuseum!.homepageUrl} target="_blank" rel="noopener noreferrer">查看館方網站 ↗</a>}</aside><aside className={`status-panel visit ${visit?.status || ''}`} aria-live="polite"><span>出發前確認</span><strong>{visitLoading ? '正在核對開館資訊' : visitError ? '開館資訊暫時無法核對' : !selectedMuseum ? '平常開放時間已整理' : visit?.status === 'closed' ? '休館提醒' : visit?.status === 'open' ? '館方行事曆顯示開館' : '請向館方確認'}</strong><p>{visitLoading ? '正在讀取館方資料…' : visitError ? '請查看館方最新公告後再出發。' : visit?.message || '已收錄館所的平常時間可查本站導覽；其他館所及特殊日請以館方公告為準。'}</p>{selectedMuseum && <div className="status-links"><a href={guides.some((guide) => guide.id === selectedMuseum.id) ? appUrl(`guides/${encodeURIComponent(selectedMuseum.id)}.html`) : selectedMuseum.homepageUrl}>查看參觀資訊 ↗</a>{officialUrl(visit?.sourceUrl) && <a href={visit!.sourceUrl} target="_blank" rel="noopener noreferrer">館方開放資訊 ↗</a>}{officialUrl(visit?.newsUrl) && <a href={visit!.newsUrl || ''} target="_blank" rel="noopener noreferrer">館方最新消息 ↗</a>}</div>}</aside></div>
        {snapshotAt && <p className="preview-note" role="status"><strong>即時查詢暫停中，以下是 {formatTaipei(snapshotAt)} 的資料備份。</strong>展期可能已有異動，出發前請開啟館方原頁確認。</p>}
        <div className="results-heading" id="results">
          <div><span>UNEARTHED RECORDS</span><h3>{loading || demoLoading ? '正在發掘檔案…' : searchError ? '展覽資料暫時無法提供' : `找到 ${total} 場特展`}</h3></div>
          <div className="results-tools"><p>每筆展覽皆附館方或資料來源連結</p><button type="button" onClick={replayDig} disabled={demoLoading} aria-label="觀看文物發掘動畫">{demoLoading ? '發掘中…' : '觀看發掘動畫 ↻'}</button></div>
        </div>
        <div className="results-region" aria-busy={loading || demoLoading}>
          {loading || demoLoading ? <><ExcavationLoader/>{loading && slowLoading && <p role="status">展覽資料仍在連線，伺服器可能正在啟動。你可先瀏覽館所圖鑑；若持續沒有結果，請按「重新查詢」。</p>}</> : searchError ? <div className="empty-state"><strong>線索暫時中斷</strong><p>{searchError}</p><p className="official-fallback">{officialSites.map((site) => <a key={site.url} href={site.url} target="_blank" rel="noopener noreferrer">{site.name} ↗</a>)}</p><button type="button" onClick={retrySearch}>再試一次</button></div> : items.length ? <>
            <div className="exhibit-grid">{items.map((item, index) => <ExhibitionCard key={item.id} item={item} number={index + 1} asOf={filters.asOf || todayTaipei()} museum={availableMuseums.find((entry) => entry.id === item.museumId)} expanded={expandedId === item.id} onToggle={() => { if (expandedId !== item.id) trackExhibitionDetailOpen(item); setExpandedId(expandedId === item.id ? null : item.id); }}/>)}</div>
            <div className="more-results"><span>目前顯示 {items.length} / {total} 筆展覽</span>{items.length < total && <button type="button" onClick={loadMore} disabled={loadingMore}>{loadingMore ? '正在繼續發掘…' : '載入更多展覽 ↓'}</button>}{loadMoreError && <p role="alert">{loadMoreError}，請再試一次。</p>}</div>
          </> : <div className="empty-state"><div className="empty-symbol" aria-hidden="true">⌕</div><strong>本站目前沒有符合條件的已收錄特展</strong><p>{filters.admission === 'free' ? '免費篩選只包含館方明確標示免費的特展；取消票價條件可以查看更多展覽。' : `${filters.q ? '可縮短關鍵字，或清空關鍵字改用城市、館所選單；' : '試試其他城市、展覽狀態或入場條件；'}這不代表館方沒有其他展覽。`}</p>{filters.museum === 'chimei' && <p><a href="https://www.chimeimuseum.org/exhibition-event" target="_blank" rel="noopener noreferrer">查看奇美官方展覽與活動 ↗</a></p>}<button type="button" onClick={() => { searchIntent.current = true; setFilters(emptyFilters); }}>清除篩選</button></div>}
        </div>
      </section>

      <section className="guides-section" id="guides" aria-labelledby="guides-title"><div className="section-kicker"><span>03</span> MUSEUM FIELD NOTES</div><div className="intro-heading"><h2 id="guides-title">館所圖鑑，<em>從這裡展開。</em></h2><p>臺灣博物館、美術館與表演場館，延伸到沖繩海洋與澎湖、左鎮化石館。例行時間為人工核對，特殊日子出發前仍須看館方公告；沖繩與兩座化石館目前只提供靜態導覽，不列入特展搜尋。</p></div><a className="atlas-home-link" href={appUrl('explore/collections/')}>開啟館藏與展品圖鑑 · 每館一個觀察入口 ↗</a><div className="guide-grid">{guides.map((guide, index) => <a className="guide-card" key={guide.id} href={appUrl(`guides/${guide.id}.html`)}><div className="guide-image"><img src={appUrl(guide.image)} alt={guide.alt} loading="lazy"/></div><div className="guide-card-copy"><span>FIELD GUIDE {String(index + 1).padStart(2, '0')} / {guide.city}</span><h3>{guide.name}</h3><p>{guide.line}</p><div><b>{guide.tag}</b><strong aria-hidden="true">↗</strong></div></div></a>)}</div><p className="guide-photo-note">照片包含館舍外觀、相關化石示例與過往展場紀錄，並非當期展件清單。<a href={appUrl('photo-credits.html')}>查看照片來源與授權 ↗</a></p></section>

      <section className="guides-section trip-home" id="trip" aria-labelledby="trip-title"><div className="intro-heading"><h2 id="trip-title">怎麼去，<em>住哪裡。</em></h2><p>選出發地與館所，查看大眾運輸步驟、單程票價與附近的合法背包旅館。票價取自交通部開放資料；尚未核對的路段會直接註明。</p></div><TripPlanner lang="zh" venue={filters.museum || undefined}/></section>

      <section className="tickets-section" id="tickets" aria-labelledby="tickets-title"><div className="section-kicker"><span>04</span> PLAN YOUR VISIT</div><div className="intro-heading"><h2 id="tickets-title">出發前，<em>先核對票務。</em></h2><p>以下為一般入館或常設展票價，不等於每檔特展門票。優惠、預約與售票狀態以館方頁面為準。</p></div><div className="ticket-city-tabs" role="group" aria-label="依城市查看票務"><button type="button" className={!ticketCity ? 'active' : ''} aria-pressed={!ticketCity} onClick={() => setTicketCity('')}>全部館所</button>{ticketCities.map((city) => <button type="button" key={city} className={ticketCity === city ? 'active' : ''} aria-pressed={ticketCity === city} onClick={() => setTicketCity(city)}>{city}</button>)}</div>{!ticketMuseums.length && <p className="ticket-unavailable">{museumError ? '票務資料暫時無法載入，請從上方館所導覽查看平常票價，並以館方公告為準。' : '正在讀取票務資料…'}</p>}<div className="ticket-grid">{ticketMuseums.map((museum) => { const ticket = museum.generalAdmission!; return <article className="ticket-card" key={museum.id}><span>{museum.city} / {ticket.label}</span><h3>{museum.name}</h3><strong>{ticket.price}</strong><p>{ticket.note}</p><div className="ticket-card-links"><a href={officialUrl(ticket.infoUrl) || '#tickets'} target="_blank" rel="noopener noreferrer">官方票價 ↗</a>{officialUrl(ticket.purchaseUrl) ? <a href={ticket.purchaseUrl || ''} target="_blank" rel="noopener noreferrer">購票入口 ↗</a> : <small>依館方說明購票</small>}</div><small>最後人工核對：{ticket.checkedOn}</small></article>; })}</div></section>
      <section className="activities-section" id="activities" aria-labelledby="activities-title"><div className="section-kicker"><span>05</span> CHIMEI EVENTS & PROGRAMMES</div><div className="intro-heading"><h2 id="activities-title">奇美活動，<em>不只有限期特展。</em></h2><p>工作坊、音樂節、VR 與實境遊戲屬於活動／節目，和上方特展搜尋分開。以下是一次館方清單快照，非即時場次或售票狀態。</p></div>
        <p className="activity-source">{chimeiActivities ? `館方清單核對：${formatTaipei(chimeiActivities.checkedAt) || chimeiActivities.checkedAt}；共 ${chimeiActivities.items.length} 筆。` : activityError ? '活動快照暫時無法載入。' : '正在開啟活動檔案…'} {activitySnapshotOld && <strong>快照已超過 14 天，可能有異動。</strong>}出發或購票前，請逐筆開啟<a href="https://www.chimeimuseum.org/exhibition-event" target="_blank" rel="noopener noreferrer">奇美官方活動頁 ↗</a>確認日期與名額。</p>
        {chimeiActivities && <div className="activity-grid">{chimeiActivities.items.map((item) => <article className="activity-card" key={item.id}><span>{item.type || '活動與節目'} · 奇美博物館</span><h3>{item.title}</h3><p className="activity-date">{item.dateText}</p><a href={officialUrl(item.sourceUrl) || chimeiActivities.sourceUrl} target="_blank" rel="noopener noreferrer">查看館方活動詳情 ↗</a></article>)}</div>}
      </section>
      <Performances/>
    </main><footer className="site-footer"><div><span className="footer-brand">✧ 展館雷達</span><p>沿著真實資料，繼續探索未知。</p></div><p>資訊取自各博物館與政府公開資料；展期、票價、休館與入場規定，以館方公告為準。<a href={appUrl('privacy.html')}>網站流量與隱私說明</a></p><a href="#hero-title">回到頂端 ↑</a></footer>
    <button className="back-to-top" type="button" hidden={!showBackToTop} aria-label="回到頂部" title="回到頂部"
      onClick={() => {
        returningToTop.current = true;
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }}>
      <span aria-hidden="true">↑</span>
    </button>
  </>;
}

const oldSection = window.location.hash;
if (/^#(?:deep-sea|sea-|expeditions)/.test(oldSection)) {
  window.location.replace(`${appUrl('explore/ocean/')}${oldSection}`);
} else if (/^#fossils?(?:-|$)/.test(oldSection)) {
  window.location.replace(`${appUrl('explore/fossils/')}${oldSection}`);
} else {
  createRoot(document.getElementById('root')!).render(<App/>);
}
