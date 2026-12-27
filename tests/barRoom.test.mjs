import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { FollowCamera } from '../src/game/bar/camera';
import { pushOut } from '../src/game/bar/floor';
import { SITES } from '../src/game/bar/sites';
import { readGlb } from '../tools/glb.mjs';
import { mulberry } from './helpers';

const roomFile = (id) => readGlb(fileURLToPath(new URL(`../public/assets/room/${id}-bar.glb`, import.meta.url)));

/** Alle Eckpunkte eines begehbaren Raums in Metern. */
const corners = (id) => {
  const { json: gltf, read } = roomFile(id);
  return gltf.nodes.flatMap(({ mesh, translation: [x, y, z] = [0, 0, 0] }) => {
    if (mesh === undefined) return [];
    const at = read(gltf.meshes[mesh].primitives[0].attributes.POSITION);
    return Array.from({ length: at.length / 3 }, (_, i) => [at[i * 3] + x, at[i * 3 + 1] + y, at[i * 3 + 2] + z]);
  });
};

const IDS = Object.keys(SITES);

it.each(IDS)('%s: der Grundriss deckt alles ab, was im gebauten Raum am Boden steht', (id) => {
  const { plan } = SITES[id];
  const { minX, maxX, maxZ } = plan.area;
  const inside = corners(id).filter(([x, y, z]) => y > 0.06 && y < 1.6 && x > minX && x < maxX && z > 0.1 && z < maxZ);
  expect(inside.length).toBeGreaterThan(300);
  for (const [x, y, z] of inside) {
    const near = Math.min(...plan.pillars.map((p) => Math.hypot(p.x - x, p.z - z) - p.r), ...plan.blocks.map((b) => Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ)));
    expect(near, `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`).toBeLessThan(0.02);
  }
  // Und umgekehrt: An jedem Hindernis steht auch etwas.
  for (const b of plan.blocks) {
    // Was an der hinteren Wand steht, zeigt seine Kante nach vorn.
    const edge = b.maxZ > maxZ ? b.minZ : b.maxZ;
    expect(inside.some(([x, , z]) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && Math.abs(z - edge) < 0.05), JSON.stringify(b)).toBe(true);
  }
  for (const p of plan.pillars) expect(inside.some(([x, , z]) => Math.hypot(p.x - x, p.z - z) < p.r), `${p.x} ${p.z}`).toBe(true);
});

/** Dreiecke eines begehbaren Raums als flache Liste: Ecke, zwei Kanten und die Normale. */
const triangles = (id) => {
  const { json: gltf, read } = roomFile(id);
  const out = [];
  for (const { name, mesh, translation: [x, y, z] = [0, 0, 0] } of gltf.nodes) {
    // Das Fischernetz unter der Decke hat Fäden von einem Zentimeter, manche zeigen ihre Innenseite. Dahinter liegt immer noch der Raum.
    if (mesh === undefined || name === 'pendel') continue;
    const { attributes, indices } = gltf.meshes[mesh].primitives[0];
    const [p, order] = [read(attributes.POSITION), read(indices)];
    const corner = (k) => {
      const at = 3 * order[k];
      return [p[at] + x, p[at + 1] + y, p[at + 2] + z];
    };
    for (let k = 0; k < order.length; k += 3) {
      const [a, b, c] = [corner(k), corner(k + 1), corner(k + 2)];
      out.push(...a, b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    }
  }
  return Float64Array.from(out);
};

/** Nächster Treffer eines Strahls: `front` von vorn, `back` von hinten. */
const cast = (t, [ox, oy, oz], [dx, dy, dz]) => {
  let [front, back] = [Infinity, Infinity];
  for (let i = 0; i < t.length; i += 9) {
    const [ux, uy, uz, vx, vy, vz] = [t[i + 3], t[i + 4], t[i + 5], t[i + 6], t[i + 7], t[i + 8]];
    const [px, py, pz] = [dy * vz - dz * vy, dz * vx - dx * vz, dx * vy - dy * vx];
    const det = ux * px + uy * py + uz * pz;
    if (Math.abs(det) < 1e-10) continue;
    const [sx, sy, sz] = [ox - t[i], oy - t[i + 1], oz - t[i + 2]];
    const b = (sx * px + sy * py + sz * pz) / det;
    if (b < 0 || b > 1) continue;
    const [qx, qy, qz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux];
    const c = (dx * qx + dy * qy + dz * qz) / det;
    if (c < 0 || b + c > 1) continue;
    const far = (vx * qx + vy * qy + vz * qz) / det;
    if (far <= 1e-6) continue;
    if (det > 0) front = Math.min(front, far);
    else back = Math.min(back, far);
  }
  return { front, back };
};

it.concurrent.each(IDS)('%s: von keinem begehbaren Punkt aus ist eine Lücke im Raum zu sehen', (id) => {
  const { plan, view } = SITES[id];
  const { minX, maxX, minZ, maxZ } = plan.area;
  const t = triangles(id);
  const random = mulberry(4);
  const holes = [];
  const rays = 2500;
  for (let i = 0; i < rays; i += 1) {
    const camera = new FollowCamera(random() * 6.28);
    camera.furnish(view, []);
    camera.pitch = -0.85 + random() * 1.27;
    const { eye } = camera.place(pushOut(plan, { x: minX + random() * (maxX - minX), z: minZ + random() * (maxZ - minZ) }), 1.35, 1.78, 16);
    // Bildecken eingeschlossen
    const [yaw, pitch] = [camera.yaw + (random() - 0.5) * 1.5, camera.pitch + (random() - 0.5) * 1.1];
    const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const { front, back } = cast(t, [eye.x, eye.y, eye.z], dir);
    // Eine Rückseite vor der ersten Vorderseite ist unsichtbar, man schaut dann in ein Möbel hinein.
    // Bis 2 cm dahinter liegt das Gegenstück einer doppelten Wand.
    if (front === Infinity || back < front - 0.02) holes.push([eye, dir, front, back]);
  }
  const at = ([eye, dir, front, back]) => [eye.x + dir[0] * Math.min(front, back), eye.y + dir[1] * Math.min(front, back), eye.z + dir[2] * Math.min(front, back)].map((v) => v.toFixed(2)).join(' ');
  expect(holes.length, holes.slice(0, 25).map(at).join('\n')).toBeLessThan(rays * 0.002);
}, 60000);
