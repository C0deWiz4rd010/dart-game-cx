// node tools/laufruhe.mjs [--genau]: rechnet Gehen und Kamera Bild für Bild nach und misst jeden Ruck. Ohne Browser, dauert Sekunden.
import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'laufruhe-'));
const file = join(dir, 'gang.mjs');
await build({
  stdin: { contents: "export { Stroll } from './src/game/bar/Stroll'; export { SITES } from './src/game/bar/sites'; export { findPath } from './src/game/bar/floor'; export { clearance } from './src/game/bar/floor';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'error', define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' }
});
const { Stroll, SITES, findPath, clearance } = await import(pathToFileURL(file).href);
rmSync(dir, { recursive: true, force: true });

const DT = 1000 / 60;
const seats = (site) => [...(site.host ? [] : []), ...site.seats.slice(0, 5)].map((p) => ({ x: p.x, z: p.z, r: 0.2 }));
/** Drückt den Daumenknopf nach einem Plan: [Dauer in ms, vor, seitlich, rennen]. */
const HAND = {
  geradeaus: [[1500, 1, 0], [600, 0, 0]],
  'kehrt um': [[900, 1, 0], [900, -1, 0], [900, 1, 0]],
  'links rechts': [[500, 0, 1], [500, 0, -1], [500, 0, 1], [500, 0, -1]],
  Kreis: Array.from({ length: 60 }, (_, i) => [60, Math.cos(i / 7), Math.sin(i / 7)]),
  'rennt im Zickzack': Array.from({ length: 10 }, (_, i) => [420, 1, i % 2 ? 0.9 : -0.9, true]),
  'an der Wand lang': [[4500, 0.7, 0.7, true]],
  'schaut sich um': Array.from({ length: 120 }, (_, i) => [33, i % 60 < 40 ? 1 : 0, 0, false, 0.055 * Math.sign(Math.sin(i / 20))])
};
const rows = [];
const run = (name, siteId, setup, step) => {
  const site = SITES[siteId];
  const plan = { ...site.plan, pillars: [...site.plan.pillars, ...seats(site)] };
  const stroll = new Stroll(plan, site.door.at, site.door.heading);
  stroll.look.furnish(site.view, []);
  stroll.place(site.door.at, site.door.heading);
  setup?.(stroll, site);
  const eyes = []; const yaws = []; const bodies = []; const faces = [];
  let stuck = 0; let inside = 0;
  for (let i = 0; i < 1800; i += 1) {
    if (step(stroll, i * DT) === false) break;
    stroll.step(DT, false);
    const { eye } = stroll.look.place(stroll.walker.at, 1.5, 390 / 700, DT);
    eyes.push(eye); yaws.push(stroll.look.yaw); bodies.push(stroll.walker.at); faces.push(stroll.walker.heading);
    if (stroll.walker.isBusy && i > 20 && Math.hypot(bodies[i].x - bodies[i - 8].x, bodies[i].z - bodies[i - 8].z) < 0.005) stuck += 1;
    if (clearance(plan, stroll.walker.at) < -0.01) inside += 1;
  }
  const wrap = (d) => Math.atan2(Math.sin(d), Math.cos(d));
  // Ruck: wie stark sich das Tempo von einem Bild zum nächsten ändert, je Bild in mm und Hundertstelgrad.
  const jerk = (list) => list.slice(2).map((p, i) => Math.hypot(p.x - 2 * list[i + 1].x + list[i].x, (p.y ?? 0) - 2 * (list[i + 1].y ?? 0) + (list[i].y ?? 0), p.z - 2 * list[i + 1].z + list[i].z) * 1000);
  const spin = (list) => list.slice(2).map((a, i) => Math.abs(wrap(a - list[i + 1]) - wrap(list[i + 1] - list[i])) * (180 / Math.PI));
  const top = (list) => Math.max(0, ...list);
  const e = jerk(eyes);
  rows.push({ ort: siteId, was: name, bilder: eyes.length, 'Kamera max mm': +top(e).toFixed(0), 'Kamera Rucke': e.filter((v) => v > 12).length, 'Blick max °': +top(spin(yaws)).toFixed(2), 'Figur max mm': +top(jerk(bodies)).toFixed(0), 'Drehung max °': +top(spin(faces)).toFixed(1), hängt: stuck, steckt: inside });
};
for (const siteId of Object.keys(SITES)) {
  for (const [name, plan] of Object.entries(HAND)) {
    run(name, siteId, null, (stroll, t) => {
      let left = t;
      const part = plan.find(([ms]) => (left -= ms) < 0);
      if (!part) return false;
      stroll.keys = { ahead: part[1], side: part[2], turn: 0, run: part[3] };
      if (part[4]) stroll.look.drag(part[4] / 2, 0);
    });
  }
  const site = SITES[siteId];
  const goals = [...site.places.map((p) => ({ to: p.stand, at: p.at })), ...site.seats.slice(0, 5).map((p) => ({ to: p.meet, at: p }))];
  let next = 0; let rest = 0;
  run('tippt alles ab', siteId, null, (stroll, t) => {
    if (stroll.walker.isBusy) return;
    if ((rest -= 1) > 0) return;
    rest = 12;
    if (next >= goals.length) return false;
    const goal = goals[next++];
    stroll.goTo(goal.to, goal.at);
  });
}
const sum = new Map();
for (const row of rows) {
  const old = sum.get(row.was);
  if (!old) sum.set(row.was, { ...row, ort: 'alle' });
  else for (const [k, v] of Object.entries(row)) if (typeof v === 'number') old[k] = k.includes('max') ? Math.max(old[k], v) : old[k] + v;
}
if (process.argv.includes('--genau')) console.table(rows);
console.table([...sum.values()]);
const site = SITES.halle;
const plan = { ...site.plan, pillars: [...site.plan.pillars, ...seats(site)] };
const t0 = performance.now();
for (let i = 0; i < 40; i += 1) findPath(plan, { x: -6, z: 0.6 + i * 0.01 }, { x: 6.2, z: 3.2 });
console.log('Wegsuche quer durch die Halle:', ((performance.now() - t0) / 40).toFixed(2), 'ms');
