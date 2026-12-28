import type { Rng } from '../rules/rng';

/** Die acht Sorten im Getränkeautomaten, Reihenfolge wie `CANS` in tools/blender/dosen.py. */
export const CANS = ['zitrone', 'kirsche', 'bullwasser', 'minze', 'kola', 'apfel', 'donner', 'nachtflug'] as const;
export type CanId = (typeof CANS)[number];
export type Fridge = Partial<Record<CanId, number>>;

export const CAN_PRICE = 3;
/** So oft klemmt eine Dose. */
const STUCK = 0.35;
/** Den Nachtflug gibt es nur selten. */
const RARE = 0.05;
/** Nach einem kräftigen Klaps fällt manchmal gleich noch eine. */
const TWICE = 0.3;

export interface Draw {
  can: CanId;
  /** So viele Klapse braucht der Automat noch. 0 heißt: Sie liegt schon unten. */
  slaps: number;
  /** Fällt nach dem letzten Klaps mit heraus. */
  extra: CanId | null;
}

const common = CANS.filter((id) => id !== 'nachtflug');
const pick = (rng: Rng, have: Fridge): CanId => {
  if (rng.next() < RARE) return 'nachtflug';
  // Jede zweite Dose ist eine, die noch fehlt, sonst zöge sich die letzte Sorte ewig hin.
  const open = common.filter((id) => !have[id]);
  const from = open.length > 0 && rng.next() < 0.5 ? open : common;
  return from[Math.floor(rng.next() * from.length)];
};

/** Zieht eine Dose. Was herauskommt, steht mit dem Einwurf fest. */
export const drawCan = (rng: Rng, have: Fridge = {}): Draw => {
  const can = pick(rng, have);
  const isStuck = rng.next() < STUCK;
  const slaps = isStuck ? 1 + Math.floor(rng.next() * 3) : 0;
  return { can, slaps, extra: isStuck && rng.next() < TWICE ? pick(rng, have) : null };
};

export const putCans = (have: Fridge | undefined, { can, extra }: Draw): Fridge => {
  const next = { ...have, [can]: (have?.[can] ?? 0) + 1 };
  return extra ? { ...next, [extra]: (next[extra] ?? 0) + 1 } : next;
};

export const canKinds = (have: Fridge = {}): number => CANS.filter((id) => have[id]).length;

export const parseFridge = (value: unknown): Fridge => {
  if (typeof value !== 'object' || value === null) return {};
  const raw = value as Record<string, unknown>;
  return Object.fromEntries(CANS.flatMap((id) => {
    const count = raw[id];
    return typeof count === 'number' && Number.isFinite(count) && count >= 1 ? [[id, Math.min(Math.floor(count), 999)]] : [];
  }));
};
