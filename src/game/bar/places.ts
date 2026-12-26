import { FIGURES, type FigureId } from '../characters/figures';
import type { Spot } from './floor';

export type PlaceId = 'scheibe' | 'pokale' | 'orden' | 'tafel' | 'koffer' | 'spiegel' | 'musikbox' | 'tuer' | 'turnierplan' | 'pokal' | 'publikum' | 'ausgang' | 'strikeomat' | 'gewinne' | 'training' | 'bestenliste';
/** Alles, wohin man gehen kann. */
export type TargetId = PlaceId | FigureId;
/** Was gerade auf der Karte steht: ein Ziel, die Liste „Wohin?“ oder Kalles Einrichtung. */
export type CardId = TargetId | 'liste' | 'laden';

/** Ein Ort mit festem Standpunkt: `at` ist das Ding selbst, `sign` die Höhe seines Schilds. */
export interface BarPlace {
  id: PlaceId;
  at: { x: number; y: number; z: number };
  /** Halbe Größe des Dings zum Antippen. */
  r: number;
  sign: number;
  stand: Spot;
  /** Steht niedrig. Die Kamera rückt zur Seite, sonst verdeckt es der eigene Kopf. */
  low?: boolean;
}

/** Lage wie in `room.py` und `bar_teile.py`. Die Reihenfolge ist die der Liste „Wohin?“. */
export const BAR_PLACES: readonly BarPlace[] = [
  { id: 'scheibe', at: { x: 0, y: 1.73, z: 0 }, r: 0.32, sign: 2.16, stand: { x: 0, z: 2.57 } },
  { id: 'pokale', at: { x: -3.85, y: 1.96, z: 6.2 }, r: 0.24, sign: 1.72, stand: { x: -3.85, z: 4.34 } },
  { id: 'orden', at: { x: -4.4, y: 1.8, z: 3.78 }, r: 0.42, sign: 2.52, stand: { x: -3.62, z: 3.05 }, low: true },
  { id: 'tafel', at: { x: -3.85, y: 2.34, z: 6.2 }, r: 0.24, sign: 2.62, stand: { x: -3.3, z: 4.34 } },
  { id: 'koffer', at: { x: 2.82, y: 1.2, z: 3.58 }, r: 0.3, sign: 1.55, stand: { x: 2.85, z: 2.9 }, low: true },
  { id: 'spiegel', at: { x: 3.42, y: 1.4, z: 0.05 }, r: 0.4, sign: 2.2, stand: { x: 3.42, z: 1.15 }, low: true },
  { id: 'musikbox', at: { x: 2.15, y: 0.95, z: 0.45 }, r: 0.45, sign: 1.62, stand: { x: 2.15, z: 1.4 }, low: true },
  { id: 'tuer', at: { x: 4.4, y: 1.3, z: 0.92 }, r: 0.5, sign: 1.98, stand: { x: 3.5, z: 0.95 } }
];

/** Lage wie in `halle.py` und `halle_teile.py`. */
export const HALL_PLACES: readonly BarPlace[] = [
  { id: 'scheibe', at: { x: 0, y: 1.73, z: 0 }, r: 0.32, sign: 2.16, stand: { x: 0, z: 2.57 } },
  { id: 'turnierplan', at: { x: -2.1, y: 1.62, z: 0 }, r: 0.6, sign: 2.52, stand: { x: -1.6, z: 2.1 }, low: true },
  { id: 'pokal', at: { x: 1.75, y: 1.2, z: 3.35 }, r: 0.3, sign: 1.72, stand: { x: 1.1, z: 2.75 }, low: true },
  { id: 'publikum', at: { x: -0.9, y: 0.9, z: 5 }, r: 0.7, sign: 1.55, stand: { x: -0.9, z: 3.2 } },
  { id: 'ausgang', at: { x: -5, y: 1.2, z: 0 }, r: 0.55, sign: 2.6, stand: { x: -5, z: 1.1 } }
];

export const isPlace = (id: TargetId): id is PlaceId => !(id in FIGURES);

/** So nah am Standpunkt lässt sich etwas ohne weiteren Weg benutzen. */
const NEAR_M = 0.8;
/** So weit darf es neben der Blickrichtung liegen. */
const AHEAD = (70 * Math.PI) / 180;

/** Was man gerade vor sich hat: nah am Standpunkt und im Blick. */
export const inReach = <Id>(targets: readonly { id: Id; at: Spot; stand: Spot }[], self: Spot, yaw: number): Id | null => {
  let best: { id: Id; far: number } | null = null;
  for (const { id, at, stand } of targets) {
    const far = Math.hypot(stand.x - self.x, stand.z - self.z);
    if (far > NEAR_M || (best && far >= best.far)) continue;
    const off = Math.atan2(at.x - self.x, at.z - self.z) - yaw;
    if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) <= AHEAD) best = { id, far };
  }
  return best?.id ?? null;
};
