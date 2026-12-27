import names from '../../../data/exhibition-names-en.json';
import { searchSnapshot, type SnapshotExhibition } from '../snapshot';
import { cityFromZh, venueById, venues, type Venue } from './venues';

export type EnglishExhibition = SnapshotExhibition & { sourceUrl: string; venue: string | null; lastSeenAt: string | null;
  english: { name: string | null; official: boolean; where: string | null }; museumEnglish: string; cityEnglish: string };
type Name = { en: string; official: boolean; where: string };
const items = names.items as Record<string, Name>;

export function toEnglish(row: SnapshotExhibition & { sourceUrl: string; venue: string | null; lastSeenAt: string | null }): EnglishExhibition {
  const name = Object.hasOwn(items, row.title) ? items[row.title]! : null;
  return { ...row, english: { name: name?.en ?? null, official: name?.official ?? false, where: name?.where ?? null },
    museumEnglish: venueById.get(row.museumId)?.name ?? row.museumName, cityEnglish: cityFromZh[row.city] ?? row.city };
}

/** Same rules as the Chinese search, plus English names. Visitors on a short trip see what closes first. */
export function searchEnglish(rows: readonly EnglishExhibition[], filters: { q: string; city: string; museum: string; status: string; free: boolean; date: string }, today: string) {
  const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
  const text = new Map(rows.map((row) => [row.id, `${row.english.name ?? ''} ${row.title} ${row.museumEnglish} ${row.museumName} ${row.cityEnglish} ${row.city}`.toLowerCase().replaceAll('台', '臺')]));
  const params = new URLSearchParams({ status: filters.status, limit: '500', ...(filters.museum ? { museum: filters.museum } : {}),
    ...(filters.date ? { asOf: filters.date } : {}), ...(filters.free ? { admission: 'free' } : {}) });
  const rank = (row: EnglishExhibition) => (row.exhibitionStatus === 'ongoing' ? `0${row.endDate}` : `1${row.startDate}`);
  const found = searchSnapshot(rows, params, today).items as EnglishExhibition[];
  return (filters.status === 'active' ? found.sort((a, b) => (rank(a) < rank(b) ? -1 : 1)) : found)
    .filter((row) => (!filters.city || row.cityEnglish === filters.city)
      && words.every((word) => text.get(row.id)!.includes(word.replaceAll('台', '臺'))));
}

/** Permanent galleries are not dated exhibitions, so "dinosaur" must still lead somewhere useful. */
export function matchingVenues(q: string): Venue[] {
  const words = q.toLowerCase().split(/\s+/).filter((word) => word.length > 2).map((word) => word.replace(/s$/, ''));
  return words.length ? venues.filter((venue) => words.every((word) => `${venue.name} ${venue.zh} ${venue.city} ${venue.line} ${venue.tag}`.toLowerCase().includes(word))) : [];
}
