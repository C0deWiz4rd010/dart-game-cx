import { describe, expect, it } from 'vitest';
import { BREATH_AT, GLASS, WindowGaze, windowDistance, type Shot } from '../src/game/bar/gaze';

const usual: Shot = { eye: { x: 2, y: 1.6, z: 0 }, target: { x: 3, y: 1.6, z: 0 } };
const TAN = Math.tan((30 * Math.PI) / 180);
const FREE = { w: 1, h: 0.6 };
const run = (gaze: WindowGaze, ms: number): void => {
  for (let at = 0; at < ms; at += 16) gaze.step(16, false);
};
/** Wo ein Punkt der Scheibe im Bild landet, 1 ist der Rand. */
const seen = ({ eye, target }: Shot, at: { y: number; z: number }, aspect: number): [number, number] => {
  const far = GLASS.x - eye.x;
  const centre = { y: eye.y + ((target.y - eye.y) / (target.x - eye.x)) * far, z: eye.z + ((target.z - eye.z) / (target.x - eye.x)) * far };
  return [(at.z - centre.z) / (far * TAN * aspect), (at.y - centre.y) / (far * TAN)];
};

describe('Blick aus dem Fenster', () => {
  it('lässt die gewohnte Kamera in Ruhe, solange niemand ans Fenster geht', () => {
    const gaze = new WindowGaze();
    gaze.lean();
    run(gaze, 1000);
    expect(gaze.blend(usual, 2)).toBe(usual);
  });

  it.each([['hoch', 390 / 844], ['quer', 844 / 390], ['am Rechner', 1.6]])('zeigt %s das ganze Fenster', (_, aspect) => {
    const gaze = new WindowGaze();
    gaze.look(true);
    run(gaze, 4000);
    const shot = gaze.blend(usual, windowDistance(TAN, aspect, FREE));
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        const [u, v] = seen(shot, { y: GLASS.y + y * GLASS.halfH * 0.95, z: GLASS.z + z * GLASS.halfW * 0.95 }, aspect);
        // Im Hochformat ist die Breite knapp, dort darf der Rahmen etwas überstehen.
        expect(Math.abs(u)).toBeLessThan(aspect < 1 ? 1.25 : 1);
        expect(Math.abs(v)).toBeLessThan(1);
      }
    }
  });

  it('geht beim Hauchen nah an die linke untere Scheibe und danach zurück', () => {
    const gaze = new WindowGaze();
    gaze.look(true);
    run(gaze, 3000);
    const before = gaze.blend(usual, 2);
    gaze.lean();
    run(gaze, 2500);
    const near = gaze.blend(usual, 2);
    expect(near.eye.x).toBeGreaterThan(before.eye.x + 0.9);
    const [u, v] = seen(near, BREATH_AT, 1);
    expect(Math.hypot(u, v)).toBeLessThan(0.1);
    run(gaze, 6000);
    expect(gaze.blend(usual, 2).eye.x).toBeCloseTo(before.eye.x, 1);
  });

  it('kommt beim Weggehen wieder bei der gewohnten Kamera an', () => {
    const gaze = new WindowGaze();
    gaze.look(true);
    gaze.lean();
    run(gaze, 1000);
    gaze.look(false);
    run(gaze, 3000);
    expect(gaze.blend(usual, 2)).toBe(usual);
  });

  it('springt ohne Fahrt, wenn Bewegung stört', () => {
    const gaze = new WindowGaze();
    gaze.look(true);
    gaze.step(16, true);
    expect(gaze.amount).toBe(1);
  });
});
