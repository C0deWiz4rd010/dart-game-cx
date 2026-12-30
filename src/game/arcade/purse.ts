import type { SaveV2 } from '../save/schema';
import type { MachineId } from './core';
import type { HockeyFoe } from './hockey';
import { parseGhost } from './rennen';
import { HOCKEY_RIVALS } from './hockeyRivals';
import { parseShelf, type PlushId, type Shelf } from './plush';
import { parseFridge, type Fridge } from './vending';
import { loud } from '../../i18n/lang';
import { namesText } from '../../ui/texts/names';

/** Marken, Lose und Rekorde der Spielhalle. Die Geräte zahlen nie Münzen aus, sonst wäre Dart Nebensache. */
export interface ArcadeState {
  tokens: number;
  /** Tag, für den `free` und `won` gelten. */
  day: string;
  /** Heute schon verbrauchte Freispiele. */
  free: number;
  /** Heute schon gewonnene Lose. */
  won: number;
  tickets: number;
  best: Partial<Record<MachineId, number>>;
  plays: number;
  /** Plüschtiere aus dem Greifautomaten, mit Anzahl. */
  plush?: Shelf;
  /** Dosen aus dem Getränkeautomaten, mit Anzahl. */
  cans?: Fridge;
  /** Fehlgriffe hintereinander. Ab dem dritten stellt Lotte den Greifer nach. */
  misses?: number;
  /** Lufthockey: gegen wen es zuletzt ging und wie viele der Reihe nach schon geschlagen sind. */
  hockey?: { foe: HockeyFoe; beaten: number };
  /** Rennsitz: Weg der besten Fahrt, sie fährt als Geist mit. */
  ghost?: number[];
  /** „Ping“ zuletzt zu zweit gespielt. */
  pair?: true;
  /** Die Plane über der NACHTSCHICHT ist weg. */
  night?: true;
  /** Leichter Modus für alle Geräte. */
  easy?: true;
}

export const FREE_PER_DAY = 3;
export const TICKETS_PER_DAY = 40;
/** Der Wechsler gibt nur ganze Rollen heraus. */
export const ROLL = { tokens: 5, coins: 30 } as const;

/** Ab diesen Punkten gibt es mehr Lose. Mit den Testspielern gemessen: Übung, gut, sehr gut. */
export const MARKS: Partial<Record<MachineId, readonly [number, number, number]>> = {
  weltraum: [5000, 12000, 25000],
  keksklau: [6000, 12000, 24000],
  faust: [6000, 16000, 40000],
  block: [2500, 12000, 60000],
  greifer: [1000, 4000, 7000],
  hockey: [1000, 3000, 7000],
  ping: [1500, 4500, 14_000],
  rennen: [6000, 14000, 23000],
  flipper: [500_000, 1_200_000, 3_000_000]
};
const TICKETS = [1, 3, 5, 8] as const;

type RankedId = 'heinz' | 'mia' | 'kalle' | 'bruno' | 'selma' | 'rex' | 'lotte';
/** Wer in der Halle die Bestenlisten anführt. */
export const HOUSE: Partial<Record<MachineId, readonly (readonly [RankedId, number])[]>> = {
  weltraum: [['lotte', 32000], ['mia', 21000], ['rex', 13500], ['heinz', 4200]],
  keksklau: [['mia', 28000], ['lotte', 19500], ['kalle', 11000], ['bruno', 3800]],
  faust: [['bruno', 52000], ['lotte', 27000], ['rex', 15500], ['heinz', 2900]],
  block: [['selma', 88000], ['lotte', 41000], ['mia', 16000], ['kalle', 3100]],
  hockey: [['lotte', 13500], ['selma', 9600], ['mia', 6200], ['heinz', 700]],
  ping: [['mia', 19200], ['lotte', 14600], ['kalle', 4200], ['heinz', 1300]],
  rennen: [['rex', 27400], ['lotte', 23800], ['mia', 15200], ['heinz', 4100]],
  greifer: [['lotte', 12500], ['mia', 8000], ['kalle', 4500], ['rex', 1000]],
  flipper: [['lotte', 2_604_800], ['rex', 1_048_520], ['mia', 640_300], ['kalle', 212_900]]
};

const EMPTY: ArcadeState = { tokens: 0, day: '', free: 0, won: 0, tickets: 0, best: {}, plays: 0 };

/** Stand von heute. Freispiele und Tagesgrenze beginnen jeden Tag neu. */
export const arcadeOf = (save: Pick<SaveV2, 'arcade'>, day: string): ArcadeState => {
  const held = save.arcade ?? EMPTY;
  return held.day === day ? held : { ...held, day, free: 0, won: 0 };
};

export const freeLeft = ({ free }: ArcadeState): number => Math.max(FREE_PER_DAY - free, 0);
export const canPlay = (state: ArcadeState): boolean => freeLeft(state) > 0 || state.tokens > 0;

/** Wirft eine Marke ein, zuerst die geschenkten. `null`, wenn keine da ist. */
export const insert = (state: ArcadeState): ArcadeState | null => {
  if (freeLeft(state) > 0) return { ...state, free: state.free + 1, plays: state.plays + 1 };
  return state.tokens > 0 ? { ...state, tokens: state.tokens - 1, plays: state.plays + 1 } : null;
};

/** Kauft eine Rolle Marken. `false`, wenn die Münzen nicht reichen. */
export const buyRoll = (save: Pick<SaveV2, 'arcade' | 'wallet'>, day: string): boolean => {
  if (save.wallet.coins < ROLL.coins) return false;
  const state = arcadeOf(save, day);
  save.wallet.coins -= ROLL.coins;
  save.arcade = { ...state, tokens: state.tokens + ROLL.tokens };
  return true;
};

export const ticketsFor = (id: MachineId, score: number): number => (score <= 0 ? 0 : TICKETS[(MARKS[id] ?? []).filter((mark) => score >= mark).length]);

export interface Booked {
  state: ArcadeState;
  tickets: number;
  isBest: boolean;
}

/** Nach einem Spiel. Im leichten Modus zählt der Rekord nicht, Lose gibt es trotzdem. */
export const bookPlay = (state: ArcadeState, id: MachineId, score: number, easy = false): Booked => {
  const tickets = Math.min(ticketsFor(id, score), Math.max(TICKETS_PER_DAY - state.won, 0));
  const isBest = !easy && score > (state.best[id] ?? 0);
  return { state: { ...state, tickets: state.tickets + tickets, won: state.won + tickets, best: isBest ? { ...state.best, [id]: score } : state.best }, tickets, isBest };
};

/** Ein Griff ist vorbei: Das Tier kommt sofort ins Regal, auch wenn man danach aufhört. */
export const bookGrab = (state: ArcadeState, toy: PlushId | null): ArcadeState => (toy ? { ...state, misses: 0, plush: { ...state.plush, [toy]: (state.plush?.[toy] ?? 0) + 1 } } : { ...state, misses: (state.misses ?? 0) + 1 });

/** Ein Sieg am Lufthockeytisch. Wer die stärkste freie Person schlägt, spielt als Nächstes gegen die folgende. */
export const bookHockey = (state: ArcadeState, foe: HockeyFoe): ArcadeState => {
  const { beaten } = state.hockey ?? { beaten: 0 };
  if (foe === 'duo' || HOCKEY_RIVALS.indexOf(foe) !== beaten) return state;
  return { ...state, hockey: { foe: HOCKEY_RIVALS[beaten + 1] ?? foe, beaten: beaten + 1 } };
};

const parseHockey = (value: unknown): ArcadeState['hockey'] => {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const beaten = whole(raw.beaten, HOCKEY_RIVALS.length);
  const foe = [...HOCKEY_RIVALS.slice(0, beaten + 1), 'duo' as const].find((id) => id === raw.foe);
  return { foe: foe ?? 'heinz', beaten };
};

export interface Place {
  name: string;
  points: number;
  own: boolean;
}
/** Bestenliste eines Geräts, Platz 1 zuerst. Bei Gleichstand steht der eigene Name vorn. */
export const ranking = (id: MachineId, name: string, best: number | undefined): Place[] =>
  [...(HOUSE[id] ?? []).map(([who, points]) => ({ name: loud(namesText[who]), points, own: false })), { name: loud(name), points: best ?? 0, own: true }].sort((a, b) => b.points - a.points || Number(b.own) - Number(a.own));

const whole = (value: unknown, max: number): number => (typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.round(value), 0), max) : 0);
const IDS: readonly MachineId[] = ['weltraum', 'keksklau', 'faust', 'block', 'flipper', 'greifer', 'rennen', 'hockey', 'ping'];

/** Liest den Stand aus einer Datei. Unsinn wird zu null. */
export const parseArcade = (value: unknown): ArcadeState | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const shelf = parseShelf(raw.plush);
  const cans = parseFridge(raw.cans);
  const hockey = parseHockey(raw.hockey);
  const ghost = parseGhost(raw.ghost);
  const best = (typeof raw.best === 'object' && raw.best !== null ? raw.best : {}) as Record<string, unknown>;
  return {
    tokens: whole(raw.tokens, 9999),
    day: typeof raw.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.day) ? raw.day : '',
    free: whole(raw.free, FREE_PER_DAY),
    won: whole(raw.won, TICKETS_PER_DAY),
    tickets: whole(raw.tickets, 99999),
    best: Object.fromEntries(IDS.flatMap((id) => (whole(best[id], 1e9) > 0 ? [[id, whole(best[id], 1e9)]] : []))),
    plays: whole(raw.plays, 1e6),
    ...(Object.keys(shelf).length > 0 && { plush: shelf }),
    ...(Object.keys(cans).length > 0 && { cans }),
    ...(whole(raw.misses, 99) > 0 && { misses: whole(raw.misses, 99) }),
    ...(hockey && { hockey }),
    ...(ghost && { ghost: [...ghost] }),
    ...(raw.pair === true && { pair: true as const }),
    ...(raw.easy === true && { easy: true as const }),
    ...(raw.night === true && { night: true as const })
  };
};
