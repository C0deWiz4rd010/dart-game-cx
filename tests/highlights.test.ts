import { describe, expect, it } from 'vitest';
import { highlightsOf } from '../src/game/extras/highlights';
import { boardOf } from '../src/game/rules/board';

const at = (field: string, offMm = 9) => ({ ...boardOf({}).aimPoint(field), offMm });

describe('Glanzlichter auf der Ergebniskarte', () => {
  const hits = [at('T20', 4.4), at('T19'), at('D16'), at('S5'), at('D25', 12)];

  it('nennt beste Aufnahme, Triples und engsten Treffer', () =>
    expect(highlightsOf(hits, [45, 140, 26], undefined, 3)).toEqual([{ id: 'visit', value: 140 }, { id: 'triples', value: 2 }, { id: 'closest', value: 4 }]));

  it('füllt nur den Platz, der frei ist', () => {
    expect(highlightsOf(hits, [140], undefined, 1)).toEqual([{ id: 'visit', value: 140 }]);
    expect(highlightsOf(hits, [140], undefined, 0)).toEqual([]);
  });

  it('zeigt keine Null und stellt eine schwache Aufnahme hinten an', () => {
    expect(highlightsOf([at('S1', 30)], [], undefined, 3)).toEqual([{ id: 'closest', value: 30 }]);
    expect(highlightsOf([at('T20')], [22], undefined, 2)).toEqual([{ id: 'triples', value: 1 }, { id: 'closest', value: 9 }]);
    expect(highlightsOf([], [], undefined, 3)).toEqual([]);
  });
});
