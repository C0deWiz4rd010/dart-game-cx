import { SEGMENTS } from '../../rules/board';
import { createRng, hashInts } from '../../rules/rng';
import type { ModeEngine } from '../modeEngine';
import { fieldOf, wedge } from './lights';
import { newTally, openTally, roundOf, tallyDart, type Tally } from './rounds';

export const BOSS_ROUNDS = 8;
/** So viel zählt das Leuchtfeld. */
export const BOSS_TIMES = 4;
/** Bei „Stromausfall“ ist das Licht nur so lange zu sehen. */
export const BOSS_GLIMPSE_MS = 1400;

/** Stromausfall, vertauschte Lampen und Zeitdruck. Sie gelten in ihrer Runde für beide. */
export const BOSS_TRICKS = ['dark', 'swap', 'rush'] as const;
export type BossTrick = (typeof BOSS_TRICKS)[number];
export type BossStage = 1 | 2 | 3;

/** Zeit je Dart unter Zeitdruck. */
const RUSH_MS: Record<BossStage, number> = { 1: 9000, 2: 7500, 3: 6000 };
/** Kleine Zahlen lohnen auch vierfach nicht. */
const TARGETS = SEGMENTS.filter((n) => n >= 9);

export interface BossState extends Tally {
  seed: number;
  stage: BossStage;
  /** Wer gerade wirft, denn beim Ablauf der Zeit sagt es niemand dazu. */
  turn: number;
  /** So lange zielt dieser Spieler in seiner Aufnahme schon. */
  seenMs: number;
  /** Zugaben aus Talenten in ms. Fehlen in älteren Ständen. */
  extraMs?: number;
  glimpseMs?: number;
}

const glimpse = ({ glimpseMs }: BossState): number => glimpseMs ?? BOSS_GLIMPSE_MS;

const shuffled = <T>(list: readonly T[], seed: number): T[] => {
  const { next } = createRng(seed);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const k = Math.floor(next() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
};

/** Stufe I hat drei Runden mit einem Trick, Stufe II sieben, Stufe III zwei Tricks zugleich und am Ende alle drei. */
const tricksIn = (seed: number, stage: BossStage, round: number): BossTrick[] => {
  const order = shuffled(BOSS_TRICKS, hashInts(seed, 1));
  if (stage === 1) return round >= 3 && round % 2 === 1 ? [order[((round - 3) / 2) % 3]] : [];
  if (round === 1) return [];
  if (stage === 3) return round === BOSS_ROUNDS ? order : order.filter((_, i) => i !== round % 3);
  return [order[round % 3]];
};

export interface BossRound {
  round: number;
  /** Diese Zahl zählt vierfach. */
  target: number;
  /** Diese Zahl leuchtet. Bei vertauschten Lampen liegt sie genau gegenüber. */
  lamp: number;
  tricks: readonly BossTrick[];
}

/** Beide Plätze bekommen in derselben Runde dieselbe Aufgabe. */
export const bossRound = ({ seed, stage, rounds }: BossState, seat: number): BossRound => {
  const round = roundOf(rounds, seat);
  const target = shuffled(TARGETS, hashInts(seed, 2))[(round - 1) % TARGETS.length];
  const tricks = tricksIn(seed, stage, round);
  const lamp = tricks.includes('swap') ? SEGMENTS[(SEGMENTS.indexOf(target) + 10) % SEGMENTS.length] : target;
  return { round, target, lamp, tricks };
};

/** Duell mit dem DART-O-MAT: Punkte sammeln, das Leuchtfeld zählt vierfach, und der Automat trickst. */
export const bossMode: ModeEngine<BossState> = {
  id: 'boss',
  init: ({ stage, perks }, seats, seed) => ({
    ...newTally(seats, BOSS_ROUNDS), seed, stage: stage ?? 1, turn: 0, seenMs: 0,
    // Nur mit Talent, sonst gälten ältere offene Spiele als unvollständig.
    ...(perks?.time && { extraMs: 1500 }), ...(perks?.glow && { glimpseMs: BOSS_GLIMPSE_MS + 800 })
  }),
  beginVisit: (state, seat) => ({ ...openTally(state, seat), turn: seat, seenMs: 0 }),
  applyDart: (state, seat, dart) => {
    const lit = fieldOf(dart).segment === bossRound(state, seat).target;
    return { ...tallyDart(state, seat, dart.points * (lit ? BOSS_TIMES : 1), { hit: lit }), restartClock: true };
  },
  timeLimitMs: (state) => (bossRound(state, state.turn).tricks.includes('rush') ? RUSH_MS[state.stage] + (state.extraMs ?? 0) : null),
  // Zu langsam: Der Rest der Aufnahme verfällt.
  onTimeout: (state) => tallyDart(state, state.turn, 0, { visitOver: true }),
  tick: (state, dtMs) => (state.seenMs < glimpse(state) && bossRound(state, state.turn).tricks.includes('dark') ? { ...state, seenMs: state.seenMs + dtMs } : state),
  lights: (state, seat) => {
    const { lamp, tricks } = bossRound(state, seat);
    const dark = tricks.includes('dark');
    return { targets: dark && state.seenMs >= glimpse(state) ? [] : wedge(lamp), painted: new Map(), dark };
  },
  worth: (state, seat, field) => field.score * (field.segment === bossRound(state, seat).target ? BOSS_TIMES : 1),
  leader: ({ points }) => points.indexOf(Math.max(...points)),
  score: ({ points }, seat) => points[seat]
};
