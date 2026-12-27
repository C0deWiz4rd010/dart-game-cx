// Legt die gebauten Räume entpackt bereit, damit `plan.py` sie als Puppenhaus zeigen kann. Blender liest die gepackten Dateien nicht.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readGlb } from '../glb.mjs';

/** Außenmaße in Spielkoordinaten. `open`: Was höher hängt, fehlt im offenen Puppenhaus, `glow` gleicht dunkles Raumlicht aus. */
const SHELLS = {
  kneipe: { file: 'kneipe-bar', x0: -4.52, x1: 4.52, z0: -0.1, z1: 6.5, high: 3, open: 2.42, glow: 1.75 },
  halle: { file: 'halle-bar', x0: -7, x1: 7, z0: -0.15, z1: 7.2, high: 3.3, base: -1.3, open: 2.75, glow: 1.4 },
  spielhalle: { file: 'spielhalle-bar', x0: -5.12, x1: 5.12, z0: -0.2, z1: 5.25, high: 3.15, open: 2.5, glow: 1.4 },
  palast: { file: 'palast-bar', x0: -11.35, x1: 7.05, z0: -0.15, z1: 13.4, high: 3.3, base: -1.15, open: 2.7, glow: 1.3 },
  hafen: { file: 'hafen-bar', x0: -4.32, x1: 4.32, z0: -0.15, z1: 5.7, high: 3.05, open: 2.55, glow: 1.45 }
};

export function writePlans(root, build, { PLANS, PLAN_TILT, TOWN, TOWN_SPOTS }) {
  mkdirSync(build, { recursive: true });
  const rooms = {};
  for (const [name, view] of Object.entries(PLANS)) {
    const { file, ...shell } = SHELLS[name];
    const { json, read } = readGlb(join(root, `public/assets/room/${file}.glb`));
    const parts = json.nodes.filter(({ mesh }) => mesh !== undefined).map((node) => {
      const [primitive] = json.meshes[node.mesh].primitives;
      const at = Float32Array.from(read(primitive.attributes.POSITION), (value, i) => value + (node.translation?.[i % 3] ?? 0));
      const uv = read(primitive.attributes.TEXCOORD_0);
      const index = Uint32Array.from(read(primitive.indices));
      const out = `plan-${name}-${node.name}.bin`;
      writeFileSync(join(build, out), Buffer.concat([at, uv, index].map((list) => Buffer.from(list.buffer, list.byteOffset, list.byteLength))));
      const image = node.name === 'schirme' ? 'spielhalle-schirme.png' : `${file}-${['publikum', 'pendel'].includes(node.name) ? 'raum' : node.name}.webp`;
      return { name: node.name, file: out, image, vertices: at.length / 3, triangles: index.length / 3 };
    });
    rooms[name] = { ...view, tilt: PLAN_TILT, shell, parts };
  }
  rooms.stadt = { ...TOWN, spots: TOWN_SPOTS };
  writeFileSync(join(build, 'plan.json'), JSON.stringify(rooms));
}
