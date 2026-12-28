import type { SiteId } from './sites';

/** Ein versteckter Bierdeckel. Kennung aus `album/coasters.ts`, `y` ist die Höhe der Fläche, auf der er liegt. */
export interface Find {
  id: string;
  site: SiteId;
  at: { x: number; y: number; z: number };
  /** Drehung in Grad. */
  turn: number;
}

/** So nah muss man kommen, um ihn einzustecken. */
export const PICK_M = 0.55;
/** Erst aus dieser Nähe blitzt er auf. */
export const GLINT_M = 2.2;

const find = (id: string, site: SiteId, x: number, y: number, z: number, turn: number): Find => ({ id, site, at: { x, y, z }, turn });

/** Die Höhen sind an den gebauten Räumen gemessen. */
export const FINDS: readonly Find[] = [
  find('theke', 'kneipe', 0.28, 1.121, 4.78, 20),
  find('koffer', 'kneipe', 2.5, 1.091, 3.38, -35),
  find('musikbox', 'kneipe', 2.78, 0, 0.3, 70),
  find('spiegel', 'kneipe', 3.35, 0, 0.3, 12),
  find('fass', 'kneipe', -3.08, 0.736, 1.13, -18),
  find('buehne', 'halle', 0.35, 0, 0.38, 25),
  find('pult', 'halle', 4.87, 0, 2.8, -40),
  find('tribuene', 'halle', -2.9, 0, 3.48, 8),
  find('vorhang', 'halle', 3.9, 0.486, 0.32, 30),
  find('ausgang', 'halle', -6.3, 0.991, 0.62, -12),
  find('flipper', 'spielhalle', 0.3, 0.815, 3.62, 14),
  find('greifer', 'spielhalle', -3.9, 0, 2.55, -25),
  find('rennsitz', 'spielhalle', 2.98, 0.121, 1.6, 40),
  find('wechsler', 'spielhalle', 4.55, 0, 2.35, -8),
  find('hockey', 'spielhalle', 2.46, 0.821, 2.86, 33),
  find('anker', 'hafen', 2.14, 0, 0.36, -15),
  find('moewe', 'hafen', 1.86, 1.026, 2.84, 28)
];
