import { describe, expect, it } from 'vitest';
import { UNLOCKS, isUnlocked } from '../src/game/career/career';
import { NEON_INKS, PRINT_IDS, printKey } from '../src/game/darts/print';
import { PART_KINDS, partKey } from '../src/game/rpg/parts';
import { gearFor, withGear } from '../src/game/rpg/gear';
import { canUndo, rollDart, undoRoll, wearRoll } from '../src/game/rpg/roll';
import { rpgOf } from '../src/game/rpg/player';
import { createRng } from '../src/game/rules/rng';
import { defaultSave, parseSave } from '../src/game/save/schema';

const rolls = (save = defaultSave(), n = 400) => {
  const rng = createRng(7);
    const random = (): number => rng.next();
  return Array.from({ length: n }, () => rollDart(save, random));
};

describe('Zufallspfeil', () => {
  it('nimmt nur, was einem gehört', () => {
    const save = defaultSave();
    const free = PRINT_IDS.slice(0, 4);
    for (const { set, parts, print } of rolls(save)) {
      expect(isUnlocked(save.wallet, `set:${set}`)).toBe(true);
      for (const kind of PART_KINDS) expect(parts[kind] === null || isUnlocked(save.wallet, partKey(parts[kind]))).toBe(true);
      if (!print) continue;
      expect(free.includes(print.motif) || isUnlocked(save.wallet, printKey(print.motif))).toBe(true);
      expect(NEON_INKS).not.toContain(print.ground);
      expect(NEON_INKS).not.toContain(print.main);
      expect(print.main).not.toBe(print.ground);
    }
  });

  it('kommt mit vollem Koffer überall einmal vorbei', () => {
    const save = defaultSave();
    save.wallet.unlocked = UNLOCKS.map(({ id }) => id);
    const all = rolls(save, 1500);
    for (const kind of PART_KINDS) expect(new Set(all.map(({ parts }) => parts[kind])).size).toBe(6);
    expect(new Set(all.map(({ print }) => print?.motif ?? null)).size).toBe(PRINT_IDS.length + 1);
    expect(new Set(all.map(({ set }) => set)).size).toBeGreaterThan(20);
  });

  it('bringt nicht zweimal hintereinander dasselbe Barrel', () => {
    const save = defaultSave();
    save.wallet.unlocked = UNLOCKS.map(({ id }) => id);
    const rng = createRng(3);
    const random = (): number => rng.next();
    for (let i = 0, last: string | null = null; i < 200; i += 1) {
      const { set } = rollDart(save, random, last);
      expect(set).not.toBe(last);
      last = set;
    }
  });

  it('holt den alten Pfeil zurück, aber nur, solange niemand geschraubt hat', () => {
    const save = defaultSave();
    const worn = save.owner.dart.barrelId;
    save.rpg = withGear(save, worn, { parts: { tip: 'nadelspitze', shaft: null, flight: null } });
    const old = JSON.stringify([save.owner.dart.barrelId, rpgOf(save).sets]);
    const before = wearRoll(save, { set: worn, parts: { tip: null, shaft: null, flight: null }, print: { motif: 'karo', ground: 'schwarz', main: 'gelb', text: '' } });
    expect(gearFor(save, worn).print?.motif).toBe('karo');
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.owner.dart.barrelId).toBe(worn);
    expect(canUndo(save, before)).toBe(true);
    undoRoll(save, before);
    expect(JSON.stringify([save.owner.dart.barrelId, rpgOf(save).sets])).toBe(old);
    const again = wearRoll(save, { set: worn, parts: { tip: null, shaft: null, flight: null }, print: null });
    save.rpg = withGear(save, worn, { parts: { tip: null, shaft: 'langschaft', flight: null } });
    expect(canUndo(save, again)).toBe(false);
  });
});
