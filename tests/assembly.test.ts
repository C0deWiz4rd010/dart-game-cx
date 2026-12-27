import { describe, expect, it } from 'vitest';
import { APART, FIT, PIECES, benchPose } from '../src/game/darts/assembly';
import { dartSetById } from '../src/game/darts/catalogue';
import { dartForm } from '../src/game/darts/form';
import { buildDartGeometry, splitBody } from '../src/game/three/dartFactory';

describe('Werkbank', () => {
  it('ruht zerlegt oder zusammengesetzt', () => {
    for (const id of PIECES) {
      expect(benchPose(1).pieces[id].along).toBe(APART[id]);
      expect(benchPose(0).pieces[id].along).toBeCloseTo(0);
    }
  });

  it('schraubt ein neues Teil fest und liegt danach wieder wie vorher', () => {
    for (const kind of ['tip', 'shaft', 'flight'] as const) {
      const tight = benchPose(1, kind, FIT.tight);
      for (const id of PIECES) expect(tight.pieces[id].along, id).toBeCloseTo(0);
      expect(tight.pieces[kind].turn).toBeCloseTo(0);
      expect(benchPose(1, kind, FIT.open)).toEqual(benchPose(1));
    }
  });

  it('springt dabei nirgends', () => {
    for (let ms = 0; ms < FIT.open; ms += 10) {
      const [a, b] = [benchPose(1, 'flight', ms), benchPose(1, 'flight', ms + 10)];
      for (const id of PIECES) {
        expect(Math.abs(a.pieces[id].along - b.pieces[id].along)).toBeLessThan(0.002);
        expect(Math.abs(a.pieces[id].turn - b.pieces[id].turn)).toBeLessThan(0.4);
      }
    }
  });

  it('zerteilt den Körper, ohne dass ein Stück fehlt oder doppelt ist', () => {
    for (const id of ['stammgast', 'haifisch']) {
      const set = dartSetById(id);
      const { body } = buildDartGeometry(set);
      const pieces = Object.values(splitBody(body, dartForm(set))).map((piece) => piece.getIndex()?.count ?? 0);
      expect(pieces.every((count) => count > 0)).toBe(true);
      expect(pieces.reduce((sum, count) => sum + count, 0)).toBe(body.getIndex()?.count);
    }
  });
});
