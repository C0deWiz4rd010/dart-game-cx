import { practiceOf, type Practice } from '../ai/practice';
import { rivalById } from '../ai/roster';
import type { MatchFormat } from '../flow/modeEngine';
import type { CareerState } from '../save/schema';
import type { Legs } from './cup';
import { isOpponent, type Opponent } from './ladder';
import { seasonFormat, seasonOpponent, type Division } from './season';

/** So oft muss es in der Liga knapp gewesen sein, bis jemand eine Serie will. Nach der ersten Serie seltener, sonst wäre dauernd Duell. */
export const CLOSE = { first: 2, later: 3 } as const;
/** Drei Abende, wer zwei gewinnt, hat die Serie. */
export const TO_WIN = 2;
/** So viele Matches trägt oder steht ein verlorener Einsatz. */
export const PAWN_MATCHES = 5;
export const STAKE_COINS = 100;
const FEUD_FAME = { won: 3, lost: 1 } as const;

export const STAKES = ['muenzen', 'trikot', 'tafel'] as const;
export type Stake = (typeof STAKES)[number];

export interface Duel {
  id: string;
  seed: number;
  /** Klasse beim Annehmen. Ein Aufstieg dazwischen macht den Rivalen nicht stärker. */
  division: Division;
  stake: Stake;
  won: number;
  lost: number;
  /** Heute ist Duellabend. Nach jedem Abend liegt ein anderes Match oder ein neuer Tag dazwischen. */
  due: boolean;
}

/** Ein eingelöster Einsatz: das Trikot in den Farben des anderen oder der Satz an der Tafel. */
export interface Pawn {
  id: string;
  kind: 'trikot' | 'tafel';
  /** Du hast verloren. */
  mine: boolean;
  seed: number;
  left: number;
}

export interface FeudState {
  /** Knappe Ligaspiele je Gegner seit der letzten Herausforderung. */
  close: Record<string, number>;
  /** Wer gerade fragt. */
  ask?: string;
  duel?: Duel;
  pawn?: Pawn;
  /** Gewonnene und verlorene Serien je Gegner. */
  series: Record<string, [won: number, lost: number]>;
}

type Holder = Pick<CareerState, 'feud'>;
export const feudOf = ({ feud }: Holder): FeudState => feud ?? { close: {}, series: {} };

const isClose = ([own, other]: Legs): boolean => Math.abs(own - other) === 1 && Math.min(own, other) > 0;

/** Nach einem Ligaspiel. Wer oft genug knapp dran war, fragt, sobald niemand sonst fragt und keine Serie läuft. */
export const withClose = (career: CareerState, id: string, legs: Legs): CareerState => {
  const feud = feudOf(career);
  const needed = Object.keys(feud.series).length === 0 ? CLOSE.first : CLOSE.later;
  const close = isClose(legs) ? { ...feud.close, [id]: (feud.close[id] ?? 0) + 1 } : feud.close;
  // Gefragt wird nur direkt nach dem eigenen Match, sonst käme es aus heiterem Himmel.
  if (feud.ask || feud.duel || !isClose(legs) || close[id] < needed) return close === feud.close ? career : { ...career, feud: { ...feud, close } };
  const { [id]: _, ...rest } = close;
  return { ...career, feud: { ...feud, close: rest, ask: id } };
};

/** Ein anderes Match liegt dazwischen: Der nächste Abend ist frei, und ein verlorener Einsatz ist bald abgetragen. */
export const passed = (career: CareerState): CareerState => {
  const { feud } = career;
  if (!feud || (!feud.pawn && (!feud.duel || feud.duel.due))) return career;
  const { pawn, ...rest } = feud;
  return { ...career, feud: { ...rest, ...(feud.duel && { duel: { ...feud.duel, due: true } }), ...(pawn && pawn.left > 1 && { pawn: { ...pawn, left: pawn.left - 1 } }) } };
};

/** Ein neuer Tag zählt wie ein Match dazwischen, der Einsatz bleibt aber. */
export const nextEvening = <T extends Holder>(career: T): T => (career.feud?.duel && !career.feud.duel.due ? { ...career, feud: { ...career.feud, duel: { ...career.feud.duel, due: true } } } : career);

/** Was der Rivale von sich aus vorschlägt. Fehlen dir die Münzen, fällt ihm etwas anderes ein. */
export const offeredStake = ({ feud, seedCounter }: CareerState, coins: number): Stake => {
  const favourite = STAKES[((feud?.ask ?? '').length + seedCounter) % STAKES.length];
  return favourite === 'muenzen' && coins < STAKE_COINS ? 'tafel' : favourite;
};

export const decline = (career: CareerState): CareerState => {
  const { ask: _, ...feud } = feudOf(career);
  return { ...career, feud };
};

/** Angenommen. Um Münzen legen beide gleich etwas auf den Tisch. `null`, wenn das Geld nicht reicht oder niemand fragt. */
export const acceptDuel = (career: CareerState, coins: number, stake: Stake): { career: CareerState; coins: number } | null => {
  const { ask, ...feud } = feudOf(career);
  if (!ask || feud.duel || (stake === 'muenzen' && coins < STAKE_COINS)) return null;
  const { seedCounter, season } = career;
  return {
    career: { ...career, seedCounter: seedCounter + 1, feud: { ...feud, duel: { id: ask, seed: seedCounter, division: season?.division ?? 0, stake, won: 0, lost: 0, due: true } } },
    coins: coins - (stake === 'muenzen' ? STAKE_COINS : 0)
  };
};

const PREFIX = 'rivale:';
export const isFeudId = (matchId: string): boolean => matchId.startsWith(PREFIX);

export interface FeudMatch {
  id: string;
  kind: 'feud';
  opponent: Opponent;
  format: MatchFormat;
  /** Das hat er seit dem letzten Mal geübt. */
  practice: Practice;
}

export const feudRival = (duel: Pick<Duel, 'id' | 'division'>): Opponent => seasonOpponent({ division: duel.division, grown: 0 }, duel.id);
export const eveningOf = ({ won, lost }: Pick<Duel, 'won' | 'lost'>): number => won + lost;

/** Der Duellabend, `null` ohne Serie oder solange der nächste noch nicht dran ist. */
export const feudMatch = ({ feud }: Holder): FeudMatch | null => {
  const duel = feud?.duel;
  if (!duel?.due) return null;
  const opponent = feudRival(duel);
  const evening = eveningOf(duel);
  return { id: `${PREFIX}${duel.seed}:${evening}`, kind: 'feud', opponent, format: seasonFormat({ division: duel.division, no: 0 }), practice: practiceOf(rivalById(opponent.baseId).traits, evening) };
};

export interface FeudResult {
  id: string;
  evening: number;
  won: number;
  lost: number;
  /** Die Serie ist entschieden. */
  end: { won: boolean; stake: Stake; coins: number; fame: number } | null;
}

export const withEvening = (career: CareerState, isWon: boolean): { career: CareerState; result: FeudResult } | null => {
  const { duel, ...feud } = feudOf(career);
  if (!duel) return null;
  const [won, lost] = [duel.won + (isWon ? 1 : 0), duel.lost + (isWon ? 0 : 1)];
  const { id, stake, seed } = duel;
  const base = { id, evening: eveningOf(duel), won, lost };
  if (Math.max(won, lost) < TO_WIN) return { career: { ...career, feud: { ...feud, duel: { ...duel, won, lost, due: false } } }, result: { ...base, end: null } };
  const [up, down] = feud.series[id] ?? [0, 0];
  const fame = FEUD_FAME[isWon ? 'won' : 'lost'];
  const pawn: Pawn | undefined = stake === 'muenzen' ? feud.pawn : { id, kind: stake, mine: !isWon, seed, left: PAWN_MATCHES };
  const { season } = career;
  return {
    career: { ...career, ...(season && { season: { ...season, fame: season.fame + fame } }), feud: { ...feud, ...(pawn && { pawn }), series: { ...feud.series, [id]: isWon ? [up + 1, down] : [up, down + 1] } } },
    result: { ...base, end: { won: isWon, stake, coins: isWon && stake === 'muenzen' ? 2 * STAKE_COINS : 0, fame: season ? fame : 0 } }
  };
};

// --- Lesen -------------------------------------------------------------------

export const parseFeud = (value: unknown, count: (value: unknown) => number): FeudState | undefined => {
  const asObject = (entry: unknown): Record<string, unknown> => (typeof entry === 'object' && entry !== null && !Array.isArray(entry) ? (entry as Record<string, unknown>) : {});
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = asObject(value);
  const [duel, pawn] = [asObject(raw.duel), asObject(raw.pawn)];
  const isId = (id: unknown): id is string => typeof id === 'string' && isOpponent(id);
  const known = (entries: unknown): [string, unknown][] => Object.entries(asObject(entries)).filter(([id]) => isId(id));
  const [won, lost, left] = [count(duel.won), count(duel.lost), count(pawn.left)];
  return {
    close: Object.fromEntries(known(raw.close).map(([id, n]) => [id, count(n)])),
    series: Object.fromEntries(known(raw.series).map(([id, pair]) => [id, Array.isArray(pair) ? [count(pair[0]), count(pair[1])] : [0, 0]])),
    ...(isId(raw.ask) && { ask: raw.ask }),
    ...(isId(duel.id) && STAKES.includes(duel.stake as Stake) && Math.max(won, lost) < TO_WIN && {
      duel: { id: duel.id, seed: count(duel.seed), division: Math.min(count(duel.division), 2) as Division, stake: duel.stake as Stake, won, lost, due: duel.due !== false }
    }),
    ...(isId(pawn.id) && (pawn.kind === 'trikot' || pawn.kind === 'tafel') && left > 0 && { pawn: { id: pawn.id, kind: pawn.kind, mine: pawn.mine === true, seed: count(pawn.seed), left: Math.min(left, PAWN_MATCHES) } })
  };
};
