import type { Spot } from './floor';

/** Wo Leute an der Scheibe stehen. `tests/decor.test.ts` prüft, dass dort immer Platz ist. */
export const BOARD: Spot = { x: 0, z: 0 };
/** Vor einem Match: man selbst an der Wurflinie, der Gegner rechts davor, wo ihn auch ein hochkant gehaltenes Handy zeigt. */
export const DUEL: { self: Spot; rival: Spot } = { self: { x: 0, z: 2.57 }, rival: { x: 0.72, z: 1.5 } };
/** Zwei Gäste spielen. Jeder wartet auf der Seite, von der er kommt, so kreuzen sich die Wege nicht. */
export const GAME: { oche: Spot; fetch: Spot; wait: readonly [Spot, Spot] } = { oche: { x: 0, z: 2.55 }, fetch: { x: 0, z: 0.8 }, wait: [{ x: 1.02, z: 2.8 }, { x: -1.05, z: 2.8 }] };
