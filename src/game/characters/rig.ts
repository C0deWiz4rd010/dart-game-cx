import data from './rig.json';
import type { FigureSpec } from './types';

type Row = [name: string, parent: string | null, x: number, y: number, z: number];
export interface Joint {
  name: string;
  parent: string | null;
  /** Lage in glTF-Achsen: y oben, Blick nach +z, rechte Hand bei −x. */
  at: [number, number, number];
}

const LEGS = ['thigh', 'shin', 'foot', 'toe'];
const TORSO_SIDE = ['clavicle'];
const rows = [...data.center, ...data.side] as Row[];
const rest = (name: string): [number, number, number] => {
  const row = rows.find(([n]) => n === name) as Row;
  return [row[2], row[3], row[4]];
};
export const HIP_HEIGHT = rest('hips')[2];

/** Gelenke einer Figur, dieselbe Rechnung wie in tools/characters/rig.py. */
export const joints = (spec: Pick<FigureSpec, 'legScale' | 'armScale' | 'handScale'>): Joint[] => {
  const lift = HIP_HEIGHT * (spec.legScale - 1);
  const pivot = rest('upperArm');
  const hand = rest('hand');
  const wrist = pivot.map((p, i) => p + (hand[i] - p) * spec.armScale);
  const toGl = ([x, y, z]: number[]): [number, number, number] => [x, z, -y];
  const out: Joint[] = (data.center as Row[]).map(([name, parent, x, y, z]) => ({ name, parent, at: toGl([x, y, z + (name === 'root' ? 0 : lift)]) }));
  const known = new Set(out.map((j) => j.name));
  for (const [side, sign] of [['R', -1], ['L', 1]] as const) {
    for (const [name, parent, ...raw] of data.side as Row[]) {
      let c: number[] = raw;
      if (LEGS.includes(name)) c = c.map((v) => v * spec.legScale);
      else {
        if (['upperArm', 'foreArm', 'foreArmTwist', 'hand'].includes(name)) c = c.map((v, i) => pivot[i] + (v - pivot[i]) * spec.armScale);
        else if (!TORSO_SIDE.includes(name)) c = c.map((v, i) => wrist[i] + (v - hand[i]) * spec.handScale);
        c = [c[0], c[1], c[2] + lift];
      }
      out.push({ name: `${name}_${side}`, parent: parent && known.has(parent) ? parent : `${parent}_${side}`, at: toGl([c[0] * sign, c[1], c[2]]) });
    }
  }
  return out;
};
