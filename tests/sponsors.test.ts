import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SCENE_SITES } from '../src/game/bar/sites';
import { BRANDS, BRAND_IDS, SIGNS, hasRing, isSponsored, mainBrand, ringBrands, ringText, type RingSite } from '../src/game/bar/sponsors';
import { CUP_ROUNDS } from '../src/game/career/cup';
import { sponsorsDe } from '../src/ui/texts/sponsors.de';

it('jede Marke hat Bild, Namen und kurze Sprüche', () => {
  for (const id of BRAND_IDS) {
    expect(existsSync(`public/assets/ui/${BRANDS[id].picture}.webp`), id).toBe(true);
    const { name, slogan, small } = sponsorsDe.brands[id];
    expect(name.length).toBeLessThanOrEqual(16);
    for (const line of slogan) expect(line.length, line).toBeLessThanOrEqual(20);
    expect(small.length).toBeLessThanOrEqual(32);
  }
});

const RINGS = [...(Object.keys(SCENE_SITES) as (keyof typeof SCENE_SITES)[])].filter(hasRing);

it('Werbung rund um die Scheibe gibt es nur im Turnier und im Festzelt, sonst spricht das Haus', () => {
  expect(RINGS.filter((site) => isSponsored(site, true)).sort()).toEqual(['halle', 'palast', 'zelt']);
  expect(RINGS.filter((site) => isSponsored(site, false))).toEqual(['zelt']);
  const names = BRAND_IDS.map((id) => sponsorsDe.brands[id].name);
  for (let seed = 0; seed < 9; seed += 1) {
    const { top, below, left, right } = ringText('kneipe', { seed, round: 0, isCup: false, wide: false, left: false });
    for (const text of [top, below, left, right]) expect(names).not.toContain(text);
  }
});

it('der lange Satz steht nie unter der Leiste und nie hinter der Hand', () => {
  for (const site of RINGS as RingSite[]) {
    for (const isCup of [true, false]) {
      const at = (wide: boolean, left: boolean) => ringText(site, { seed: 4, round: 1, isCup, wide, left });
      const line = at(false, false).top;
      expect(at(false, true).top).toBe(line);
      expect(at(true, false).left).toBe(line);
      expect(at(true, true).right).toBe(line);
      for (const view of [at(false, false), at(true, false), at(true, true)]) expect(new Set(Object.values(view)).size).toBeGreaterThanOrEqual(3);
    }
  }
});

it('jede Turnierrunde hat ihren eigenen Satz auf dem Ring, und er passt auf den Bogen', () => {
  expect(sponsorsDe.ring.halle).toHaveLength(CUP_ROUNDS.stadt.length);
  expect(sponsorsDe.ring.palast).toHaveLength(CUP_ROUNDS.krone.length);
  for (const line of [...Object.values(sponsorsDe.ring).flat(), ...Object.values(sponsorsDe.house).flatMap(({ lines }) => lines)]) expect(line.length, line).toBeLessThanOrEqual(34);
});

it('der Hauptsponsor bleibt über das Turnier gleich, neben ihm stehen zwei andere', () => {
  for (const seed of [0, 1, 7, 123456, 4294967295, -3]) {
    const three = ringBrands(seed);
    expect(three[0]).toBe(mainBrand(seed));
    expect(new Set(three).size).toBe(3);
  }
});

it('die Schilder hängen nicht in der Scheibe, und je Ort sind alle gleich groß gezeichnet', () => {
  for (const signs of Object.values(SIGNS)) {
    expect(new Set(signs.map(({ kind }) => kind)).size).toBe(1);
    for (const { at, w } of signs) expect(Math.hypot(at.x, at.z)).toBeGreaterThan(1 + w / 2);
  }
});
