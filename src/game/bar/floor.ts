/** Ein Punkt auf dem Boden der Kneipe in Metern. x nach rechts, z von der Scheibe zur Theke. */
export interface Spot {
  x: number;
  z: number;
}

/** Rundes Hindernis: Hocker, Tischfuß oder ein Gast. */
export interface Pillar extends Spot {
  r: number;
}

/** Eckiges Hindernis an einer Wand, etwa eine Bank. */
export interface Block {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FloorPlan {
  /** Hier darf sich die Mitte einer Figur aufhalten, noch ohne ihren eigenen Umfang. */
  area: { minX: number; maxX: number; minZ: number; maxZ: number };
  pillars: readonly Pillar[];
  blocks: readonly Block[];
}

/** Halber Umfang einer Figur. */
export const BODY_R = 0.24;

const STOOL_R = 0.19;
const TABLE_R = 0.345;
const stool = (x: number, z: number): Pillar => ({ x, z, r: STOOL_R });

/**
 * Grundriss der Kneipe, wie ihn `tools/blender/room.py` und `bar_teile.py` bauen. `tests/barRoom.test.mjs` vergleicht ihn mit der gebauten Datei.
 * Hinter die Theke kommt niemand, dort ist es für die Kamera zu eng.
 */
export const PUB: FloorPlan = {
  area: { minX: -4.16, maxX: 4.16, minZ: 0.02, maxZ: 4.65 },
  pillars: [
    stool(-2.829, 4.48),
    stool(-1.911, 4.48),
    stool(-0.719, 4.48),
    stool(0.739, 4.48),
    stool(1.796, 4.48),
    stool(2.8, 4.48),
    stool(-3.3, 3.65),
    stool(-2.65, 4.17),
    stool(3.3, 3.65),
    stool(2.65, 4.17),
    { x: -2.75, z: 3.55, r: TABLE_R },
    { x: 2.75, z: 3.55, r: TABLE_R },
    // Stammtisch
    { x: -3.2, z: 0.98, r: 0.31 }
  ],
  blocks: [
    // Bank
    { minX: -4.4, maxX: -2.085, minZ: -0.1, maxZ: 0.525 },
    // Vitrine mit dem Laden
    { minX: -4.5, maxX: -3.93, minZ: 1.72, maxZ: 2.88 },
    // Musikbox
    { minX: 1.745, maxX: 2.555, minZ: -0.1, maxZ: 0.5 }
  ]
};

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);
const distance = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Abstand zu einem eckigen Hindernis, negativ mittendrin. */
const toBlock = ({ minX, maxX, minZ, maxZ }: Block, { x, z }: Spot): number => {
  const [dx, dz] = [Math.max(minX - x, x - maxX), Math.max(minZ - z, z - maxZ)];
  return Math.max(dx, dz) <= 0 ? Math.max(dx, dz) : Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
};

/** Abstand eines Punkts von einer Strecke. */
const toLine = (at: Spot, from: Spot, to: Spot): number => {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const length = dx * dx + dz * dz;
  const t = length > 0 ? clamp(((at.x - from.x) * dx + (at.z - from.z) * dz) / length, 0, 1) : 0;
  return Math.hypot(at.x - from.x - dx * t, at.z - from.z - dz * t);
};

/** Läuft die Strecke durch ein Rechteck? */
const crosses = (from: Spot, to: Spot, { minX, maxX, minZ, maxZ }: Block): boolean => {
  let [enter, leave] = [0, 1];
  for (const [at, step, min, max] of [[from.x, to.x - from.x, minX, maxX], [from.z, to.z - from.z, minZ, maxZ]]) {
    if (Math.abs(step) < 1e-9) {
      if (at <= min || at >= max) return false;
      continue;
    }
    const [a, b] = [(min - at) / step, (max - at) / step];
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  return enter < leave;
};

/** Abstand vom Umfang einer Figur zum nächsten Hindernis. Negativ heißt, sie steckt darin. */
export const clearance = ({ area, pillars, blocks }: FloorPlan, at: Spot, body = BODY_R): number => {
  // Läuft bei der Wegsuche tausendfach, darum ohne Zwischenlisten.
  let near = Math.min(at.x - area.minX, area.maxX - at.x, at.z - area.minZ, area.maxZ - at.z);
  for (const pillar of pillars) near = Math.min(near, distance(pillar, at) - pillar.r);
  for (const block of blocks) near = Math.min(near, toBlock(block, at));
  return near - body;
};

/** Schiebt eine Figur aus Wänden und Hindernissen heraus. So gleitet sie an ihnen entlang, statt hängen zu bleiben. `null`, wenn sie eingeklemmt ist. */
export const slideOut = ({ area, pillars, blocks }: FloorPlan, at: Spot, body = BODY_R): Spot | null => {
  let { x, z } = at;
  // In Ecken schiebt ein Hindernis ins nächste, nach wenigen Runden ist Ruhe.
  for (let round = 0; round < 6; round += 1) {
    let moved = false;
    for (const pillar of pillars) {
      const far = Math.hypot(x - pillar.x, z - pillar.z);
      const want = pillar.r + body;
      if (far >= want - 1e-6) continue;
      const [nx, nz] = far > 1e-6 ? [(x - pillar.x) / far, (z - pillar.z) / far] : [0, -1];
      x = pillar.x + nx * want;
      z = pillar.z + nz * want;
      moved = true;
    }
    for (const block of blocks) {
      const far = toBlock(block, { x, z });
      if (far >= body - 1e-6) continue;
      if (far > 1e-6) {
        const [nx, nz] = [x - clamp(x, block.minX, block.maxX), z - clamp(z, block.minZ, block.maxZ)];
        x += (nx / far) * (body - far);
        z += (nz / far) * (body - far);
      } else {
        // Möbel stehen an der Scheibenwand, frei ist es nur davor.
        z = block.maxZ + body;
      }
      moved = true;
    }
    const inside = { x: clamp(x, area.minX + body, area.maxX - body), z: clamp(z, area.minZ + body, area.maxZ - body) };
    moved ||= inside.x !== x || inside.z !== z;
    ({ x, z } = inside);
    if (!moved) return { x, z };
  }
  return null;
};

/** Wie `slideOut`. Eingeklemmt, etwa zwischen Hocker und Theke, nimmt sie den nächsten Platz, auf den man passt. */
export const pushOut = (plan: FloorPlan, at: Spot, body = BODY_R): Spot => {
  const slid = slideOut(plan, at, body);
  if (slid) return slid;
  const { x, z } = at;
  for (let far = 0.05; far < 9; far += 0.05) {
    const steps = Math.ceil(far * 40);
    for (let i = 0; i < steps; i += 1) {
      const a = (i / steps) * 2 * Math.PI;
      const near = { x: x + Math.sin(a) * far, z: z + Math.cos(a) * far };
      if (clearance(plan, near, body) >= 0) return near;
    }
  }
  return { x, z };
};

/**
 * Bremst nur den Teil der Bewegung, der auf ein Hindernis zuläuft, und zwar umso mehr, je näher es ist.
 * So biegt eine Figur weich ab, statt anzustoßen und dann zur Seite zu rutschen. `rate` ist das erlaubte Tempo je Meter Abstand.
 */
export const ease = ({ area, pillars, blocks }: FloorPlan, { x, z }: Spot, by: Spot, rate: number, body = BODY_R): Spot => {
  let { x: vx, z: vz } = by;
  let share = 1;
  let isLast = false;
  const against = (nx: number, nz: number, gap: number): void => {
    const into = -(vx * nx + vz * nz);
    const most = Math.max(gap, 0) * rate;
    if (into <= most + 1e-9) return;
    if (isLast) {
      share = Math.min(share, most / into);
      return;
    }
    vx += nx * (into - most);
    vz += nz * (into - most);
  };
  // Zwischen zwei Hindernissen gilt nach drei Runden beides. In einer Klemme hilft das nicht, dann wird sie insgesamt langsamer.
  for (let round = 0; round < 4; round += 1) {
    isLast = round === 3;
    for (const pillar of pillars) {
      const [dx, dz] = [x - pillar.x, z - pillar.z];
      const far = Math.hypot(dx, dz);
      if (far > 1e-6 && far < pillar.r + body + 0.6) against(dx / far, dz / far, far - pillar.r - body);
    }
    for (const block of blocks) {
      const [dx, dz] = [x - clamp(x, block.minX, block.maxX), z - clamp(z, block.minZ, block.maxZ)];
      const far = Math.hypot(dx, dz);
      if (far > 1e-6 && far < body + 0.6) against(dx / far, dz / far, far - body);
    }
    against(1, 0, x - area.minX - body);
    against(-1, 0, area.maxX - body - x);
    against(0, 1, z - area.minZ - body);
    against(0, -1, area.maxZ - body - z);
  }
  return { x: vx * share, z: vz * share };
};

/** Lässt sich die Strecke gerade gehen? */
export const isStraight = (plan: FloorPlan, from: Spot, to: Spot, body = BODY_R): boolean => {
  const { area, pillars, blocks } = plan;
  // Der Boden ist ein Rechteck. Liegen beide Enden darin, liegt auch alles dazwischen darin.
  for (const { x, z } of [from, to]) if (x < area.minX || x > area.maxX || z < area.minZ || z > area.maxZ) return false;
  const free = body - 1e-6;
  return (
    pillars.every((pillar) => toLine(pillar, from, to) >= pillar.r + free) &&
    blocks.every((block) => {
      const { minX, maxX, minZ, maxZ } = block;
      // Der Umfang der Figur rundet die Ecken ab, deshalb zwei gestreckte Rechtecke und vier Kreise.
      if (crosses(from, to, { minX: minX - free, maxX: maxX + free, minZ, maxZ }) || crosses(from, to, { minX, maxX, minZ: minZ - free, maxZ: maxZ + free })) return false;
      return [minX, maxX].every((x) => [minZ, maxZ].every((z) => toLine({ x, z }, from, to) >= free));
    })
  );
};

/** Halde: gibt immer die Masche mit dem kürzesten Weg zuerst heraus. */
class Heap {
  private readonly items: { i: number; cost: number }[] = [];

  constructor(private readonly cost: Float64Array) {}

  push(i: number): void {
    const { items } = this;
    const item = { i, cost: this.cost[i] };
    let k = items.length;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (items[up].cost <= item.cost) break;
      items[k] = items[up];
      k = up;
    }
    items[k] = item;
  }

  /** −1, wenn nichts mehr da ist. */
  pop(): number {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (!top || !last) return -1;
    if (items.length === 0) return top.i;
    let k = 0;
    for (let down = 1; down < items.length; down = 2 * k + 1) {
      if (down + 1 < items.length && items[down + 1].cost < items[down].cost) down += 1;
      if (items[down].cost >= last.cost) break;
      items[k] = items[down];
      k = down;
    }
    items[k] = last;
    return top.i;
  }
}

/** Maschenweite für die Wegsuche. */
const CELL = 0.1;
/** Etwas mehr Abstand als nötig, damit der Weg nicht an den Hindernissen schrammt. */
const SPARE = 0.03;

/**
 * Weg von `from` nach `to` als Folge von Eckpunkten ohne den Start. Ist das Ziel verstellt, endet der Weg am nächsten freien Platz,
 * den man auch erreicht. Leer heißt, man steht schon da.
 */
export const findPath = (plan: FloorPlan, from: Spot, to: Spot, body = BODY_R): Spot[] => {
  const { area } = plan;
  const wide = body + SPARE;
  const start = pushOut(plan, from, body);
  if (clearance(plan, to, body) >= 0 && isStraight(plan, start, to, body)) return distance(start, to) < 0.02 ? [] : [to];

  const cols = Math.floor((area.maxX - area.minX) / CELL) + 1;
  const rows = Math.floor((area.maxZ - area.minZ) / CELL) + 1;
  const spot = (i: number): Spot => ({ x: area.minX + (i % cols) * CELL, z: area.minZ + Math.floor(i / cols) * CELL });
  const free = Uint8Array.from({ length: cols * rows }, (_, i) => (clearance(plan, spot(i), wide) >= 0 ? 1 : 0));
  const cost = new Float64Array(cols * rows).fill(Infinity);
  const came = new Int32Array(cols * rows).fill(-1);
  const done = new Uint8Array(cols * rows);
  const open = new Heap(cost);
  // Der Start liegt selten genau auf einer Masche. Alle nahen, die man gerade erreicht, sind Anfänge.
  for (let i = 0; i < free.length; i += 1) {
    if (!free[i] || distance(spot(i), start) > 0.45 || !isStraight(plan, start, spot(i), body)) continue;
    cost[i] = distance(spot(i), start);
    open.push(i);
  }
  let best = -1;
  let bestFar = distance(start, to);
  for (let i = open.pop(); i >= 0; i = open.pop()) {
    if (done[i]) continue;
    done[i] = 1;
    const far = distance(spot(i), to);
    if (far < bestFar - 1e-6) [best, bestFar] = [i, far];
    const [c, r] = [i % cols, Math.floor(i / cols)];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const [nc, nr] = [c + dc, r + dr];
        if ((dc === 0 && dr === 0) || nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const next = nr * cols + nc;
        // Schräg nur, wenn beide Nachbarn frei sind, sonst ginge der Weg durch eine Ecke.
        if (!free[next] || done[next] || (dc !== 0 && dr !== 0 && (!free[r * cols + nc] || !free[nr * cols + c]))) continue;
        const price = cost[i] + Math.hypot(dc, dr) * CELL;
        if (price >= cost[next]) continue;
        cost[next] = price;
        came[next] = i;
        open.push(next);
      }
    }
  }
  if (best < 0) return [];
  const steps: Spot[] = [];
  for (let i = best; i >= 0; i = came[i]) steps.unshift(spot(i));
  // Das letzte Stück bis genau zum Ziel, wenn dort Platz ist.
  const last = steps[steps.length - 1];
  if (clearance(plan, to, body) >= 0 && isStraight(plan, last, to, body)) steps.push(to);
  // Ecken weglassen, die man abkürzen kann.
  const path: Spot[] = [];
  let at = start;
  for (let i = 0; i < steps.length; ) {
    let k = steps.length - 1;
    while (k > i && !isStraight(plan, at, steps[k], body)) k -= 1;
    at = steps[k];
    path.push(at);
    i = k + 1;
  }
  return path;
};

/** Von `from` höchstens `far` Meter in eine Richtung, aber nicht weiter als bis zur Wand oder Theke. */
export const untilWall = ({ area }: FloorPlan, from: Spot, heading: number, far: number, body = BODY_R): Spot => {
  const [dx, dz] = [Math.sin(heading), Math.cos(heading)];
  const [minX, maxX, minZ, maxZ] = [area.minX + body, area.maxX - body, area.minZ + body, area.maxZ - body];
  // Die Kamera kommt näher an die Wand als eine Figur. Von dort geht es an der Wand entlang statt gar nicht.
  const along = (at: number, step: number, min: number, max: number): number =>
    step > 1e-6 && at < max ? (max - at) / step : step < -1e-6 && at > min ? (min - at) / step : Infinity;
  const way = Math.min(far, along(from.x, dx, minX, maxX), along(from.z, dz, minZ, maxZ));
  const go = Number.isFinite(way) ? way : 0;
  return { x: clamp(from.x + dx * go, minX, maxX), z: clamp(from.z + dz * go, minZ, maxZ) };
};
