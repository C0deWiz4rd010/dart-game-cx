// Wurfparabel im echten Maßstab. Abwurfhöhe = Höhe des Bulls. Sekunden und Meter nur innerhalb dieser Datei.

/** Von der Hand bis zur Sisalscheibe. Am Automaten steht man etwas weiter weg. */
const DISTANCE_M = 2;
const G = 9.81;

/** Flacher Abwurfwinkel, der die Zielhöhe genau trifft. `null`, wenn der Dart dafür zu langsam ist. */
export const solveAngle = (speedMs: number, targetYmm: number, distanceM = DISTANCE_M): number | null => {
  const v2 = speedMs * speedMs;
  const k = (G * distanceM * distanceM) / (2 * v2);
  const root = distanceM * distanceM - 4 * k * (k + targetYmm / 1000);
  return root < 0 ? null : Math.atan((distanceM - Math.sqrt(root)) / (2 * k));
};

export const landingY = (speedMs: number, angle: number, distanceM = DISTANCE_M): number => {
  const vx = speedMs * Math.cos(angle);
  return 1000 * (distanceM * Math.tan(angle) - (G * distanceM * distanceM) / (2 * vx * vx));
};

export const flightMs = (speedMs: number, angle: number, distanceM = DISTANCE_M): number => (1000 * distanceM) / (speedMs * Math.cos(angle));
