import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const json = (path) => JSON.parse(readFileSync(at(path), 'utf8'));
const folder = 'public/assets/characters/';
const head = (file) => {
  const data = readFileSync(at(folder + file));
  expect(data.toString('latin1', 0, 4)).toBe('glTF');
  expect(data.readUInt32LE(8)).toBe(data.length);
  return JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
};
const ids = readdirSync(at('src/game/characters/figures')).map((f) => f.replace('.json', ''));
const clips = head('clips.glb');

describe('Gebaute Figuren', () => {
  it('Blender und Spiel nummerieren die Farbfelder gleich', () => {
    const list = (path, name) => [...readFileSync(at(path), 'utf8').match(new RegExp(`${name} = [\\[(]([^\\])]*)`))[1].matchAll(/["'](\w+)["']/g)].map((m) => m[1]);
    expect(list('tools/characters/figure.py', 'SLOTS')).toEqual(list('src/game/characters/types.ts', 'COLOUR_SLOTS'));
  });

  it('die Clipdatei enthält alle Bewegungen in der vereinbarten Länge', () => {
    const plan = json('src/game/characters/clips.json');
    expect(clips.animations.map((a) => a.name).sort()).toEqual(Object.keys(plan.clips).sort());
    for (const a of clips.animations) {
      const end = Math.max(...a.samplers.map((s) => clips.accessors[s.input].max[0]));
      expect(end, a.name).toBeCloseTo((plan.clips[a.name].frames - (plan.clips[a.name].loop ? 0 : 1)) / plan.fps, 2);
    }
    // Grundbewegungen, sechs Jubel, Reaktionen und Haltungen für die Bar, zusammen 39. Die Datei wird einmal geladen und gilt für alle Figuren.
    expect(statSync(at(`${folder}clips.glb`)).size).toBeLessThan(600 * 1024);
  });

  it.each(ids)('%s hält das Budget ein und passt zum Skelett', (id) => {
    const model = head(`${id}.glb`);
    const meshes = model.nodes.filter((n) => n.mesh !== undefined);
    expect(meshes.map((n) => n.name).sort()).toEqual(['geo_body', 'geo_face']);
    const triangles = model.meshes.flatMap((m) => m.primitives).reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
    expect(triangles).toBeGreaterThan(5000);
    expect(triangles).toBeLessThan(9000);

    const body = model.meshes.find((m) => m.name === 'geo_body').primitives[0];
    expect(Object.keys(body.attributes)).toEqual(expect.arrayContaining(['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0', '_SLOT']));

    // Jeder bewegte Knochen muss in der Figur vorkommen, sonst steht ein Körperteil still.
    const names = new Set(model.nodes.map((n) => n.name));
    for (const a of clips.animations) for (const c of a.channels) expect(names, a.name).toContain(clips.nodes[c.target.node].name);
    for (const bone of ['socket_dart_R', 'eye_R', 'eye_L', 'lidUp_R', 'lidLow_L', 'brow_L']) expect(names).toContain(bone);

    const bytes = [`${id}.glb`, `${id}-normal.webp`, `${id}-farbe.webp`].reduce((sum, f) => sum + statSync(at(folder + f)).size, 0);
    expect(bytes).toBeLessThan(900 * 1024);
  });
});
