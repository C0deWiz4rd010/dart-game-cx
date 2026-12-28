import type { FigureId } from '../characters/figures';
import type { ClipId } from '../characters/types';
import type { Pillar, Spot } from './floor';

/** Haltung eines Gasts: was er dauernd tut, was zwischendurch und wie er grüßt. */
export interface Pose {
  rest: ClipId;
  /** Ab und zu dazwischen, etwa ein Schluck. */
  now: ClipId | null;
  greet: ClipId | null;
  glass: 'R' | 'L' | null;
}

export type PoseId = 'bar' | 'sit' | 'hold' | 'lean' | 'zock' | 'stand';

export const POSES: Record<PoseId, Pose> = {
  bar: { rest: 'polish', now: null, greet: null, glass: 'L' },
  sit: { rest: 'sit', now: 'sitSip', greet: 'sitWave', glass: 'R' },
  hold: { rest: 'hold', now: 'sip', greet: 'wave', glass: 'R' },
  lean: { rest: 'lean', now: null, greet: 'leanNod', glass: null },
  zock: { rest: 'zock', now: null, greet: 'wave', glass: null },
  // In den Szenen der Geschichte: die Hände frei, um etwas zu zeigen.
  stand: { rest: 'idle', now: null, greet: 'wave', glass: null }
};

/** Platz eines Gasts und wo man sich hinstellt, um mit ihm zu reden. */
export interface Place extends Spot {
  pose: PoseId;
  heading: number;
  meet: Spot;
  /** Höhe der Sitzfläche. */
  seat?: number;
  /** Hier stellt er sein Glas ab, wenn er weggeht. Ohne Tisch in Reichweite nimmt er es mit. */
  table?: { x: number; y: number; z: number };
  /** Hinter der Theke liegt ein Podest, sonst schaute Kalle kaum darüber. */
  up?: number;
}

/** Oberkanten aus `room.py` und `bar_teile.py`. */
export const STOOL_Y = 0.645;
export const BENCH_Y = 0.485;
const TABLE_Y = 1.09;

/** Wer immer da ist und seinen Laden führt. */
export interface Host extends Place {
  who: FigureId;
  /** So weit links und rechts vom Standpunkt spricht man ihn über die Theke hinweg an. */
  along: number;
}

export const KALLE: Host = { who: 'kalle', x: 0.02, z: 5.74, heading: Math.PI, pose: 'bar', meet: { x: 0.02, z: 4.36 }, up: 0.2, along: 1.8 };

/** Wer vorn steht, wird zuerst besetzt. Schwache Geräte zeigen nur die ersten zwei. */
export const PLACES: readonly Place[] = [
  { x: -0.719, z: 4.48, heading: Math.PI + 0.25, pose: 'sit', seat: STOOL_Y, meet: { x: -0.95, z: 3.5 } },
  { x: 2.12, z: 3.2, heading: 3.7, pose: 'hold', meet: { x: 1.62, z: 2.4 }, table: { x: 2.52, y: TABLE_Y, z: 3.5 } },
  { x: -2.62, z: 0.3, heading: 0.12, pose: 'sit', seat: BENCH_Y, meet: { x: -2.3, z: 1.35 } },
  { x: -4.17, z: 1.3, heading: Math.PI / 2, pose: 'lean', meet: { x: -3.45, z: 1.68 } }
];

const REGULARS: readonly FigureId[] = ['heinz', 'mia', 'bruno', 'selma', 'rex'];

/** Wer am Hafen verkehrt. Enno steht dort selbst hinter dem Tresen. */
export const HARBOUR_REGULARS: readonly FigureId[] = ['willi', 'pia', 'joerg', 'gerda', 'paul', 'uwe'];

/** Wer heute da ist. `day` zählt gespielte Partien: Nach jeder wechselt einer. `wanted` ist auf jeden Fall dabei, etwa der nächste Gegner der Karriere, danach `last`, der letzte Gegner. */
export const guestsOf = (day: number, wanted: FigureId | null = null, last: string | null = null, regulars = REGULARS): FigureId[] => {
  const turn = regulars.map((_, i) => regulars[(i + day) % regulars.length]);
  const others = turn.filter((id) => id !== wanted).sort((a, b) => Number(b === last) - Number(a === last));
  return (wanted && wanted !== 'kalle' ? [wanted, ...others] : others).slice(0, PLACES.length);
};

/** Wer gerade noch neben einem saß, sitzt nach dem Match wieder dort. Mit ihm tauscht, wer inzwischen da wäre. */
export const keepSeat = (guests: readonly FigureId[], before: readonly FigureId[], last: string | null | undefined): FigureId[] => {
  const seats = [...guests];
  const [old, now] = [before, seats].map((list) => list.findIndex((id) => id === last));
  if (old >= 0 && now >= 0 && old < seats.length) [seats[old], seats[now]] = [seats[now], seats[old]];
  return seats;
};

const GUEST_R = 0.27;
/** Platz am Boden. Sitzende brauchen vorn mehr, dort sind die Knie. */
export const footprint = ({ x, z, heading, pose }: Place): Pillar => {
  const ahead = pose === 'sit' ? 0.2 : 0;
  return { x: x + Math.sin(heading) * ahead, z: z + Math.cos(heading) * ahead, r: GUEST_R };
};
