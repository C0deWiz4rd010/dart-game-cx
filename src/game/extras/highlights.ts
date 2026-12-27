import { boardOf, type BoardId, type PointMm } from '../rules/board';

/** Was an einem Match schön war, als Zahl mit ihrer Bedeutung. */
export type HighlightId = 'visit' | 'triples' | 'doubles' | 'bulls' | 'closest';
export interface Highlight {
  id: HighlightId;
  value: number;
}

/** Ab dieser Aufnahme lohnt es sich, sie vorn zu nennen. */
const FINE_VISIT = 60;

/** Die schönsten Zahlen aus den eigenen Würfen, die beste zuerst. Was nicht vorkam, fehlt, statt mit null dazustehen. */
export const highlightsOf = (hits: readonly (PointMm & { offMm?: number })[], visits: readonly number[], board: BoardId | undefined, limit: number): Highlight[] => {
  const { fieldAt } = boardOf({ board });
  const rings = hits.map((hit) => fieldAt(hit).ring);
  const count = (...wanted: string[]): number => rings.filter((ring) => wanted.includes(ring)).length;
  const best = Math.max(0, ...visits);
  const offs = hits.flatMap(({ offMm }) => (offMm === undefined ? [] : [offMm]));
  const all: Highlight[] = [
    { id: 'visit', value: best },
    { id: 'triples', value: count('triple') },
    { id: 'bulls', value: count('bull', 'outerBull') },
    { id: 'doubles', value: count('double') }
  ];
  const shown = all.filter(({ value }) => value > 0);
  // Eine schwache Aufnahme ist kein Glanzlicht, solange es etwas Besseres gibt.
  if (best < FINE_VISIT) shown.sort((a, b) => Number(a.id === 'visit') - Number(b.id === 'visit'));
  // Der engste Treffer geht immer, auch wenn sonst nichts gelang.
  const closest: Highlight[] = offs.length > 0 ? [{ id: 'closest', value: Math.round(Math.min(...offs)) }] : [];
  return [...shown.slice(0, Math.max(limit - closest.length, limit > 1 ? 0 : 1)), ...closest].slice(0, limit);
};
