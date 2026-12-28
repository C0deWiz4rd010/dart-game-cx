/** Bilder des Rennens. Blender rendert sie nach dieser Liste (`tools/blender/rennen.py`), das Spiel liest sie hier wieder ab. */
type Cell = readonly [w: number, h: number, metres: number];
const CELLS = {
  // Der eigene Wagen: geradeaus, zwei Stufen Einschlag, dann der Dreher. Rechts ist gespiegelt.
  own0: [60, 52, 2.5], own1: [64, 53, 2.67], own2: [70, 54, 2.92], own45: [102, 56, 4.25], own90: [108, 48, 4.5], own135: [102, 56, 4.25], own180: [60, 52, 2.5],
  kugel: [68, 58, 2.1], kugel2: [68, 58, 2.1], taxi: [68, 64, 2.1], bulli: [70, 88, 2.2], bulli2: [70, 88, 2.2], laster: [84, 122, 2.7], sport: [70, 44, 2.2],
  laterne: [56, 128, 3.6], neon: [66, 116, 4.2], kneipe: [150, 104, 9], palme: [92, 128, 5.4], haus: [128, 226, 8.4],
  kran: [144, 226, 11], kisten: [128, 96, 7.4], boje: [44, 66, 1.9], fisch: [100, 84, 4.6],
  tanne: [76, 118, 4], fels: [76, 50, 4], huette: [136, 100, 8], kuh: [72, 50, 2.7], pfeil: [54, 50, 2.3],
  kanister: [40, 42, 1.5], tor: [256, 116, 17.6],
  fernStadt: [512, 84, 512], fernHafen: [512, 84, 512], fernBerge: [512, 84, 512]
} as const satisfies Record<string, Cell>;
export type CellId = keyof typeof CELLS;

export interface Shot {
  x: number;
  y: number;
  w: number;
  h: number;
  /** So viele Meter sind im Bild. */
  metres: number;
}
export const SHEET_W = 640;

/** Regalböden: hohe Bilder zuerst, dann von links nach rechts. */
const shelves = (): { cells: Record<CellId, Shot>; high: number } => {
  const cells = {} as Record<CellId, Shot>;
  let [x, y, high] = [0, 0, 0];
  for (const id of (Object.keys(CELLS) as CellId[]).sort((a, b) => CELLS[b][1] - CELLS[a][1])) {
    const [w, h, metres] = CELLS[id];
    if (x + w > SHEET_W) [x, y, high] = [0, y + high, 0];
    cells[id] = { x, y, w, h, metres };
    x += w;
    high = Math.max(high, h);
  }
  return { cells, high: y + high };
};
export const { cells: SHOTS, high: SHEET_H } = shelves();
