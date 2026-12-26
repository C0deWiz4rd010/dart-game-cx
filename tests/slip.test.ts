import { describe, expect, it } from 'vitest';
import { freePolish } from '../src/game/rpg/gear';
import { defaultSave } from '../src/game/save/schema';
import { emptySetStats } from '../src/game/darts/setStats';
import { countAt } from '../src/ui/hud/slip';

describe('Kneipenzettel', () => {
  it('zählt hoch, nie zurück und endet genau', () => {
    const steps = Array.from({ length: 21 }, (_, i) => countAt(12, 59, i / 20));
    expect(steps[0]).toBe(12);
    expect(steps[20]).toBe(59);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect([countAt(0, 38, 7), countAt(0, 38, -1), countAt(5, 5, 0.3)]).toEqual([38, 0, 5]);
  });

  it('zählt Schliffpunkte, die noch zu vergeben sind', () => {
    const save = defaultSave();
    expect(freePolish(save, 'klassiker')).toBe(0);
    save.setStats = { klassiker: { ...emptySetStats(), darts: 60 } };
    expect(freePolish(save, 'klassiker')).toBe(1);
  });
});
