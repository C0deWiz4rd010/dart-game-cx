import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { PUB } from '../src/game/bar/floor';

/** Alle Eckpunkte der gebauten Kneipe in Metern. */
const corners = () => {
  const file = readFileSync(fileURLToPath(new URL('../public/assets/room/kneipe.glb', import.meta.url)));
  const size = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + size));
  const bin = file.subarray(28 + size);
  return gltf.nodes.flatMap(({ mesh, translation: [x, y, z] = [0, 0, 0] }) => {
    if (mesh === undefined) return [];
    const { count, bufferView, byteOffset = 0 } = gltf.accessors[gltf.meshes[mesh].primitives[0].attributes.POSITION];
    const start = (gltf.bufferViews[bufferView].byteOffset ?? 0) + byteOffset;
    return Array.from({ length: count }, (_, i) => [bin.readFloatLE(start + i * 12) + x, bin.readFloatLE(start + i * 12 + 4) + y, bin.readFloatLE(start + i * 12 + 8) + z]);
  });
};

it('der Grundriss der Bar deckt alles ab, was die gebaute Kneipe am Boden stehen hat', () => {
  const { minX, maxX, maxZ } = PUB.area;
  const inside = corners().filter(([x, y, z]) => y > 0.06 && y < 1.6 && x > minX && x < maxX && z > 0.1 && z < maxZ);
  expect(inside.length).toBeGreaterThan(500);
  for (const [x, y, z] of inside) {
    const near = Math.min(...PUB.pillars.map((p) => Math.hypot(p.x - x, p.z - z) - p.r));
    expect(near, `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`).toBeLessThan(0.02);
  }
  // Und umgekehrt: An jedem Hindernis steht auch etwas.
  for (const p of PUB.pillars) expect(inside.some(([x, , z]) => Math.hypot(p.x - x, p.z - z) < p.r), `${p.x} ${p.z}`).toBe(true);
});
