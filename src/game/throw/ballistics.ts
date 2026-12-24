// Wurfparabel im echten Maßstab. Abwurfhöhe = Höhe des Bulls. Sekunden und Meter nur innerhalb dieser Datei.

const DISTANCE_M = 2;
const G = 9.81;

/** Flacher Abwurfwinkel, der die Zielhöhe genau trifft. `null`, wenn der Dart dafür zu langsam ist. */
export const solveAngle = (speedMs: number, targetYmm: number): number | null => {
  const v2 = speedMs * speedMs;
  const k = (G * DISTANCE_M * DISTANCE_M) / (2 * v2);
  const root = DISTANCE_M * DISTANCE_M - 4 * k * (k + targetYmm / 1000);
  return root < 0 ? null : Math.atan((DISTANCE_M - Math.sqrt(root)) / (2 * k));
};

export const landingY = (speedMs: number, angle: number): number => {
  const vx = speedMs * Math.cos(angle);
  return 1000 * (DISTANCE_M * Math.tan(angle) - (G * DISTANCE_M * DISTANCE_M) / (2 * vx * vx));
};

export const flightMs = (speedMs: number, angle: number): number => (1000 * DISTANCE_M) / (speedMs * Math.cos(angle));
