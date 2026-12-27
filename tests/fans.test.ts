import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FRAME, FanBrain } from '../src/game/three/fans/brain';
import { FanCrowd, SHEETS } from '../src/game/three/fans/FanCrowd';
import { seatsOf, type FanSite } from '../src/game/three/fans/seats';
import { createRng } from '../src/game/rules/rng';

const SITES: FanSite[] = ['halle', 'palast', 'zelt'];
const seats = (site: FanSite): ReturnType<typeof seatsOf> => seatsOf(site, SHEETS[site].frames.length, SHEETS[site].signs);
const crowd = (site: FanSite): FanCrowd => {
  const rng = createRng(7);
  return new FanCrowd(seats(site), new THREE.Texture(), SHEETS[site], () => rng.next());
};
const run = (one: FanCrowd, ms: number, calm = false): void => {
  for (let t = 0; t < ms; t += 16) one.update(16, calm);
};
const share = (one: FanCrowd, ...frames: number[]): number => one.frames.filter((frame) => frames.includes(frame)).length / one.frames.length;

describe.each(SITES)('Bildbogen %s', (site) => {
  it('hat je Fan sieben Bilder, die alle auf den Bogen passen', () => {
    const { size, frames, signs } = SHEETS[site];
    expect(frames.length).toBeGreaterThanOrEqual(12);
    for (const fan of frames) {
      expect(fan).toHaveLength(7);
      for (const [x, y, w, h, , floor, , tall] of fan) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
        expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(size);
        // Alle stehen auf ihren Füßen.
        expect(Math.abs(floor)).toBeLessThan(0.12);
        expect(tall).toBeGreaterThan(1.3);
      }
    }
    expect(signs.length).toBeGreaterThan(0);
    expect(readFileSync(`public/assets/fans/${site}.webp`).length).toBeLessThan(800 * 1024);
  });

  it('stellt niemanden neben seinen Doppelgänger und spiegelt keine Schrift', () => {
    const all = seats(site);
    expect(all.length).toBeGreaterThan(90);
    expect(all.length).toBeLessThan(300);
    expect(all.filter(({ fan, flip }) => flip && SHEETS[site].signs.includes(fan))).toEqual([]);
    const twins = all.filter((a, i) => all.some((b, k) => k < i && a.fan === b.fan && Math.hypot(a.x - b.x, a.z - b.z) < 0.9));
    expect(twins.length / all.length).toBeLessThan(0.02);
    expect(new Set(all.map(({ fan }) => fan)).size).toBe(SHEETS[site].frames.length);
    expect(seats(site)).toEqual(all);
  });
});

describe('Fankurve', () => {
  it('jubelt als Welle: erst einzelne, dann fast alle, nie im Gleichschritt', () => {
    const one = crowd('halle');
    run(one, 1000);
    one.set('cheer', 1);
    run(one, 200);
    const early = share(one, FRAME.up, FRAME.wild);
    run(one, 800);
    const late = share(one, FRAME.up, FRAME.wild);
    expect(early).toBeLessThan(0.7);
    expect(late).toBeGreaterThan(0.9);
    expect(share(one, FRAME.up)).toBeGreaterThan(0.15);
    expect(share(one, FRAME.wild)).toBeGreaterThan(0.15);
  });

  it('klatscht, bangt, leidet und kommt wieder zur Ruhe', () => {
    const one = crowd('zelt');
    one.set('clap', 0.9);
    run(one, 1500);
    expect(share(one, FRAME.open, FRAME.shut)).toBeGreaterThan(0.75);
    one.set('clap', 0);
    one.set('hush', 1);
    run(one, 3000);
    expect(share(one, FRAME.tense)).toBeGreaterThan(0.75);
    one.set('hush', 0);
    one.set('slump', 1);
    run(one, 2000);
    expect(share(one, FRAME.down)).toBeGreaterThan(0.9);
    one.set('slump', 0);
    run(one, 6000);
    expect(share(one, FRAME.rest)).toBeGreaterThan(0.6);
  });

  it('steht bei „Weniger Bewegung“ sofort still', () => {
    const one = crowd('palast');
    one.set('cheer', 1);
    run(one, 1500);
    run(one, 16, true);
    expect(share(one, FRAME.rest)).toBe(1);
    const { pose, lamp } = one.mesh.geometry.attributes as Record<string, THREE.InstancedBufferAttribute>;
    const count = seats('palast').length;
    for (let i = 0; i < count; i += 1) expect([pose.getZ(i), pose.getW(i)]).toEqual([1, 0]);
    // Kein Blitzlicht
    for (let i = count; i < lamp.count; i += 1) expect(lamp.getW(i)).toBe(0);
  });

  it('zeichnet von hinten nach vorn, auch wenn die Kamera im Saal steht', () => {
    const one = crowd('palast');
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 1.6, 11);
    camera.updateMatrixWorld();
    one.mesh.onBeforeRender(null as never, null as never, camera, null as never, null as never, null as never);
    one.update(16);
    const { seat } = one.mesh.geometry.attributes as Record<string, THREE.InstancedBufferAttribute>;
    const far = seats('palast').map((_, i) => Math.hypot(seat.getX(i), seat.getZ(i) - 11));
    expect(far.every((d, i) => i === 0 || d <= far[i - 1] + 1e-4)).toBe(true);
  });

  it('hüpft beim Jubel nur ein wenig und kippt nie um', () => {
    const brain = new FanBrain(0.5, 0, () => 0.5);
    let [top, lean] = [0, 0];
    for (let t = 0; t < 5000; t += 16) {
      brain.update(16, { cheer: 1, clap: 0.9, hush: 0, slump: 0 }, false);
      [top, lean] = [Math.max(top, brain.lift), Math.max(lean, Math.abs(brain.lean))];
    }
    expect(top).toBeGreaterThan(0.05);
    expect(top).toBeLessThan(0.12);
    expect(lean).toBeLessThan(0.08);
  });
});
