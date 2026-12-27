import type { FieldId } from '../rules/board';
import type { FlowEffect, MatchState, Seat } from './matchFlow';
import type { X01State } from './modes/x01Mode';

export interface StoryVisit {
  seat: Seat;
  /** Wievielte eigene Aufnahme in diesem Leg, ab 1. */
  no: number;
  score: number;
  /** Rest danach. */
  rest: number;
  bust: boolean;
  darts: FieldId[];
  /** Darts, die das Leg hätten beenden können und es nicht taten. */
  chances: number;
}

export interface StoryLeg {
  visits: StoryVisit[];
  winner: Seat | null;
}

/** Verlauf eines Matches über die Reste. Entsteht nur aus den Effekten, der Zustand ist beim Vorspulen schon weiter. */
export interface MatchStory {
  start: number;
  seats: number;
  legs: StoryLeg[];
  open: Pick<StoryVisit, 'darts' | 'chances'>;
}

const lastOf = <T>(list: readonly T[]): T | undefined => list[list.length - 1];
const NOTHING = { darts: [], chances: 0 };

/** Nur für X01 zu zweit oder allein. `null` auch beim Weiterspielen, dann fehlt der Anfang. */
export const startStory = ({ format, seats, stats, mode }: MatchState): MatchStory | null =>
  format.mode !== 'x01' || seats.length > 2 || stats.some(({ darts }) => darts > 0) ? null : { start: (mode as X01State).cfg.start, seats: seats.length, legs: [], open: NOTHING };

const visitsOf = (leg: StoryLeg, seat: Seat): StoryVisit[] => leg.visits.filter((visit) => visit.seat === seat);

export const tellStory = (story: MatchStory, effect: FlowEffect): MatchStory => {
  const { legs, open, start } = story;
  const last = lastOf(legs);
  switch (effect.t) {
    case 'dartScored':
      return { ...story, open: { darts: [...open.darts, effect.dart.fieldId], chances: open.chances + (effect.couldFinish && effect.verdict.kind !== 'checkout' ? 1 : 0) } };
    case 'visitClosed': {
      const leg = last && last.winner === null ? last : { visits: [], winner: null };
      const before = visitsOf(leg, effect.seat);
      const visit: StoryVisit = { ...open, seat: effect.seat, no: before.length + 1, score: effect.score, rest: (lastOf(before)?.rest ?? start) - effect.score, bust: effect.bust };
      return { ...story, legs: [...(leg === last ? legs.slice(0, -1) : legs), { ...leg, visits: [...leg.visits, visit] }], open: NOTHING };
    }
    case 'unitWon':
      return last ? { ...story, legs: [...legs.slice(0, -1), { ...last, winner: effect.seat }] } : story;
    default:
      return story;
  }
};

/** Runden, nach denen ein anderer vorn lag als zuvor. Verglichen wird nur, wenn beide gleich oft dran waren. */
export const leadChanges = (leg: StoryLeg): StoryVisit[] => {
  const [a, b] = [visitsOf(leg, 0), visitsOf(leg, 1)];
  const changes: StoryVisit[] = [];
  let leader: Seat | null = null;
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    const now: Seat | null = a[i].rest === b[i].rest ? leader : a[i].rest < b[i].rest ? 0 : 1;
    if (leader !== null && now !== leader && now !== null) changes.push(now === 0 ? a[i] : b[i]);
    leader = now;
  }
  return changes;
};

/** Höchste Aufnahme des Matches, die erste davon. */
export const topVisit = ({ legs }: MatchStory): StoryVisit | null =>
  legs.flatMap(({ visits }) => visits).reduce<StoryVisit | null>((best, visit) => (visit.score > (best?.score ?? 0) ? visit : best), null);

export type StoryLine =
  /** Der Sieger lag nach Legs zurück. */
  | { kind: 'legs'; own: number; other: number }
  | { kind: 'turn'; no: number; score: number }
  /** Vor der letzten Aufnahme noch hinten und trotzdem ausgemacht. */
  | { kind: 'late' }
  | { kind: 'chances'; seat: Seat; count: number }
  | { kind: 'close'; rest: number }
  | { kind: 'ahead' }
  | { kind: 'top'; seat: Seat; no: number; score: number };

/** Ab diesem Rückstand ist es eine Wende und kein Hin und Her. */
const REAL_GAP = 40;
const MANY_CHANCES = 3;
const CLOSE_REST = 60;

/** Das Eine, was an diesem Match zu erzählen ist. */
export const storyLine = (story: MatchStory): StoryLine | null => {
  const { legs, seats } = story;
  const top = topVisit(story);
  const best: StoryLine | null = top && { kind: 'top', seat: top.seat, no: top.no, score: top.score };
  const last = lastOf(legs);
  if (seats < 2 || !last || last.winner === null) return best;
  const { winner } = last;
  const loser = 1 - winner;

  const tally = [0, 0];
  let worst: [number, number] | null = null;
  for (const leg of legs) {
    if (leg.winner !== null) tally[leg.winner] += 1;
    if (tally[loser] - tally[winner] > (worst ? worst[1] - worst[0] : 0)) worst = [tally[winner], tally[loser]];
  }
  if (worst) return { kind: 'legs', own: worst[0], other: worst[1] };

  const [own, other] = [visitsOf(last, winner), visitsOf(last, loser)];
  const gaps = own.slice(0, other.length).map(({ rest }, i) => rest - other[i].rest);
  // Die Schlussrunde zählt nicht mit, dort steht der Sieger immer auf null.
  const rounds = gaps.slice(0, own.length - 1);
  const behind = Math.max(0, ...rounds);
  if (behind >= REAL_GAP) {
    // Lag der Sieger vor seiner letzten Aufnahme hinten, war erst sie die Wende.
    if ((lastOf(rounds) ?? 0) > 0) return { kind: 'late' };
    const turn = lastOf(leadChanges(last).filter(({ seat, rest }) => seat === winner && rest > 0));
    if (turn) return { kind: 'turn', no: turn.no, score: turn.score };
  }
  const missed = other.reduce((sum, { chances }) => sum + chances, 0);
  if (missed >= MANY_CHANCES) return { kind: 'chances', seat: loser, count: missed };
  const left = lastOf(other)?.rest ?? story.start;
  if (left <= CLOSE_REST) return { kind: 'close', rest: left };
  if (rounds.length > 0 && rounds.every((gap) => gap < 0)) return { kind: 'ahead' };
  return best;
};
