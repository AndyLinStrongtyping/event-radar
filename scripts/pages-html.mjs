/** zh-Hant and English pages mirror each other: "x" and "en/x". */
export function alternateLinks(page, root) {
  const chinese = page.replace(/^en\//, '');
  const url = (path) => new URL(path, root).href;
  return `<link rel="alternate" hreflang="zh-Hant" href="${url(chinese)}"><link rel="alternate" hreflang="en" href="${url(`en/${chinese}`)}"><link rel="alternate" hreflang="x-default" href="${url(`en/${chinese}`)}">`;
}

/** Root-absolute links work on the Node host; a project site lives under /event-radar/. */
export function rewriteForBase(html, base, canonicalRoot, page, { noindex = false, translated = false } = {}) {
  if (!/^\/(?:[\w.-]+\/)*$/.test(base)) throw new Error('VITE_BASE_PATH 格式無效');
  const linked = html.replace(/\b(href|src)=(["'])\/(?!\/)/g, `$1=$2${base}`);
  const meta = `${noindex ? '<meta name="robots" content="noindex,follow">' : ''}${canonicalRoot
    ? `<link rel="canonical" href="${new URL(page, canonicalRoot)}">${translated ? alternateLinks(page, canonicalRoot) : ''}` : ''}`;
  return linked.replace(/<\/head>/i, `${meta}</head>`);
}

export function sitemapXml(pages, root) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((page) => `<url><loc>${new URL(page, root)}</loc></url>`).join('\n')}\n</urlset>\n`;
}

export function snapshotIsUsable(value) {
  return Boolean(value && typeof value === 'object' && !Number.isNaN(Date.parse(value.generatedAt))
    && Array.isArray(value.museums?.items) && value.museums.items.length
    && Array.isArray(value.exhibitions) && value.exhibitions.length
    && Array.isArray(value.performances?.items));
}
