/** Root-absolute links work on the Node host; a project site lives under /event-radar/. */
export function rewriteForBase(html, base, canonicalRoot, page) {
  if (!/^\/(?:[\w.-]+\/)*$/.test(base)) throw new Error('VITE_BASE_PATH 格式無效');
  const linked = html.replace(/\b(href|src)=(["'])\/(?!\/)/g, `$1=$2${base}`);
  const meta = `<meta name="robots" content="noindex,follow">${canonicalRoot
    ? `<link rel="canonical" href="${new URL(page, canonicalRoot)}">` : ''}`;
  return linked.replace(/<\/head>/i, `${meta}</head>`);
}

export function snapshotIsUsable(value) {
  return Boolean(value && typeof value === 'object' && !Number.isNaN(Date.parse(value.generatedAt))
    && Array.isArray(value.museums?.items) && value.museums.items.length
    && Array.isArray(value.exhibitions) && value.exhibitions.length
    && Array.isArray(value.performances?.items));
}
