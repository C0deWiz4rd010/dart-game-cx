import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { UNLOCKS, isUnlocked } from '../src/game/career/career';
import { DART_SETS } from '../src/game/darts/catalogue';
import { defaultSave } from '../src/game/save/schema';
import { localDay } from '../src/game/systems/day';
import { formatName } from '../src/ui/hud/matchView';
import { careerDe } from '../src/ui/texts/career.de';

describe('Werkstatt', () => {
  it('nennt Formate in Worten', () => {
    expect(formatName('x01:501:double')).toBe('501 Doppel-Out');
    expect(formatName('x01:170:single')).toBe('170 Einfach-Out');
    expect(formatName('clock')).toBe('Rund um die Uhr');
  });

  it('sechs Sets sind von Anfang an frei, für jedes andere gibt es einen Hinweis', () => {
    const { wallet } = defaultSave();
    const locked = DART_SETS.filter(({ id }) => !isUnlocked(wallet, `set:${id}`));
    expect(DART_SETS.length - locked.length).toBe(6);
    for (const { id } of locked) {
      const unlock = UNLOCKS.find((entry) => entry.id === `set:${id}`)!;
      expect(careerDe.shop.needs(unlock.needs), id).not.toMatch(/undefined/);
    }
  });

  it('alle gebackenen Bilder liegen bereit', () => {
    for (const { id } of DART_SETS) {
      for (const kind of ['farbe', 'relief', 'metall', 'flight', 'bild']) expect(readFileSync(`public/assets/dart/${id}-${kind}.webp`).length, `${id}-${kind}`).toBeGreaterThan(1000);
    }
  });

  it('der Kalendertag ist der des Geräts', () => {
    expect(localDay(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
    expect(localDay(new Date(2026, 11, 24, 23, 59))).toBe('2026-12-24');
  });
});
