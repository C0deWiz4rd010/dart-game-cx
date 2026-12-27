import type { SiteId } from './sites';

/** Ausschnitt eines Lageplans in Metern. `tools/blender/plan.py` rendert genau diesen. */
export interface PlanView {
  /** Mitte des Bildes am Boden. */
  cx: number;
  cz: number;
  wide: number;
  /** Breite durch Höhe. */
  ratio: number;
}

/** So steil schaut man auf das Puppenhaus, 90 wäre genau von oben. */
export const PLAN_TILT = 56;

export const PLANS: Record<SiteId, PlanView> = {
  kneipe: { cx: 0, cz: 2.17, wide: 10.3, ratio: 1.28 },
  halle: { cx: 0, cz: 2.42, wide: 15.6, ratio: 1.48 },
  spielhalle: { cx: 0, cz: 1.52, wide: 11.4, ratio: 1.55 },
  palast: { cx: -1.65, cz: 5.1, wide: 21, ratio: 1.6 },
  hafen: { cx: 0, cz: 1.78, wide: 9.7, ratio: 1.32 }
};

const [UP, DOWN] = [Math.cos((PLAN_TILT * Math.PI) / 180), Math.sin((PLAN_TILT * Math.PI) / 180)];

/** Wo ein Punkt des Raums auf dem Bild liegt: 0 links oben, 1 rechts unten. */
export const onPlan = (site: SiteId, at: { x: number; y?: number; z: number }): { u: number; v: number } => {
  const { cx, cz, wide, ratio } = PLANS[site];
  return { u: 0.5 + (at.x - cx) / wide, v: 0.5 + ((at.z - cz) * DOWN - (at.y ?? 0) * UP) / (wide / ratio) };
};

/** Häuser auf dem Stadtplan. Das Festzelt sieht man schon, bevor man hineinkann. */
export type TownId = SiteId | 'zelt';

/** Der Stadtplan in eigenen Einheiten, `tools/blender/stadt.py` stellt die Häuser genau dorthin. */
export const TOWN = { wide: 12, ratio: 1.28, tilt: 48 };
/** `y` ist die Höhe des Schilds über dem Haus. */
export const TOWN_SPOTS: Record<TownId, { x: number; y: number; z: number }> = {
  kneipe: { x: -1.75, y: 0.7, z: 0.75 },
  spielhalle: { x: 0.95, y: 0.75, z: 1.35 },
  halle: { x: 2.75, y: 0.8, z: -1.75 },
  palast: { x: -2.6, y: 1.3, z: -2.9 },
  hafen: { x: 4.05, y: 0.6, z: 1.7 },
  zelt: { x: -3.7, y: 0.6, z: 3.25 }
};

const [ROOFS, STREETS] = [Math.cos((TOWN.tilt * Math.PI) / 180), Math.sin((TOWN.tilt * Math.PI) / 180)];
export const onTown = (id: TownId): { u: number; v: number } => {
  const { x, y, z } = TOWN_SPOTS[id];
  return { u: 0.5 + x / TOWN.wide, v: 0.5 + (z * STREETS - y * ROOFS) / (TOWN.wide / TOWN.ratio) };
};
