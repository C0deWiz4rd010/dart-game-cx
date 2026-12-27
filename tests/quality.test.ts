import { describe, expect, it } from 'vitest';
import { QualityGovernor, type Tier } from '../src/game/systems/QualityGovernor';
import { rememberTier, rememberedTier } from '../src/game/systems/deviceTier';
import { createRng } from '../src/game/rules/rng';

const turn = (governor: QualityGovernor, dt: () => number, visible = true): Tier | null => {
  for (let i = 0; i < 200; i += 1) governor.frame(dt(), visible);
  return governor.decide();
};

/** Ein Gerät, das je Stufe eine feste Bildzeit schafft. */
const play = (governor: QualityGovernor, ms: Record<Tier, number>, turns = 60) =>
  Array.from({ length: turns }, () => turn(governor, () => ms[governor.tier])).filter(Boolean);

describe('QualityGovernor', () => {
  it('senkt die Stufe erst beim Zugwechsel und hört unten auf', () => {
    const governor = new QualityGovernor('high');
    for (let i = 0; i < 500; i += 1) governor.frame(60, true);
    expect(governor.tier).toBe('high');
    expect(governor.decide()).toBe('medium');
    expect(play(governor, { high: 60, medium: 45, low: 30 })).toEqual(['low']);
  });

  it('übergeht Pausen, verdeckte Tabs, einzelne Ruckler und zu kurze Züge', () => {
    const governor = new QualityGovernor('high');
    expect(turn(governor, () => 900)).toBeNull();
    expect(turn(governor, () => 40, false)).toBeNull();
    let n = 0;
    expect(turn(governor, () => ((n += 1) % 10 === 0 ? 120 : 16.7))).toBeNull();
    for (let i = 0; i < 40; i += 1) governor.frame(40, true);
    expect(governor.decide()).toBeNull();
  });

  it('pendelt bei unruhiger Bildzeit nicht', () => {
    const governor = new QualityGovernor('medium');
    const rng = createRng(3);
    expect(Array.from({ length: 50 }, () => turn(governor, () => 16 + rng.next() * 4)).filter(Boolean)).toEqual([]);
  });

  it('versucht die höhere Stufe genau einmal wieder und steigt nie über den Anfang', () => {
    expect(play(new QualityGovernor('medium'), { high: 40, medium: 28, low: 16.7 })).toEqual(['low', 'medium', 'low']);
    expect(play(new QualityGovernor('medium'), { high: 16.7, medium: 16.7, low: 16.7 })).toEqual([]);
  });

  it('nimmt ständige Ruckler ernst, auch wenn die meisten Bilder pünktlich kommen', () => {
    const governor = new QualityGovernor('medium');
    let n = 0;
    expect(turn(governor, () => ((n += 1) % 5 === 0 ? 34 : 16.7))).toBe('low');
  });

  it('meldet, wenn auch die niedrigste Stufe nicht reicht', () => {
    const governor = new QualityGovernor('low', 'medium');
    expect(turn(governor, () => 16.7)).toBeNull();
    expect(governor.tight).toBe(false);
    turn(governor, () => 40);
    expect([governor.tier, governor.tight]).toEqual(['low', true]);
  });

  it('merkt sich die Stufe dieses Geräts für zwei Wochen, aber nie eine bessere als den Anfang', () => {
    const day = 86_400_000;
    const items = new Map<string, string>();
    const storage = { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) };
    expect(rememberedTier(storage, 'medium', 0)).toBe('medium');
    rememberTier(storage, 'low', 5 * day);
    expect(rememberedTier(storage, 'medium', 6 * day)).toBe('low');
    expect(rememberedTier(storage, 'medium', 20 * day)).toBe('medium');
    expect(rememberedTier(storage, 'medium', 2 * day)).toBe('medium');
    rememberTier(storage, 'high', 5 * day);
    expect(rememberedTier(storage, 'medium', 5 * day)).toBe('medium');
    items.set('dart-strike-geraet', '{kaputt');
    expect(rememberedTier(storage, 'high', 0)).toBe('high');
    expect(rememberedTier(null, 'high', 0)).toBe('high');
  });

  it('behält das gute Bild, wenn weniger Auflösung nichts bringt', () => {
    const governor = new QualityGovernor('high');
    expect(play(governor, { high: 33.3, medium: 33.3, low: 33.3 })).toEqual(['medium', 'high']);
  });
});
