import { describe, expect, it } from 'vitest';
import { DECOR, decorKey, ownedDecor, withDecor } from '../src/game/bar/decor';
import { PUB, clearance, findPath, pushOut } from '../src/game/bar/floor';
import { PLACES, footprint } from '../src/game/bar/guests';
import { DUEL, GAME } from '../src/game/bar/oche';
import { BAR_PLACES } from '../src/game/bar/places';
import { UNLOCKS, buy } from '../src/game/career/career';
import { defaultSave } from '../src/game/save/schema';
import { careerDe } from '../src/ui/texts/career.de';

const full = withDecor(PUB, DECOR);
const crowded = { ...full, pillars: [...full.pillars, ...PLACES.map(footprint)] };

describe('Einrichtung', () => {
  it('steht mit Preis und Namen im Laden', () => {
    expect(UNLOCKS.filter(({ id }) => id.startsWith('deko:')).map(({ id }) => id).sort()).toEqual(DECOR.map(({ id }) => decorKey(id)).sort());
    for (const { id } of DECOR) {
      expect(UNLOCKS.find((unlock) => unlock.id === decorKey(id))?.price).toBeGreaterThan(0);
      expect(careerDe.unlockName(decorKey(id))).toBeTruthy();
    }
  });

  it('gehört einem nach dem Kauf und nur dann', () => {
    const save = defaultSave();
    expect(ownedDecor(save.wallet.unlocked)).toEqual([]);
    expect(buy(save, decorKey('teppich'))).toBeNull();
    save.wallet.coins = 100;
    const wallet = buy(save, decorKey('teppich'));
    expect(wallet?.coins).toBe(20);
    expect(ownedDecor(wallet?.unlocked ?? []).map(({ id }) => id)).toEqual(['teppich']);
  });

  it('verstellt weder Orte noch Gäste, auch wenn alles gekauft ist', () => {
    const goals = [...BAR_PLACES.map(({ stand }) => stand), ...PLACES.map(({ meet }) => meet), ...DECOR.map(({ stand }) => stand), DUEL.self, DUEL.rival, GAME.oche, GAME.fetch, ...GAME.wait];
    for (const goal of goals) {
      expect(clearance(crowded, goal), `${goal.x} ${goal.z}`).toBeGreaterThanOrEqual(-1e-6);
      const way = findPath(crowded, { x: 0.55, z: 2.45 }, goal);
      expect(way[way.length - 1], `${goal.x} ${goal.z}`).toEqual(goal);
    }
    for (const { x, z } of PLACES) {
      const taken = DECOR.filter(({ block: b }) => b && x > b.minX - 0.2 && x < b.maxX + 0.2 && z > b.minZ - 0.2 && z < b.maxZ + 0.2);
      expect(taken.map(({ id }) => id), `${x} ${z}`).toEqual([]);
    }
  });

  it('schiebt einen heraus, wenn etwas dort landet, wo man steht', () => {
    for (const { at, block } of DECOR) if (block) expect(clearance(full, pushOut(full, at))).toBeGreaterThanOrEqual(-1e-6);
  });
});
