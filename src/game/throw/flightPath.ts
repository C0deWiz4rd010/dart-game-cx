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
  out.x = path.from.x + (path.to.x - path.from.x) * k;
  out.y = path.from.y + (path.to.y - path.from.y) * k + 0.5 * ARC_GRAVITY * t * (total - t);
  out.z = path.from.z + (path.to.z - path.from.z) * k;
  return out;
};

export const velocityAt = (path: FlightPath, elapsedMs: number, out: Vec3): Vec3 => {
  const total = path.durationMs / 1000;
  const t = seconds(path, elapsedMs);
  out.x = (path.to.x - path.from.x) / total;
  out.y = (path.to.y - path.from.y) / total + 0.5 * ARC_GRAVITY * (total - 2 * t);
  out.z = (path.to.z - path.from.z) / total;
  return out;
};
