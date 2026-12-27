export function alternateLinks(page: string, root: string): string;
export function rewriteForBase(html: string, base: string, canonicalRoot: string | null, page: string,
  options?: { noindex?: boolean; translated?: boolean }): string;
export function sitemapXml(pages: readonly string[], root: string): string;
export function snapshotIsUsable(value: unknown): boolean;
