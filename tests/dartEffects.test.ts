import { describe, expect, it } from 'vitest';
import { advise, idleSkills } from '../src/game/rpg/drills';
import { emptyRpg } from '../src/game/rpg/state';
import { ASSISTS, ASSIST_IDS } from '../src/game/throw/assist';
import { sagAt } from '../src/game/three/DartCharms';
import { LATE_MS, effectsOf, idleStats } from '../src/game/throw/dartEffects';
import type { DartStats } from '../src/game/throw/dartStats';
import { resolveThrow } from '../src/game/throw/resolveThrow';

const stats = (change: Partial<DartStats> = {}): DartStats => ({ precision: 65, stability: 65, speed: 65, forgiveness: 65, weightG: 23, ...change });

describe('Wertelupe', () => {
  it('zeigt jeden Wert dort, wo er wirkt, und nirgends sonst', () => {
    const base = effectsOf(stats(), 'normal');
    const changed = (change: Partial<DartStats>): string[] => {
      const now = effectsOf(stats(change), 'normal');
      return (Object.keys(now) as (keyof typeof now)[]).filter((key) => now[key] !== base[key]);
    };
    expect(changed({ precision: 75 })).toEqual(['spreadMm']);
    expect(changed({ stability: 75 })).toEqual(['swayMm']);
    expect(changed({ forgiveness: 75 })).toEqual(['windowMs']);
    expect(changed({ speed: 75 })).toEqual(['slipMm', 'flightMs']);
    expect(effectsOf(stats({ speed: 75 }), 'normal').slipMm).toBeLessThan(base.slipMm);
  });

  it('nennt dieselben Millimeter wie ein echter Wurf', () => {
    for (const assist of ASSIST_IDS) {
      const { windowMs, slipMm } = effectsOf(stats(), assist);
      const still = { next: () => 0.5, gauss: () => 0 } as never;
      const { point } = resolveThrow({ aim: { x: 0, y: 0 }, swayShown: { x: 0, y: 0 }, holdMs: 1000 + windowMs + LATE_MS, calibrationMs: 0, dart: stats(), assist: ASSISTS[assist] }, still);
      expect(-point.y, assist).toBeCloseTo(slipMm, 6);
    }
  });

  it('kennt Werte ohne Wirkung und rät nicht dazu', () => {
    expect(idleStats('normal')).toEqual([]);
    expect(idleStats('ruhig')).toEqual(['speed', 'forgiveness']);
    expect(idleSkills('ruhig')).toEqual(['arm', 'timing']);
    const skills = { auge: 200, ruhe: 200, arm: 0, timing: 0, nerven: 200, ausdauer: 200 };
    const rpg = { ...emptyRpg(), skills };
    expect(['arm', 'timing']).toContain(advise(rpg)?.id);
    expect(['arm', 'timing']).not.toContain(advise(rpg, 'ruhig')?.id);
    const late = { throws: 40, spread: 10, sway: 10, timing: 900, finish: 0, tired: 0 };
    expect(advise({ ...rpg, faults: late }, 'ruhig')?.why).not.toBe('timing');
  });
});

describe('Mias Fäden', () => {
  it('hängen an den Darts fest, dazwischen durch, und kommen zur Ruhe', () => {
    for (const ms of [0, 100, 400, 2000]) expect([sagAt(0, ms, 0.2), sagAt(1, ms, 0.2)]).toEqual([0, 0]);
    const still = sagAt(0.5, 5000, 0.2);
    expect(still).toBeCloseTo(0.026, 6);
    expect(Math.max(...[60, 90, 120].map((ms) => sagAt(0.5, ms, 0.2)))).toBeGreaterThan(still);
  });
});
