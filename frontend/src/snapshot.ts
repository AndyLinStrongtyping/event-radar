export type SnapshotExhibition = {
  title: string; museumId: string; museumName: string; city: string;
  startDate: string; endDate: string; isSample: boolean; admissionStatus: string;
  exhibitionStatus: string; id: string;
};
export type Snapshot = {
  generatedAt: string;
  museums: { items: unknown[] };
  exhibitions: SnapshotExhibition[];
  performances: { items: unknown[]; total: number };
};

const plain = (value: string) => value.replaceAll('台', '臺').toLowerCase();

/** Same filters and order as GET /exhibitions, so the offline copy never shows different rules. */
export function searchSnapshot(rows: readonly SnapshotExhibition[], params: URLSearchParams, today: string) {
  const asOf = params.get('asOf') || today;
  const status = params.get('status') ?? 'active';
  const keyword = plain(params.get('q')?.trim() ?? '');
  const limit = Number(params.get('limit') ?? 20);
  const offset = Number(params.get('offset') ?? 0);
  const matched = rows.map((row) => ({ ...row,
    exhibitionStatus: row.endDate < asOf ? 'ended' : row.startDate > asOf ? 'upcoming' : 'ongoing',
  })).filter((row) => !row.isSample
    && (!params.get('city') || row.city === params.get('city'))
    && (!params.get('museum') || row.museumId === params.get('museum'))
    && (!keyword || plain(`${row.title} ${row.museumName} ${row.city}`).includes(keyword))
    && (params.get('admission') !== 'free' || row.admissionStatus === 'free')
    && (status === 'all' || (status === 'active' ? row.exhibitionStatus !== 'ended' : row.exhibitionStatus === status)));
  const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  matched.sort((a, b) => (status === 'ended' ? compare(b.endDate, a.endDate)
    : status === 'ongoing' ? compare(a.endDate, b.endDate)
      : status === 'all' ? compare(b.startDate, a.startDate) : compare(a.startDate, b.startDate)) || compare(a.id, b.id));
  return { items: matched.slice(offset, offset + limit), total: matched.length };
}

/** Days left including today; null when the exhibition is not running on that date. */
export function daysLeft(startDate: string, endDate: string, asOf: string): number | null {
  if (startDate > asOf || endDate < asOf) return null;
  return Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${asOf}T00:00:00Z`)) / 86_400_000) + 1;
}
