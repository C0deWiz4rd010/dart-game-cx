import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { UNLOCKS, isUnlocked } from '../src/game/career/career';
import { shelf } from '../src/game/career/shop';
import { FREE_PRINTS, INK_IDS, PRINT_IDS, lettersOf, parsePrint, printColours, printKey, printOf } from '../src/game/darts/print';
import { dressedSet, isStock, lookKey, ownGear, withGear } from '../src/game/rpg/gear';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { buildDartGeometry } from '../src/game/three/dartFactory';
import { careerDe } from '../src/ui/texts/career.de';

describe('Eigener Druck auf dem Flight', () => {
  it('jedes Muster hat Bilder und einen Namen, vier sind frei, die übrigen liegen im Laden', () => {
    const { wallet } = defaultSave();
    for (const id of PRINT_IDS) {
      expect(readFileSync(`public/assets/dart/druck/${id}.webp`).length, id).toBeLessThan(30_000);
      expect(existsSync(`public/assets/dart/teile/druck-${id}.webp`), id).toBe(true);
      expect(careerDe.unlockName(printKey(id)), id).toBeTruthy();
    }
    expect(PRINT_IDS.filter((id) => isUnlocked(wallet, printKey(id)))).toEqual(PRINT_IDS.slice(0, FREE_PRINTS));
    expect(shelf(defaultSave(), 'flight').filter(({ id }) => id.startsWith('druck:'))).toHaveLength(PRINT_IDS.length - FREE_PRINTS);
    expect(UNLOCKS.filter(({ id }) => id.startsWith('druck:')).every(({ price, needs }) => price > 0 || needs === 'lose')).toBe(true);
  });

  it('nimmt höchstens drei Zeichen und verwirft, was nicht passt', () => {
    expect(lettersOf('mjb')).toBe('MJB');
    expect(lettersOf('ä<b>&12')).toBe('ÄB&');
    expect(lettersOf('  ')).toBe('');
    expect(parsePrint({ motif: 'gibt es nicht' })).toBeNull();
    expect(parsePrint(null)).toBeNull();
    expect(parsePrint({ motif: 'karo', ground: 'rot', main: 'rot', text: 7 })).toEqual(printOf('karo'));
  });

  it('Grund, Muster und dritte Farbe sind immer verschieden', () => {
    for (const ground of INK_IDS) for (const main of INK_IDS) {
      if (ground === main) continue;
      const colours = Object.values(printColours({ ground, main })).map(String);
      expect(new Set(colours).size, `${ground} ${main}`).toBe(3);
      for (const value of Object.values(printColours({ ground, main })).flat()) expect(value >= 0 && value <= 255).toBe(true);
    }
  });

  it('übersteht das Speichern, ändert das Aussehen und nie die Werte', () => {
    const save = defaultSave();
    const plain = ownGear(save);
    const set = dressedSet(save, 'stammgast');
    expect(isStock(set)).toBe(true);
    save.rpg = withGear(save, 'stammgast', { print: { motif: 'anker', ground: 'weiss', main: 'rot', text: 'MJB' } });
    const back = parseSave(JSON.parse(JSON.stringify(save)));
    expect(back?.rpg?.sets.stammgast.print).toEqual({ motif: 'anker', ground: 'weiss', main: 'rot', text: 'MJB' });
    const printed = dressedSet(save, 'stammgast');
    expect(isStock(printed)).toBe(false);
    expect(lookKey(printed)).not.toBe(lookKey(set));
    expect(ownGear(save)).toEqual(plain);
  });

  it('jede Seite des Flügels zeigt ihre eigene Hälfte des Bilds', () => {
    const save = defaultSave();
    save.rpg = withGear(save, 'stammgast', { print: printOf('karo') });
    const [plain, printed] = [dressedSet(defaultSave(), 'stammgast'), dressedSet(save, 'stammgast')].map((set) => buildDartGeometry(set).flight);
    expect(printed.getAttribute('position').count).toBe(2 * plain.getAttribute('position').count);
    const v = Array.from({ length: printed.getAttribute('uv').count }, (_, i) => printed.getAttribute('uv').getY(i));
    expect([Math.min(...v), Math.max(...v)].map((n) => Math.round(n * 10) / 10)).toEqual([0, 1]);
  });
});
