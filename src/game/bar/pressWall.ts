import type { BarPlace } from './places';

/** Kalles Pressewand an der rechten Wand, über den alten Bildern. `sheet` ist die Fläche für Zeitungen und Fotos in Metern. */
export const PRESS = { at: { x: 4.3, y: 1.79, z: 4.08 }, sheet: { w: 1.4, h: 0.85 } };

/** Gibt es erst, wenn etwas an der Wand hängt. */
export const PRESS_PLACE: BarPlace = { id: 'presse', at: { x: PRESS.at.x, y: PRESS.at.y, z: PRESS.at.z }, r: 0.5, sign: 2.5, stand: { x: 3.62, z: 3.0 } };
