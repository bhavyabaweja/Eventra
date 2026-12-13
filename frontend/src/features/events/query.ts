import { rupeesToPaise } from '../../lib/format';

export const FILTER_NAMES = ['name', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'];

/** Turns what the person typed (local days, rupees) into what the API expects. */
export function eventsPath(filters: URLSearchParams): string {
  if (filters.size === 0) return '/events';

  const query = new URLSearchParams(filters);
  const from = filters.get('from');
  const to = filters.get('to');
  // Without a zone suffix these are read as local time, so the days are the viewer's own
  if (from) query.set('from', new Date(`${from}T00:00:00.000`).toISOString());
  if (to) query.set('to', new Date(`${to}T23:59:59.999`).toISOString());
  for (const name of ['minPrice', 'maxPrice']) {
    const rupees = filters.get(name);
    if (rupees) query.set(name, String(rupeesToPaise(rupees)));
  }
  return `/events/search?${query.toString()}`;
}
