import type { Category } from '../api/types';

// Photography from Unsplash (https://unsplash.com/license), loaded from their image CDN.
// Events carry no image of their own, so each gets a steady pick from its category.
const BY_CATEGORY: Record<Category, string[]> = {
  CONCERT: [
    'photo-1501386761578-eac5c94b800a',
    'photo-1470229722913-7c0e2dbbafd3',
    'photo-1511671782779-c97d3d27a1d4',
    'photo-1459749411175-04bf5292ceea',
  ],
  CONFERENCE: [
    'photo-1540575467063-178a50c2df87',
    'photo-1505373877841-8d25f7d46678',
    'photo-1475721027785-f74eccf877e2',
  ],
  SPORTS: [
    'photo-1461896836934-ffe607ba8211',
    'photo-1546519638-68e109498ffc',
    'photo-1531415074968-036ba1b575da',
  ],
  THEATRE: [
    'photo-1507676184212-d03ab07a01bf',
    'photo-1503095396549-807759245b35',
    'photo-1514306191717-452ec28c7814',
  ],
};

/** Hand-picked for the seeded demo events, so each one shows what it is. */
const BY_CODE: Record<string, string> = {
  'DEMO-MONSOON': 'photo-1501386761578-eac5c94b800a',
  'DEMO-JAZZ': 'photo-1511671782779-c97d3d27a1d4',
  'DEMO-DEVSUMMIT': 'photo-1540575467063-178a50c2df87',
  'DEMO-DESIGN': 'photo-1505373877841-8d25f7d46678',
  'DEMO-MARATHON': 'photo-1461896836934-ffe607ba8211',
  'DEMO-HOOPS': 'photo-1546519638-68e109498ffc',
  'DEMO-TEMPEST': 'photo-1503095396549-807759245b35',
  'DEMO-KATHAK': 'photo-1514306191717-452ec28c7814',
};

export const HERO_PHOTO = 'photo-1492684223066-81342ee5ff30';
export const AUTH_PHOTO = 'photo-1429962714451-bb934ecdc4ec';

export const photoUrl = (id: string, width: number): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=70`;

export function eventPhoto(event: { category: Category; code: string }, width = 800): string {
  const choices = BY_CATEGORY[event.category];
  const hash = [...event.code].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) >>> 0;
  return photoUrl(BY_CODE[event.code] ?? choices[hash % choices.length]!, width);
}
