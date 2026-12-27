import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { appUrl } from '../runtime-url';
import './english.css';

export function Page({ chinese, current, skip, children }: { chinese: string; current?: string; skip: string; children: ReactNode }) {
  const [far, setFar] = useState(false);
  useEffect(() => {
    const update = () => setFar(window.scrollY > 700);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  const links: [string, string, string][] = [['exhibitions', 'en/#exhibitions', 'Exhibitions'], ['plan', 'en/#plan', 'Airport and hostels'], ['guides', 'en/#guides', 'Venues'],
    ['tickets', 'en/#tickets', 'Tickets'], ['ocean', 'en/explore/ocean/', 'Ocean'], ['fossils', 'en/explore/fossils/', 'Fossils'], ['collections', 'en/explore/collections/', 'Collections']];
  return <>
    <a className="skip-link" href={skip}>Skip to content</a>
    <header className="site-header"><div className="header-inner">
      <a className="brand" href={appUrl('en/')} aria-label="Event Radar home"><span className="brand-glyph" aria-hidden="true">✧</span><span>Event <b>Radar</b><small>Museums in Taiwan</small></span></a>
      <nav aria-label="Main">{links.map(([id, href, label]) => <a key={id} href={appUrl(href)} aria-current={current === id ? 'page' : undefined}>{label}</a>)}</nav>
      <a className="lang-switch" href={chinese} lang="zh-Hant" hrefLang="zh-Hant">中文</a>
    </div></header>
    {children}
    <footer className="site-footer"><div><span className="footer-brand">✧ Event Radar</span><p>An independent guide to exhibitions in Taiwan.</p></div><p>Information comes from museums and government open data. The venue has the final word on dates, prices, closing days and entry rules. <a href={appUrl('privacy.html')}>Analytics and privacy (Chinese)</a> · <a href={appUrl('photo-credits.html')}>Photo credits (Chinese)</a></p><a href="#top">Back to top ↑</a></footer>
    <button className="back-to-top" type="button" hidden={!far} aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}><span aria-hidden="true">↑</span></button>
  </>;
}
