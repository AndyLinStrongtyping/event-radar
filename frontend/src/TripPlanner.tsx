import { useEffect, useRef } from 'react';
import travel from '../../data/travel.json';
import { mountTripPlanner } from '../../web/trip.js';
import '../../web/trip.css';
import { appUrl } from './runtime-url';

export function TripPlanner({ lang, venue }: { lang: 'en' | 'zh'; venue?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const planner = useRef<ReturnType<typeof mountTripPlanner> | null>(null);
  useEffect(() => {
    planner.current = mountTripPlanner(root.current!, { lang, travel, hostelsUrl: appUrl('hostels.json') });
    return () => planner.current?.destroy();
  }, [lang]);
  useEffect(() => { if (venue) planner.current?.choose(venue); }, [venue]);
  return <div ref={root}/>;
}
