import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { UNLOCKS, buy } from '../src/game/career/career';
import { SHELF_IDS, newGoods, seenShelf, shelf, shelfOf } from '../src/game/career/shop';
import { gearFor, ownGear, trialGear } from '../src/game/rpg/gear';
import { PARTS } from '../src/game/rpg/parts';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { careerDe } from '../src/ui/texts/career.de';
import { dartSetById } from '../src/game/darts/catalogue';

const rich = () => {
  const save = defaultSave();
  save.wallet.coins = 5000;
  return save;
};

describe('Laden', () => {
  it('führt jede Ware in genau einem Regal, mit Namen', () => {
    const goods = SHELF_IDS.flatMap((id) => shelf(defaultSave(), id));
    expect(goods.map(({ id }) => id).sort()).toEqual(UNLOCKS.map(({ id }) => id).sort());
    for (const { id, key, shelf: at } of goods) expect(at === 'set' ? dartSetById(key).id : careerDe.unlockName(id), id).toBeTruthy();
    expect(shelfOf('teil:breitfluegel')).toBe('flight');
    expect(shelfOf('teil:nadelspitze')).toBe('teil');
  });

  it('sagt zu jeder Ware, ob man sie kaufen kann, und der Kauf sieht es genauso', () => {
    for (const save of [defaultSave(), rich()]) {
      for (const id of SHELF_IDS) {
        for (const good of shelf(save, id)) {
          expect(buy(save, good.id) !== null, good.id).toBe(good.state === 'ready');
          if (good.state === 'short') expect(good.missing).toBeGreaterThan(0);
        }
      }
    }
  });

  it('stellt nach vorn, was man gleich mitnehmen kann, und Gekauftes nach hinten', () => {
    const save = rich();
    const [first] = shelf(save, 'teil');
    save.wallet = buy(save, first.id) ?? save.wallet;
    const states = shelf(save, 'teil').map(({ state }) => state);
    expect(states[0]).toBe('ready');
    expect(states[states.length - 1]).toBe('owned');
  });

  it('nennt nur neu, was seit dem letzten Besuch dazukam', () => {
    const save = rich();
    expect(newGoods(save)).toEqual([]);
    save.shopSeen = seenShelf(save, 'set');
    expect(newGoods(save)).toEqual([]);
    save.career.tier = 'verein';
    save.career.beaten = { heinz: 1, mia: 1, kalle: 1 };
    const fresh = newGoods(save).map(({ id }) => id);
    expect(fresh).toContain('geste:heinz');
    save.shopSeen = seenShelf(save, 'geste');
    expect(newGoods(save).map(({ id }) => id)).not.toContain('geste:heinz');
    expect(parseSave(JSON.parse(JSON.stringify(save)))?.shopSeen).toEqual(save.shopSeen);
  });

  it('lässt Fremdes probieren, ohne etwas am Spielstand zu ändern', () => {
    const save = rich();
    const before = JSON.stringify(save);
    const parts = { ...gearFor(save, 'haifischbecken').parts, tip: 'nadelspitze' };
    const gear = trialGear(save, 'haifischbecken', parts);
    expect(gear.set).toBe('haifischbecken');
    expect(gear.stats.precision).toBe(Math.min(90, dartSetById('haifischbecken').stats.precision + 3));
    expect(ownGear(save).set).not.toBe('haifischbecken');
    expect(JSON.stringify(save)).toBe(before);
  });

  it('hat ein Bild für jedes Teil', () => {
    for (const { id } of PARTS) expect(existsSync(`public/assets/dart/teile/${id}.webp`), id).toBe(true);
  });

  it('merkt sich den Haken „Gleich anlegen“ und nimmt nichts anderes dafür', () => {
    expect(parseSave({ ...defaultSave(), wearBought: true })?.wearBought).toBe(true);
    expect(parseSave({ ...defaultSave(), wearBought: 'ja' })?.wearBought).toBeUndefined();
  });
});
