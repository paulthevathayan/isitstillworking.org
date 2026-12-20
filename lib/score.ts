import type { ItemFact } from '@/lib/labels';

// Every thing you log earns a star and points. Extra points for what makes the data more useful.
export const POINTS = { log: 10, note: 5, old: 5 } as const;

export function pointsFor(i: Pick<ItemFact, 'notes' | 'age_years'>) {
  return POINTS.log + (i.notes?.trim() ? POINTS.note : 0) + (i.age_years >= 5 ? POINTS.old : 0);
}

export function score(items: Pick<ItemFact, 'notes' | 'age_years'>[]) {
  return items.reduce((n, i) => n + pointsFor(i), 0);
}
