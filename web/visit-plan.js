import { mountTripPlanner } from './trip.js';

const content = document.querySelector('.guide-content');
const venue = location.pathname.split('/').pop().replace(/\.html$/, '');
if (content) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./trip.css', import.meta.url).href }));
  fetch(new URL('./travel.json', import.meta.url)).then((response) => (response.ok ? response.json() : null)).then((travel) => {
    if (!travel?.venues?.[venue]) return;
    let section = document.getElementById('getting-there');
    if (!section) {
      section = Object.assign(document.createElement('section'), { className: 'trip-section', id: 'getting-there' });
      content.querySelector('.transport-plan, .guide-next')?.before(section);
    }
    mountTripPlanner(section, { lang: document.documentElement.lang.startsWith('en') ? 'en' : 'zh', travel, venue,
      hostelsUrl: new URL('./hostels.json', import.meta.url).href });
    // The section grows after load, so repeat the jump for links that point at or below it.
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
  }).catch(() => {});
}
