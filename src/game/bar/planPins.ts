/** Punkt auf dem Lageplan in Bildpunkten. */
export interface PlanPoint {
  x: number;
  y: number;
}

const ROUNDS = 240;
/** So stark zieht es eine Nadel zurück an ihren Platz. */
const PULL = 0.04;

/**
 * Rückt eng stehende Nadeln auseinander, bis zwischen ihren Mitten `gap` liegt, und hält sie im Bild. `edge` ist der halbe Durchmesser samt Rahmen.
 * Gleiche Eingabe ergibt immer dasselbe Bild. Auf zu kleiner Fläche bleibt es bei der besten Annäherung.
 */
export const spreadPins = (wanted: readonly PlanPoint[], size: { w: number; h: number }, gap: number, edge: number): PlanPoint[] => {
  const inside = (pin: PlanPoint): void => {
    pin.x = Math.min(Math.max(pin.x, edge), size.w - edge);
    pin.y = Math.min(Math.max(pin.y, edge), size.h - edge);
  };
  const pins = wanted.map(({ x, y }) => ({ x, y }));
  pins.forEach(inside);
  for (let round = 0; round < ROUNDS; round += 1) {
    // Die letzten Runden schieben nur noch, damit am Ende der Abstand stimmt.
    const pull = round < ROUNDS / 2 ? PULL : 0;
    let moved = false;
    pins.forEach((pin, i) => {
      pin.x += (wanted[i].x - pin.x) * pull;
      pin.y += (wanted[i].y - pin.y) * pull;
    });
    for (let i = 0; i < pins.length; i += 1) for (let k = i + 1; k < pins.length; k += 1) {
      const [a, b] = [pins[i], pins[k]];
      let [dx, dy] = [b.x - a.x, b.y - a.y];
      // Genau übereinander: jede in ihre eigene Richtung.
      if (Math.hypot(dx, dy) < 0.01) [dx, dy] = [Math.cos(i + k * 2.4), Math.sin(i + k * 2.4)];
      const far = Math.hypot(dx, dy);
      if (far >= gap) continue;
      moved = true;
      const push = (gap - far) / 2 / far;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
    }
    pins.forEach(inside);
    if (!moved && pull === 0) break;
  }
  return pins;
};
