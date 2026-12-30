import { describe, expect, it } from 'vitest';
import { gathered, newsOf, openLines } from '../src/ui/hud/resultCard';

describe('Neuigkeiten auf der Ergebniskarte', () => {
  it('fasst Gleiches zusammen und behält die Reihenfolge', () => {
    expect(gathered([...newsOf('orden', ['Erster Sieg']), ...newsOf('album', ['Neue Karte: Heinz']), ...newsOf('orden', ['Volltreffer'])])).toEqual([
      { art: 'orden', text: 'Erster Sieg · Volltreffer' },
      { art: 'album', text: 'Neue Karte: Heinz' }
    ]);
  });

  it('klappt nie eine einzelne Zeile weg', () => {
    for (const isSmall of [true, false]) for (let count = 1; count < 12; count += 1) expect(count - openLines(count, isSmall)).not.toBe(1);
    expect(openLines(9, true)).toBeLessThan(openLines(9, false));
  });
});
