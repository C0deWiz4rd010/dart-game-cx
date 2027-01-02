import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { KEEPSAKES, PINS, decorAt } from '../src/game/bar/decor';
import { readGlb } from '../tools/glb.mjs';

/** Was die Geschichte im Pfeil hinterlässt. */
const TOLD = ['brief', 'glas-1', 'glas-2', 'glas-3', 'tasse', 'scheck', 'ehrentafel'];
/** Schon gebaut, gebraucht erst in Teil 6 D und G: das Plakat von 1994 und vier Andenken. */
const LATER = ['plakat94', 'pin-klaviertaste', 'pin-lebkuchenherz', 'pin-formular', 'pin-pfennig'];
const at = (path) => fileURLToPath(new URL(`../public/assets/room/${path}`, import.meta.url));

/** Dreiecke eines Netzes in Weltkoordinaten. */
const load = (id) => {
  const { json, read } = readGlb(at(`${id}.glb`));
  return json.nodes.filter(({ mesh }) => mesh !== undefined).map(({ name, mesh, translation: [x, y, z] = [0, 0, 0] }) => {
    const { attributes, indices } = json.meshes[mesh].primitives[0];
    const points = read(attributes.POSITION);
    return { name, attributes, read, index: [...read(indices)], point: (i) => [points[i * 3] + x, points[i * 3 + 1] + y, points[i * 3 + 2] + z] };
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
  it.each([['kneipe', ['raum', 'wand']], ['halle', ['raum', 'wand']], ['kneipe-bar', ['raum', 'vorn', 'wand']], ['halle-bar', ['raum', 'vorn', 'wand']], ['spielhalle', ['raum', 'wand']], ['spielhalle-bar', ['raum', 'vorn', 'wand']], ['palast', ['raum', 'wand']], ['palast-bar', ['raum', 'vorn', 'wand']], ['hafen', ['raum', 'wand']], ['hafen-bar', ['raum', 'vorn', 'wand']], ['zelt', ['raum', 'wand']]])('%s hält das Budget ein und hat alle Bilder', (id, atlases) => {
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

  it.each([['kneipe', 5], ['hafen', 5], ['zelt', 5]])('%s: das Publikum ist ein Netz, und jeder kennt seine Haltungen', (id, atLeast) => {
    const [crowd, ...more] = load(id).filter(({ name }) => name.startsWith('publikum'));
    expect(more).toEqual([]);
    const { index, point, attributes, read } = crowd;
    const heights = index.map((i) => point(i)[1]);
    // Unter dem Boden steht niemand.
    expect(heights.reduce((low, y) => Math.min(low, y))).toBeGreaterThan(-0.1);
    expect(heights.reduce((top, y) => Math.max(top, y))).toBeLessThan(4);
    const [up, clap, slump, who] = ['_AUF', '_KLATSCH', '_SACK', '_WER'].map((name) => read(attributes[name]));
    // Im Spiel ist jede Verschiebung ein Byte, siehe `REACH` in Crowd.ts.
    for (const list of [up, clap, slump]) expect(list.reduce((most, value) => Math.max(most, Math.abs(value)), 0)).toBeLessThanOrEqual(1.5);
    const people = new Map();
    for (let i = 0; i < who.length; i += 3) {
      const one = people.get(who[i].toFixed(4)) ?? { up: 0, slump: 0 };
      one.up = Math.max(one.up, up[i + 1]);
      one.slump = Math.min(one.slump, slump[i + 1]);
      people.set(who[i].toFixed(4), one);
    }
    expect(people.size).toBeGreaterThanOrEqual(atLeast);
    for (const one of people.values()) {
      expect(one.up).toBeGreaterThan(0.08);
      expect(one.slump).toBeLessThan(-0.04);
    }
  });

  it.each(['halle', 'halle-bar', 'palast', 'palast-bar', 'kneipe-bar', 'spielhalle', 'spielhalle-bar', 'hafen-bar'])('%s hat kein gebackenes Publikum', (id) => expect(load(id).some(({ name }) => name.startsWith('publikum'))).toBe(false));

  it('die Einrichtung hat je Stück ein Netz und steht dort, wo das Spiel ihren Platz freihält', () => {
    const meshes = load('einrichtung');
    expect(meshes.map(({ name }) => name).sort()).toEqual([...decorAt('kneipe').flatMap(({ parts }) => parts), ...KEEPSAKES, ...Object.values(PINS).map((id) => `pin-${id}`), ...TOLD, ...LATER].sort());
    // Höchstens so viel ist zugleich zu sehen: Nie hängen Krönchen und Siegel zusammen, und Brief und halb volle Gläser weichen der Urkunde und dem vollen Glas.
    const atOnce = meshes.filter(({ name }) => !['siegel', 'brief', 'glas-1', 'glas-2', 'glas-3', 'plakat94'].includes(name));
    expect(atOnce.reduce((sum, { index }) => sum + index.length / 3, 0)).toBeLessThan(21000);
    expect(statSync(at('einrichtung-extra.webp')).size).toBeLessThan(400 * 1024);
    for (const { id, parts, at: spot, block, counter } of decorAt('kneipe')) {
      const points = meshes.filter(({ name }) => parts.includes(name)).flatMap(({ index, point }) => index.map(point));
      const [xs, ys, zs] = [0, 1, 2].map((axis) => points.map((p) => p[axis]));
      if (counter) {
        expect(Math.min(...ys), id).toBeCloseTo(1.12, 2);
        continue;
      }
      if (!block) {
        // Woran man nicht stößt, liegt flach am Boden, hängt über den Köpfen oder flach an der Wand.
        expect(Math.max(...ys) < 0.05 || Math.min(...ys) > 1.95 || Math.max(...zs) < 0.06, id).toBe(true);
        continue;
      }
      expect(Math.min(...xs), id).toBeGreaterThan(block.minX - 0.02);
      expect(Math.max(...xs), id).toBeLessThan(block.maxX + 0.02);
      expect(Math.min(...zs), id).toBeGreaterThan(block.minZ - 0.02);
      expect(Math.max(...zs), id).toBeLessThan(block.maxZ + 0.02);
      expect(spot.x > block.minX && spot.x < block.maxX && spot.z > block.minZ && spot.z < block.maxZ, id).toBe(true);
    }
  });

  it('im Aquarium ist hinter den Fischen Wasser zu sehen', () => {
    const tank = load('einrichtung').filter(({ name }) => name === 'aquarium');
    // Hinter dem Rand gemessen, vorbei an Pflanzen und Fischen.
    const blue = (eye, to) => expect(see(tank, eye, to), to.join()).toBeCloseTo(1, 1);
    for (const z of [2.06, 2.31, 2.56]) blue([3.1, 1.3, z], [4.36, 1.08, z]);
    blue([3.4, 1.15, 1.9], [4.05, 1.12, 2.83]);
    blue([3.4, 1.15, 2.7], [4.05, 1.12, 1.77]);
  });
});
