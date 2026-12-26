import { MISS_FIELD, aimPoint, fieldById } from '../src/game/rules/board';
import type { SettledThrow } from '../src/game/throw/settleLanding';

/** Ein Wurf, der genau in der Mitte dieses Felds steckt. */
export const thrown = (id = 'MISS'): SettledThrow => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  const point = id === 'MISS' ? { x: 0, y: 300 } : aimPoint(id);
  return { aim: point, settled: { kind: 'stuck', point, field, score: field.score }, flightMs: 200, breakdown: null };
};
