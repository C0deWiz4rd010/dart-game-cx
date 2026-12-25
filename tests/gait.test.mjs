import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { walkPace } from '../src/game/characters/timing';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const json = (path) => JSON.parse(readFileSync(at(path), 'utf8'));
const { clips, fps } = json('src/game/characters/clips.json');

/** Drehungen und Hüfte eines Clips, ein Eintrag je Bild. */
const load = (name) => {
  const file = readFileSync(at('public/assets/characters/clips.glb'));
  const size = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + size));
  const bin = file.subarray(28 + size);
  const read = (index) => {
    const { bufferView, byteOffset = 0, componentType, count, type } = gltf.accessors[index];
    const start = (gltf.bufferViews[bufferView].byteOffset ?? 0) + byteOffset;
    const width = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type];
    const get = componentType === 5122 ? (i) => bin.readInt16LE(start + i * 2) / 32767 : (i) => bin.readFloatLE(start + i * 4);
    return Array.from({ length: count }, (_, i) => Array.from({ length: width }, (_, k) => get(i * width + k)));
  };
  const clip = gltf.animations.find((a) => a.name === name);
  const tracks = new Map(clip.channels.map(({ sampler, target }) => [`${gltf.nodes[target.node].name}.${target.path}`, read(clip.samplers[sampler].output)]));
  return (bone, path, i) => {
    const track = tracks.get(`${bone}.${path}`);
    return track && track[Math.min(i, track.length - 1)];
  };
};

const turn = ([x, y, z, w], [a, b, c]) => {
  const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)];
  return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]];
};
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz
];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);

/** Ferse und Ballen eines Fußes im Raum der Figur: x seitlich, y hoch, z nach vorn. */
const sole = (pose, side, i) => {
  const { center, side: limbs } = json('src/game/characters/rig.json');
  // Blender zeigt nach -Y, das Spiel nach +Z.
  const rest = Object.fromEntries([...center, ...limbs].map(([name, , x, y, z]) => [name, [side === 'R' ? -x : x, z, -y]]));
  let rot = pose('hips', 'rotation', i);
  let pos = pose('hips', 'translation', i);
  let last = 'hips';
  for (const name of ['thigh', 'shin', 'foot']) {
    pos = add(pos, turn(rot, sub(rest[name], rest[last])));
    rot = times(rot, pose(`${name}_${side}`, 'rotation', i));
    last = name;
  }
  return { heel: add(pos, turn(rot, [0, -0.085, -0.04])), ball: add(pos, turn(rot, sub([rest.toe[0], 0, rest.toe[2]], rest.foot))) };
};

describe('Gang', () => {
  it('ein aufgesetzter Fuß bleibt beim Gehen an seinem Platz', () => {
    const { frames, stride } = clips.walk;
    const pose = load('walk');
    for (const side of ['R', 'L']) {
      let planted = 0;
      let from = null;
      let worst = 0;
      for (let i = 0; i < frames * 2; i += 1) {
        const { heel, ball } = sole(pose, side, i % frames);
        // Der tiefere Punkt trägt. Über dem Boden schwingt der Fuß frei.
        const part = heel[1] <= ball[1] + 0.004 ? 'heel' : 'ball';
        const point = { heel, ball }[part];
        if (point[1] > 0.012) {
          from = null;
          continue;
        }
        planted += 1;
        const world = point[2] + (stride * i) / frames;
        if (from?.part !== part) from = { part, world };
        worst = Math.max(worst, Math.abs(world - from.world));
        expect(point[1], `${side} ${i}`).toBeGreaterThan(-0.012);
      }
      expect(planted / (frames * 2)).toBeGreaterThan(0.5);
      expect(worst).toBeLessThan(0.02);
    }
  });

  it('macht Schritte, die für die kleinste und größte Figur zum Tempo passen', () => {
    // Zwei Schritte je Durchlauf, bei 1,2 m/s und den Beinlängen von Mia bis Selma.
    const steps = (legScale) => (walkPace(1.2, legScale) * 2 * fps) / clips.walk.frames;
    expect(steps(0.747)).toBeLessThan(3.1);
    expect(steps(0.93)).toBeGreaterThan(2);
  });
});
