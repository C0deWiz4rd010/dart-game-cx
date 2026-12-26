import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { readGlb } from '../tools/glb.mjs';
import { SEGMENTS, SOFT, segmentAngle } from '../src/game/rules/board';

const at = (path) => fileURLToPath(new URL(`../public/assets/${path}`, import.meta.url));

/** Ecken je Netz in Weltkoordinaten. */
const load = () => {
  const { json, read } = readGlb(at('board/edart.glb'));
  return new Map(json.nodes.filter(({ mesh }) => mesh !== undefined).map(({ name, mesh, translation: [x, y, z] = [0, 0, 0] }) => {
    const { attributes, indices } = json.meshes[mesh].primitives[0];
    const flat = read(attributes.POSITION);
    const points = Array.from({ length: flat.length / 3 }, (_, i) => [x, y, z].map((move, k) => flat[i * 3 + k] + move));
    return [name, { points, triangles: json.accessors[indices].count / 3 }];
  }));
};

describe('Gebauter Automat', () => {
  const meshes = load();

  it('besteht aus Gehäuse, Stegen und Ziffern und hält das Budget ein', () => {
    expect([...meshes.keys()].sort()).toEqual(['geo_stege', 'geo_ziffern', 'kasten']);
    expect([...meshes.values()].reduce((sum, { triangles }) => sum + triangles, 0)).toBeLessThan(14000);
    const pictures = ['board/edart-detail.webp', 'board/edart-normal.webp', 'room/edart-kasten.webp', 'board/pit.png'];
    expect(pictures.reduce((sum, path) => sum + statSync(at(path)).size, 0)).toBeLessThan(700 * 1024);
  });

  it('die Stege liegen genau auf den Grenzen aus den Regeln', () => {
    const half = SOFT.mm.wireWidth / 2 + 0.3;
    for (const [x, y] of meshes.get('geo_stege').points) expect(SOFT.wireDistance({ x: x * 1000, y: (y - 1.73) * 1000 })).toBeLessThan(half + 0.05);
  });

  it('jede Ziffer steht außen an ihrem Segment', () => {
    const near = SEGMENTS.map(() => 0);
    for (const [x, y] of meshes.get('geo_ziffern').points) {
      const p = { x: x * 1000, y: (y - 1.73) * 1000 };
      expect(Math.abs(Math.hypot(p.x, p.y) - SOFT.mm.numbers)).toBeLessThan(15);
      const i = SEGMENTS.findIndex((_, k) => Math.cos(Math.atan2(p.y, p.x) - segmentAngle(k)) > Math.cos(Math.PI / 20));
      near[i] += 1;
    }
    expect(near.every((count) => count > 0)).toBe(true);
  });

  it('das Gehäuse verdeckt die Scheibe nicht', () => {
    for (const [x, y, z] of meshes.get('kasten').points) if (z > -0.03 && y > 1.5) expect(Math.hypot(x * 1000, (y - 1.73) * 1000)).toBeGreaterThanOrEqual(SOFT.mm.edge - 0.5);
  });
});
