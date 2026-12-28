import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { settle, withCoaster } from '../src/game/album/award';
import { COASTER_ROWS, COASTERS, coastersOf, hiddenAt } from '../src/game/album/coasters';
import { MEDAL_GROUPS, MEDALS, METALS, hasMedal, honourOf, newMedals, withPin } from '../src/game/album/medals';
import { UNLOCKS } from '../src/game/career/career';
import { emptySetStats } from '../src/game/darts/setStats';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { coasterDe } from '../src/ui/texts/coasters.de';
import { medalDe } from '../src/ui/texts/medals.de';

const DAY = '2026-12-26';
const veteran = (): SaveV2 => {
  const save = defaultSave();
  Object.assign(save.stats, { darts: 6000, legsWon: 60, highestVisit: 180, count180: 12, highestCheckout: 160, checkouts: 60, bounces: 60, busts: 80 });
  save.setStats = { [save.owner.dart.barrelId]: { ...emptySetStats(), darts: 6000, bull: 120, doublesHit: 70, bounces: 60 } };
  return save;
};

describe('Orden', () => {
  it('sind rund dreißig in vier Metallen, fünf davon geheim, jeder mit Text und Titel', () => {
    expect(MEDALS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(MEDALS.map(({ id }) => id)).size).toBe(MEDALS.length);
    expect(new Set(MEDALS.map(({ motif }) => motif)).size).toBe(MEDALS.length);
    for (const group of MEDAL_GROUPS) expect(MEDALS.some((medal) => medal.group === group), group).toBe(true);
    for (const metal of METALS) expect(MEDALS.some((medal) => medal.metal === metal), metal).toBe(true);
    const secret = MEDALS.filter(({ group }) => group === 'geheim').map(({ id }) => id);
    expect(secret).toHaveLength(5);
    expect(Object.keys(medalDe.hints).sort()).toEqual([...secret].sort());
    expect(Object.keys(medalDe.list).sort()).toEqual(MEDALS.map(({ id }) => id).sort());
    expect(new Set(MEDALS.map(({ id }) => medalDe.titleOf(id))).size).toBe(MEDALS.length);
  });

  it('gehen einem neuen Spieler nicht zu und haben ein erreichbares Ziel', () => {
    const save = defaultSave();
    expect(settle(save, DAY)).toBeNull();
    for (const { id, progress } of MEDALS) {
      const [have, goal] = progress(save);
      expect(Number.isFinite(have) && have >= 0 && goal > 0 && have < goal, id).toBe(true);
    }
  });

  it('werden für alte Leistungen nachgereicht, aber nur einmal, und behalten ihr Datum', () => {
    const save = veteran();
    save.achievements = { erste180: '2025-01-02' };
    const award = settle(save, DAY);
    expect(award?.medals).toEqual(expect.arrayContaining(['zehn180', 'meisterfinish', 'bullenauge', 'pechvogel', 'treu']));
    expect(award?.save.achievements).toMatchObject({ erste180: '2025-01-02', zehn180: DAY });
    expect(settle(award!.save, '2027-01-01')).toBeNull();
  });

  it('lassen sich zu dritt anstecken, der vierte verdrängt den ältesten', () => {
    const save = { ...defaultSave(), achievements: Object.fromEntries(['a', 'hunderter', 'erste180', 'revanche', 'treu'].map((id) => [id, DAY])) };
    let honour = honourOf(save);
    for (const id of ['hunderter', 'erste180', 'revanche', 'treu']) honour = withPin(honour, id);
    expect(honour.pins).toEqual(['erste180', 'revanche', 'treu']);
    expect(withPin(honour, 'revanche').pins).toEqual(['erste180', 'treu']);
    // Was man nicht hat, trägt man nicht.
    expect(honourOf({ ...save, honour: { pins: ['alleGold', 'treu'], title: 'alleGold' } })).toEqual({ pins: ['treu'], title: null });
  });

  it('übersteht kaputte Angaben im Spielstand', () => {
    const raw = { ...JSON.parse(JSON.stringify(defaultSave())), honour: { pins: ['treu', 'quatsch', 7, 'treu'], title: 'quatsch' }, coasters: { found: { theke: DAY, quatsch: DAY, koffer: 3 }, paid: ['kneipe', 'x'] } };
    const save = parseSave(raw) as SaveV2;
    expect(save.honour).toEqual({ pins: ['treu'], title: null });
    expect(save.coasters).toEqual({ found: { theke: DAY }, paid: ['kneipe'] });
    expect(hasMedal(save, 'treu')).toBe(false);
  });
});

describe('Bierdeckel', () => {
  it('sind 56 in sieben Reihen, am Hafen zwei versteckte, sonst je Ort fünf, jeder mit Text', () => {
    expect(COASTERS).toHaveLength(56);
    expect(new Set(COASTERS.map(({ id }) => id)).size).toBe(56);
    for (const site of ['kneipe', 'halle', 'spielhalle'] as const) expect(hiddenAt(defaultSave(), site)).toHaveLength(5);
    expect(hiddenAt(defaultSave(), 'hafen')).toHaveLength(2);
    for (const { id } of COASTERS) {
      expect(coasterDe.nameOf(id), id).not.toBe(id);
      expect(coasterDe.textOf(id), id).toBeTruthy();
    }
    for (const { id, prize } of COASTER_ROWS) {
      expect(coasterDe.rows[id]).toBeTruthy();
      if (!prize.unlock) continue;
      expect(coasterDe.prizes[prize.unlock]).toBeTruthy();
      // Wer die Ware schon hat, bekommt Münzen, aber nie mehr als ihren Preis.
      expect(prize.coins).toBeGreaterThan(0);
      expect(UNLOCKS.find((entry) => entry.id === prize.unlock)?.price).toBeGreaterThanOrEqual(prize.coins);
    }
  });

  it('kommen nach dem ersten Sieg vom Gast und als Lohn', () => {
    const save = defaultSave();
    save.stats.highestVisit = 60;
    save.album = { rivals: { heinz: { met: 2, won: 1, lost: 1, high: 60, own: 45, stages: [1, 0, 0] } } };
    expect(settle(save, DAY)?.coasters).toEqual(['gast-heinz', 'sechzig']);
  });

  it('eine volle Reihe zahlt einmal: das Stück oder seinen Preis', () => {
    const [row] = COASTER_ROWS.filter(({ id }) => id === 'kneipe');
    const full = row.coasters.reduce((sum, { id }) => withCoaster(sum, id, DAY), defaultSave());
    const first = settle(full, DAY);
    expect(first?.rows).toEqual([{ id: 'kneipe', unlock: 'deko:aquarium', coins: 0 }]);
    expect(first?.save.wallet.unlocked).toContain('deko:aquarium');
    expect(first?.medals).toContain('deckelreihe');
    expect(coastersOf(first!.save).paid).toEqual(['kneipe']);
    expect(settle(first!.save, DAY)).toBeNull();
    const owner = { ...full, wallet: { coins: 10, unlocked: ['deko:aquarium'] } };
    expect(settle(owner, DAY)?.save.wallet).toEqual({ coins: 410, unlocked: ['deko:aquarium'] });
  });

  it('ändern keinen Wurf', () => {
    for (const { prize } of COASTER_ROWS) expect(prize.unlock === null || /^(set|deko):/.test(prize.unlock)).toBe(true);
    expect(newMedals(defaultSave())).toEqual([]);
  });
});

describe('Dateien der Orden', () => {
  it('haben für jeden Orden ein Relief und einen Platz im Sammelbild', () => {
    const glb = readFileSync('public/assets/orden/orden.glb');
    const names = (JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + new DataView(glb.buffer, glb.byteOffset).getUint32(12, true)))) as { nodes: { name: string }[] }).nodes.map(({ name }) => name);
    for (const { motif } of MEDALS) expect(names).toContain(`motiv-${motif}`);
    for (const rim of ['rund', 'schild', 'zahnrad', 'stern', 'blume', 'sechseck']) expect(names).toContain(`rand-${rim}`);
    expect(glb.length).toBeLessThan(1_300_000);
  });

  it('gibt es auch klein genug zum Anstecken an die Figur', () => {
    const glb = readFileSync('public/assets/orden/orden-klein.glb');
    const file = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + new DataView(glb.buffer, glb.byteOffset).getUint32(12, true)))) as { nodes: { name: string; mesh: number }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] };
    const size = new Map(file.nodes.map(({ name, mesh }) => [name, file.meshes[mesh].primitives.reduce((sum, { indices }) => sum + file.accessors[indices].count / 3, 0)]));
    for (const { motif } of MEDALS) expect(size.has(`motiv-${motif}`), motif).toBe(true);
    for (const [name, triangles] of size) expect(triangles, name).toBeLessThan(260);
    expect(glb.length).toBeLessThan(260_000);
  });
});
