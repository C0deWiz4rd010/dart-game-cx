import type { FigureId } from '../characters/figures';
import type { SaveV2 } from '../save/schema';
import type { MachineId } from './core';
import { HOUSE } from './purse';

type Purse = Pick<SaveV2, 'arcade'>;
const WHO: Record<string, FigureId> = { LOTTE: 'lotte', MIA: 'mia', REX: 'rex', HEINZ: 'heinz', KALLE: 'kalle', BRUNO: 'bruno', 'DR. FROST': 'selma' };
/** Geräte mit einer Bestenliste. */
export const RANKED = Object.keys(HOUSE) as MachineId[];

const houseOf = (id: MachineId): { who: FigureId; points: number }[] => (HOUSE[id] ?? []).map(([name, points]) => ({ who: WHO[name], points }));
const bestOf = (save: Purse, id: MachineId): number => save.arcade?.best[id] ?? 0;

/** Wen man mit diesem Ergebnis gerade überholt hat, den Besten zuerst. */
export const passed = (id: MachineId, before: number, now: number): FigureId[] => houseOf(id).filter(({ points }) => points > before && points <= now).map(({ who }) => who);

/** An so vielen Geräten steht man ganz oben. */
export const crowns = (save: Purse): number => RANKED.filter((id) => bestOf(save, id) >= (houseOf(id)[0]?.points ?? Infinity)).length;

/** Bestwert und der dritte Platz der Hausliste, der ihn erreichen muss. */
export const toThird = (save: Purse, id: MachineId): readonly [number, number] => [bestOf(save, id), houseOf(id)[2]?.points ?? 1];

/** Worüber jemand reden kann: Geräte, an denen man ihn überholt hat, und die, an denen er noch vorn liegt. */
export const rivalryOf = (save: Purse, who: string): { lost: MachineId[]; ahead: MachineId[] } => {
  const mine = RANKED.flatMap((id) => houseOf(id).filter((row) => row.who === who).map(({ points }) => ({ id, points })));
  return { lost: mine.filter(({ id, points }) => bestOf(save, id) >= points).map(({ id }) => id), ahead: mine.filter(({ id, points }) => bestOf(save, id) < points).map(({ id }) => id) };
};
