import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { missingToys, PRIZES, redeem, ROLL_TICKETS, ticketsOf } from '../src/game/arcade/prizes';
import { PLUSH, PLUSH_SHEET } from '../src/game/arcade/plush';
import { arcadeOf, parseArcade, ROLL } from '../src/game/arcade/purse';
import { CANS, drawCan, parseFridge, putCans, type Fridge } from '../src/game/arcade/vending';
import { UNLOCKS, isAvailable } from '../src/game/career/career';
import { createRng } from '../src/game/rules/rng';
import { defaultSave } from '../src/game/save/schema';
import { hallDe } from '../src/ui/texts/hall.de';

const DAY = '2026-12-28';
const rich = (tickets: number) => {
  const save = defaultSave();
  save.arcade = { ...arcadeOf(save, DAY), tickets };
  return save;
};

describe('Lottes Gewinntheke', () => {
  it('tauscht jeden Preis genau einmal und nur, wenn die Lose reichen', () => {
    for (const { id, tickets } of PRIZES) {
      const poor = rich(tickets - 1);
      expect(redeem(poor, { prize: id }, DAY), id).toBe(false);
      expect(poor.arcade?.tickets).toBe(tickets - 1);
      const save = rich(tickets * 2);
      expect(redeem(save, { prize: id }, DAY)).toBe(true);
      expect(save.wallet.unlocked).toContain(id);
      expect(redeem(save, { prize: id }, DAY), `${id} doppelt`).toBe(false);
      expect(save.arcade?.tickets).toBe(tickets);
    }
  });

  it('verschenkt nichts davon über Münzen oder von allein', () => {
    const mine = UNLOCKS.filter(({ needs }) => needs === 'lose');
    expect(mine.map(({ id }) => id).sort()).toEqual(PRIZES.map(({ id }) => id).sort());
    for (const unlock of mine) expect(isAvailable(rich(500).career, unlock)).toBe(false);
  });

  it('gibt das Wunschtier nur, solange es fehlt, und Marken immer wieder', () => {
    const save = rich(200);
    expect(missingToys(save.arcade?.plush)).toHaveLength(PLUSH.length);
    const toy = missingToys()[0];
    expect(redeem(save, { toy }, DAY)).toBe(true);
    expect(redeem(save, { toy }, DAY)).toBe(false);
    expect(save.arcade?.tickets).toBe(200 - ticketsOf({ toy }));
    const { tokens } = arcadeOf(save, DAY);
    for (let i = 1; i <= 2; i += 1) {
      expect(redeem(save, 'rolle', DAY)).toBe(true);
      expect(save.arcade?.tokens).toBe(tokens + i * ROLL.tokens);
    }
    expect(save.arcade?.tickets).toBe(200 - ticketsOf({ toy }) - 2 * ROLL_TICKETS);
  });

  it('kennt zu jedem Tier ein Feld im Bilderbogen', () => {
    expect([...PLUSH_SHEET].sort()).toEqual(PLUSH.map(({ id }) => id).sort());
  });
});

describe('Getränkeautomat', () => {
  it('klemmt manchmal, braucht höchstens drei Klapse und füllt die Sammlung', () => {
    const rng = createRng(7);
    let have: Fridge = {};
    let [stuck, twice, tries] = [0, 0, 0];
    while (CANS.some((id) => !have[id]) && tries < 2000) {
      const draw = drawCan(rng, have);
      expect(draw.slaps).toBeLessThanOrEqual(3);
      if (draw.extra) expect(draw.slaps).toBeGreaterThan(0);
      stuck += draw.slaps > 0 ? 1 : 0;
      twice += draw.extra ? 1 : 0;
      const before = Object.values(have).reduce((sum, n) => sum + n, 0);
      have = putCans(have, draw);
      expect(Object.values(have).reduce((sum, n) => sum + n, 0)).toBe(before + (draw.extra ? 2 : 1));
      tries += 1;
    }
    expect(CANS.every((id) => have[id])).toBe(true);
    for (let i = 0; i < 400; i += 1) {
      const draw = drawCan(rng, have);
      stuck += draw.slaps > 0 ? 1 : 0;
      twice += draw.extra ? 1 : 0;
      tries += 1;
    }
    expect(stuck / tries).toBeGreaterThan(0.25);
    expect(stuck / tries).toBeLessThan(0.45);
    expect(twice).toBeGreaterThan(0);
  });

  it('bleibt im Spielstand erhalten und lässt sich nicht verbiegen', () => {
    expect(parseFridge({ kola: 2, unsinn: 4, minze: -1, apfel: 'viel' })).toEqual({ kola: 2 });
    const state = { ...arcadeOf(defaultSave(), DAY), cans: { nachtflug: 1 } };
    expect(parseArcade(JSON.parse(JSON.stringify(state)))?.cans).toEqual({ nachtflug: 1 });
  });

  it('hat zu jeder Sorte Namen und Bild', () => {
    for (const id of CANS) expect(hallDe.cans[id].every((line) => line.length > 0 && line.length <= 60), id).toBe(true);
    expect(existsSync('public/assets/arcade/dosen.webp')).toBe(true);
    expect(readFileSync('public/assets/arcade/dosen.webp').length).toBeLessThan(80_000);
  });
});
