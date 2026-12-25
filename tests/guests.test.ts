import { describe, expect, it } from 'vitest';
import { BODY_R, PUB, clearance, findPath, type FloorPlan } from '../src/game/bar/floor';
import { BENCH_Y, KALLE, PLACES, POSES, STOOL_Y, footprint, guestsOf } from '../src/game/bar/guests';
import { CLIPS } from '../src/game/characters/timing';

const full: FloorPlan = { ...PUB, pillars: [...PUB.pillars, ...PLACES.map(footprint)] };

describe('Gäste in der Bar', () => {
  it('sitzen auf einem Hocker oder der Bank', () => {
    const stools = PUB.pillars.filter(({ r }) => r < 0.25);
    for (const { pose, seat, x, z } of PLACES) {
      expect(pose === 'sit').toBe(seat !== undefined);
      if (seat === STOOL_Y) expect(stools.some((s) => Math.hypot(s.x - x, s.z - z) < 0.03)).toBe(true);
      if (seat === BENCH_Y) expect(x > -4.25 && x < -2.15 && z > 0.2 && z < 0.4).toBe(true);
    }
  });

  it('zu jedem kommt man hin, auch wenn alle da sind', () => {
    const from = { x: 0.55, z: 2.45 };
    for (const { meet, x, z } of [KALLE, ...PLACES]) {
      expect(clearance(full, meet), `${meet.x} ${meet.z}`).toBeGreaterThanOrEqual(0);
      const end = findPath(full, from, meet).slice(-1)[0] ?? from;
      expect(Math.hypot(end.x - meet.x, end.z - meet.z)).toBeLessThan(0.05);
      expect(Math.hypot(meet.x - x, meet.z - z)).toBeLessThan(1.45);
    }
  });

  it('versperren keine Ecke: Jeder freie Punkt bleibt erreichbar', () => {
    for (const count of [2, 4]) {
      const plan: FloorPlan = { ...PUB, pillars: [...PUB.pillars, ...PLACES.slice(0, count).map(footprint)] };
      const lost: string[] = [];
      for (let x = -3.9; x <= 3.9; x += 0.3) {
        for (let z = 0.3; z <= 4.4; z += 0.3) {
          if (clearance(plan, { x, z }) < 0.07) continue;
          const end = findPath(plan, { x: 0, z: 2 }, { x, z }).slice(-1)[0] ?? { x: 0, z: 2 };
          if (Math.hypot(end.x - x, end.z - z) > 0.2) lost.push(`${x.toFixed(1)}/${z.toFixed(1)}`);
        }
      }
      expect(lost).toEqual([]);
    }
  });

  it('stehen weder ineinander noch an der Wurflinie', () => {
    const spots = PLACES.map(footprint);
    spots.forEach((a, i) => {
      spots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r + BODY_R * 2));
      expect(Math.hypot(a.x, a.z - 2.57)).toBeGreaterThan(a.r + BODY_R + 0.3);
    });
  });

  it('wechseln nach jeder Partie, der gewünschte Gegner fehlt nie', () => {
    const seen = new Set<string>();
    for (let day = 0; day < 10; day += 1) {
      const ids = guestsOf(day, 'rex');
      expect(ids[0]).toBe('rex');
      expect(new Set(ids).size).toBe(PLACES.length);
      expect(ids).not.toContain('kalle');
      guestsOf(day).forEach((id) => seen.add(id));
      expect(guestsOf(day)).not.toEqual(guestsOf(day + 1));
    }
    expect(seen.size).toBe(5);
    expect(guestsOf(3, 'kalle')).toEqual(guestsOf(3));
  });

  it('jede Haltung läuft endlos, alles dazwischen endet', () => {
    for (const { rest, now, greet } of Object.values(POSES)) {
      expect(CLIPS[rest].loop).toBe(true);
      for (const clip of [now, greet]) if (clip) expect(CLIPS[clip].loop).toBe(false);
    }
  });
});
