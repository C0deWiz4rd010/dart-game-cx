import { describe, expect, it } from 'vitest';
import { finishSpots, partsOf } from '../src/game/three/FieldLight';

describe('Licht auf der Scheibe', () => {
  it('gibt jedem Feld genau eine Bedeutung, die Wette geht vor', () => {
    const marks = { now: 'T20', later: ['S25', 'D18'], also: ['T18'] };
    expect(finishSpots(marks, null).map(({ shine }) => shine)).toEqual(['now', 'later', 'later', 'also']);
    const withBet = finishSpots(marks, 'D18');
    expect(withBet.filter(({ id }) => id === 'D18')).toEqual([{ id: 'D18', shine: 'bet' }]);
    expect(withBet).toHaveLength(4);
    expect(finishSpots(null, 'D8')).toEqual([{ id: 'D8', shine: 'bet' }]);
    expect(finishSpots(null, null)).toEqual([]);
  });

  it('kennt die Umrisse: Einfachfelder haben zwei Teile, das Bull keine Seiten', () => {
    expect(partsOf({ id: 'S20' })).toHaveLength(2);
    expect(partsOf({ id: 'S20', whole: true })).toHaveLength(1);
    const [triple] = partsOf({ id: 'T20' });
    expect(triple.outer - triple.inner).toBeGreaterThanOrEqual(8);
    expect(partsOf({ id: 'D25' })[0].half).toBeGreaterThan(Math.PI);
    expect(partsOf({ id: 'MISS' })).toEqual([]);
  });
});
