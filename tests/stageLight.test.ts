import { describe, expect, it } from 'vitest';
import { tensionOf } from '../src/game/flow/drama';
import type { MatchState } from '../src/game/flow/matchFlow';
import { DIM_MS, StageLight, WARM_MS } from '../src/game/three/stageLight';

const run = (light: StageLight, ms: number, cheer = 0, steady = false): void => {
  for (let t = 0; t < ms; t += 20) light.update(20, cheer, steady);
};
const state = (rests: number[], seat = 0, extra: object = {}): MatchState =>
  ({ format: { mode: 'x01', out: 'double' }, mode: { rests }, seats: [{}, {}], seat, unitsWon: [0, 0], unitsToWin: 1, ...extra }) as never;

describe('Licht mit Regie', () => {
  it('dunkelt vor der Entscheidung ab und hält still, solange jemand zielt', () => {
    const light = new StageLight();
    expect(light.walls('kneipe')).toEqual([1, 1, 1]);
    light.tension = 1;
    run(light, DIM_MS / 2);
    const half = light.walls('kneipe');
    run(light, 2000, 0, true);
    expect(light.walls('kneipe')).toEqual(half);
    run(light, DIM_MS);
    expect(light.walls('kneipe')[0]).toBeCloseTo(0.4);
  });

  it('geht danach warm auf und endet genau beim gewohnten Licht', () => {
    const light = new StageLight();
    light.tension = 1;
    run(light, 1000);
    light.glow();
    let most = 0;
    for (let t = 0; t < WARM_MS; t += 20) {
      light.update(20, 0, false);
      most = Math.max(most, light.walls('halle')[0]);
    }
    expect(most).toBeGreaterThan(1.3);
    light.walls('halle').forEach((v) => expect(v).toBeCloseTo(1, 6));
  });

  it('pulst beim Jubel weich, nie schneller als zwei Mal je Sekunde', () => {
    const light = new StageLight();
    const seen: number[] = [];
    for (let t = 0; t < 3000; t += 20) {
      light.update(20, 1, false);
      seen.push(light.walls('kneipe').reduce((a, b) => a + b));
    }
    const peaks = seen.filter((v, i) => i > 0 && i < seen.length - 1 && v > seen[i - 1] && v >= seen[i + 1]).length;
    expect(peaks).toBeLessThanOrEqual(6);
    for (let i = 1; i < seen.length; i += 1) expect(Math.abs(seen[i] - seen[i - 1])).toBeLessThan(0.15);
  });

  it('lässt den Jubel ausklingen, sobald jemand ausholt', () => {
    const light = new StageLight();
    run(light, 1000, 1);
    run(light, 500, 1, true);
    expect(light.walls('kneipe')).toEqual([1, 1, 1]);
  });

  it('weiß, wann eine Aufnahme das Match entscheiden kann', () => {
    expect(tensionOf(state([40, 200]))).toBe(1);
    expect(tensionOf(state([121, 200]))).toBe(0.6);
    expect(tensionOf(state([169, 40]))).toBe(0);
    expect(tensionOf(state([200, 40], 1))).toBe(1);
    // Noch ein Leg fehlt, oder niemand spielt mit.
    expect(tensionOf(state([40, 200], 0, { unitsToWin: 2 }))).toBe(0);
    expect(tensionOf(state([40], 0, { seats: [{}] }))).toBe(0);
  });
});
