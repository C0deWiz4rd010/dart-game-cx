// Sichtbare Flugbahn in Metern. Sie endet exakt am Trefferpunkt; Sekunden kommen nur innerhalb der Formel vor.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface FlightPath {
  from: Vec3;
  to: Vec3;
  startDelayMs: number;
  durationMs: number;
  /** Umweg über diesen Punkt, für die Pfeile aus der Klappe des Automaten. Dann zählt die Schwerkraft nicht. */
  via?: Vec3;
}

/** Etwas flacher als echte Schwerkraft, damit die Bahn im kurzen Flug lesbar bleibt. */
export const ARC_GRAVITY = 0.6 * 9.81;

const seconds = (path: FlightPath, elapsedMs: number): number =>
  Math.min(Math.max(elapsedMs - path.startDelayMs, 0), path.durationMs) / 1000;

export const positionAt = (path: FlightPath, elapsedMs: number, out: Vec3): Vec3 => {
  const total = path.durationMs / 1000;
  const t = seconds(path, elapsedMs);
  if (t >= total) {
    out.x = path.to.x;
    out.y = path.to.y;
    out.z = path.to.z;
    return out;
  }
  const k = t / total;
  if (path.via) {
    const { from, via, to } = path;
    const [a, b, c] = [(1 - k) ** 2, 2 * k * (1 - k), k * k];
    out.x = a * from.x + b * via.x + c * to.x;
    out.y = a * from.y + b * via.y + c * to.y;
    out.z = a * from.z + b * via.z + c * to.z;
    return out;
  }
  out.x = path.from.x + (path.to.x - path.from.x) * k;
  out.y = path.from.y + (path.to.y - path.from.y) * k + 0.5 * ARC_GRAVITY * t * (total - t);
  out.z = path.from.z + (path.to.z - path.from.z) * k;
  return out;
};

export const velocityAt = (path: FlightPath, elapsedMs: number, out: Vec3): Vec3 => {
  const total = path.durationMs / 1000;
  const t = seconds(path, elapsedMs);
  if (path.via) {
    const { from, via, to } = path;
    const [a, b] = [(2 * (1 - t / total)) / total, (2 * (t / total)) / total];
    out.x = a * (via.x - from.x) + b * (to.x - via.x);
    out.y = a * (via.y - from.y) + b * (to.y - via.y);
    out.z = a * (via.z - from.z) + b * (to.z - via.z);
    return out;
  }
  out.x = (path.to.x - path.from.x) / total;
  out.y = (path.to.y - path.from.y) / total + 0.5 * ARC_GRAVITY * (total - 2 * t);
  out.z = (path.to.z - path.from.z) / total;
  return out;
};
