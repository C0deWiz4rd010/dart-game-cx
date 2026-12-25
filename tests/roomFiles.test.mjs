import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const at = (path) => fileURLToPath(new URL(`../public/assets/room/${path}`, import.meta.url));

/** Dreiecke eines Netzes in Weltkoordinaten. */
const load = (id) => {
  const file = readFileSync(at(`${id}.glb`));
  const size = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + size).toString());
  const bin = file.subarray(28 + size);
  const read = (index) => {
    const { bufferView, byteOffset = 0, componentType, count, type } = json.accessors[index];
    const start = (json.bufferViews[bufferView].byteOffset ?? 0) + byteOffset;
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type];
    const [bytes, get] = { 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[componentType];
    return Array.from({ length: count * width }, (_, i) => bin[get](start + i * bytes));
  };
  return json.nodes.filter(({ mesh }) => mesh !== undefined).map(({ name, mesh, translation: [x, y, z] = [0, 0, 0] }) => {
    const { attributes, indices } = json.meshes[mesh].primitives[0];
    const points = read(attributes.POSITION);
    return { name, index: read(indices), point: (i) => [points[i * 3] + x, points[i * 3 + 1] + y, points[i * 3 + 2] + z] };
  });
};

/** Trifft der Strahl von `eye` nach `to` eine Fläche von vorn? Liefert die Entfernung als Anteil der Strecke. */
const see = (meshes, eye, to) => {
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ray = sub(to, eye);
  let best = Infinity;
  for (const { index, point } of meshes) {
    for (let i = 0; i < index.length; i += 3) {
      const a = point(index[i]);
      const u = sub(point(index[i + 1]), a);
      const v = sub(point(index[i + 2]), a);
      const p = cross(ray, v);
      const det = dot(u, p);
      if (det < 1e-9) continue;
      const s = sub(eye, a);
      const q = cross(s, u);
      const [b, c, t] = [dot(s, p) / det, dot(ray, q) / det, dot(v, q) / det];
      if (b >= 0 && c >= 0 && b + c <= 1 && t > 0) best = Math.min(best, t);
    }
  }
  return best;
};

const EYE = [-0.8, 1.5, 0.39];

describe('Gebaute Räume', () => {
  it.each([['kneipe', ['raum', 'wand']], ['halle', ['raum', 'wand']], ['kneipe-bar', ['raum', 'vorn', 'wand']]])('%s hält das Budget ein und hat alle Bilder', (id, atlases) => {
    const meshes = load(id);
    const triangles = meshes.reduce((sum, { index }) => sum + index.length / 3, 0);
    expect(triangles).toBeLessThan(48000);
    expect(meshes.map(({ name }) => name).filter((name) => ['wand', 'raum', 'vorn'].includes(name)).sort()).toEqual(atlases);
    for (const atlas of atlases) expect(statSync(at(`${id}-${atlas}.webp`)).size).toBeLessThan(600 * 1024);
  });

  it('von der Scheibe aus sind Theke und LED-Wand von vorn zu sehen', () => {
    // Zwischen zwei Kassetten der Theke und auf der Leinwand neben der Schrift.
    expect(see(load('kneipe'), EYE, [-0.38, 0.95, 4.87])).toBeCloseTo(1, 1);
    expect(see(load('halle'), EYE, [3.9, 4.4, 10.22])).toBeCloseTo(1, 1);
  });

  it('das Publikum besteht aus drei Gruppen auf den Rängen', () => {
    const crowd = load('halle').filter(({ name }) => name.startsWith('publikum'));
    expect(crowd.map(({ name }) => name).sort()).toEqual(['publikum1', 'publikum2', 'publikum3']);
    for (const { index, point } of crowd) {
      const heights = index.map((i) => point(i)[1]);
      expect(Math.min(...heights)).toBeGreaterThan(-0.1);
      expect(Math.max(...heights)).toBeLessThan(4);
    }
  });
});
