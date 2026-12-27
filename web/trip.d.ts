export type Fare = [number, number];
export type TripStep = { text?: { en: string; zh: string }; hsr?: [string, string]; minutes: { en: string; zh: string } | null; fare: Fare | null };
export function planRoute(travel: unknown, venueId: string, originId: string):
  { island?: { en: string; zh: string }; steps: TripStep[]; low: number; high: number; partial: boolean } | null;
export function mountTripPlanner(root: HTMLElement, options: { lang: 'en' | 'zh'; travel: unknown; hostelsUrl: string; venue?: string | null }):
  { destroy: () => void; choose: (venue: string) => void };
export function describeRoute(travel: unknown, venueId: string, originId: string, lang: 'en' | 'zh'):
  { island?: string; label?: string; total?: string; more?: string; steps?: Array<{ text: string; detail: string }> } | null;
