import type { AssistId } from '../throw/assist';
import { canFinish } from '../rules/checkout';
import type { DartVerdict } from '../rules/x01';
import type { ModeVerdict } from './modeEngine';
import type { MatchConfig, MatchState, Seat } from './matchFlow';
import { restOf } from './rest';
import { tentLoad } from './tent';

// Druck: Wie laut es im Kopf ist, wenn es um etwas geht. Reine Rechnung aus dem Match, Fortsetzen und Vorspulen ändern nichts.

/** Grundlast eines Orts. */
export const STAGE = { kneipe: 0, spielhalle: 5, verein: 5, hafen: 5, zelt: 10, halle: 15, palast: 30 } as const;
/** Kommt in den letzten Runden eines Turniers oder am entscheidenden Abend dazu. */
export const ROUND = { semi: 8, final: 15 } as const;
export type RoundId = keyof typeof ROUND;

/** Was gerade auf die Nerven geht oder hilft. Reihenfolge ohne Bedeutung. */
export type Why = 'stage' | 'semi' | 'final' | 'ball' | 'danger' | 'big' | 'max' | 'finish' | 'bust' | 'missed' | 'jeer';

const PUSH = { ball: 20, big: 8, max: 20, finish: 20, bust: 10, missed: 8 } as const;
/** Eigene starke Aufnahmen machen ruhig, ein gewonnenes Leg auch. */
const RELIEF = { ton: 10, big: 15, max: 20, leg: 10 } as const;
export const BREATH = 22;
/** Ein Zuruf aus der eigenen Ecke, einmal im Match. */
export const CORNER = 35;
const LOW = -30;
const HIGH = 50;

/** Liegt im Match, sobald `format.pressure` gesetzt ist. Je Platz ein Wert. */
export interface Pulse {
  /** Was die letzten Aufnahmen hinterlassen haben. Klingt mit jeder eigenen Aufnahme auf die Hälfte ab. */
  swing: number[];
  /** Der jüngste Grund dafür. */
  why: (Why | null)[];
  /** Patzer seit der letzten starken Aufnahme. */
  slips?: number[];
  /** In dieser Aufnahme schon durchgeatmet. */
  breathed: boolean;
  /** Die Ecke hat in diesem Match schon geholfen. */
  called?: true;
}

export const firstPulse = ({ format, seats }: Pick<MatchConfig, 'format' | 'seats'>): Pulse | undefined => (format.pressure === undefined ? undefined : { swing: seats.map(() => 0), why: seats.map(() => null), slips: seats.map(() => 0), breathed: false });

export const isPulse = (value: unknown, seats: number): value is Pulse => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof Pulse, unknown>>;
  return Array.isArray(raw.swing) && raw.swing.length === seats && raw.swing.every((n) => typeof n === 'number' && n >= LOW && n <= HIGH) && Array.isArray(raw.why) && raw.why.length === seats && (raw.slips === undefined || (Array.isArray(raw.slips) && raw.slips.length === seats && raw.slips.every((n) => Number.isInteger(n)))) && typeof raw.breathed === 'boolean' && (raw.called === undefined || raw.called === true);
};

const clamp = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);
const push = (pulse: Pulse, seat: Seat, by: number, why: Why | null): Pulse => ({
  ...pulse,
  swing: pulse.swing.map((n, i) => (i === seat ? clamp(n + by, LOW, HIGH) : n)),
  why: pulse.why.map((old, i) => (i === seat ? (by > 0 ? why : null) : old))
});

const countSlip = (pulse: Pulse, seat: Seat, to?: 0): Pulse => ({ ...pulse, slips: pulse.swing.map((_, i) => (i === seat ? (to ?? (pulse.slips?.[i] ?? 0) + 1) : (pulse.slips?.[i] ?? 0))) });

/** Nach jedem gewerteten Dart: überworfen oder das Doppel verpasst. */
export const pulseAfterDart = (pulse: Pulse, seat: Seat, verdict: ModeVerdict | DartVerdict, couldFinish: boolean): Pulse => {
  const why: Why | null = verdict.kind === 'bust' ? 'bust' : couldFinish && verdict.kind !== 'checkout' ? 'missed' : null;
  return why === 'bust' || why === 'missed' ? countSlip(push(pulse, seat, PUSH[why], why), seat) : pulse;
};

/** Nach jeder Aufnahme: Das Alte verblasst, Großes beruhigt den einen und trifft alle anderen. */
export const pulseAfterVisit = (pulse: Pulse, seat: Seat, score: number, won: boolean): Pulse => {
  const faded: Pulse = { ...pulse, swing: pulse.swing.map((n, i) => (i === seat ? Math.trunc(n / 2) : n)), why: pulse.why.map((why, i) => (i === seat && Math.abs(pulse.swing[i]) < 8 ? null : why)) };
  const relief = (won ? RELIEF.leg : 0) + (score >= 180 ? RELIEF.max : score >= 140 ? RELIEF.big : score >= 100 ? RELIEF.ton : 0);
  const [by, why]: [number, Why | null] = score >= 180 ? [PUSH.max, 'max'] : won && score >= 100 ? [PUSH.finish, 'finish'] : score >= 140 ? [PUSH.big, 'big'] : [0, null];
  const own = relief > 0 ? countSlip(push(faded, seat, -relief, null), seat, 0) : faded;
  return by === 0 ? own : pulse.swing.reduce<Pulse>((next, _, i) => (i === seat ? next : push(next, i, by, why)), own);
};

export const withBreath = (pulse: Pulse, seat: Seat): Pulse => ({ ...push(pulse, seat, -BREATH, null), breathed: true });

export const withCorner = (pulse: Pulse, seat: Seat): Pulse => ({ ...push(pulse, seat, -CORNER, null), called: true });

/** Steht der nächste Dart für den Sieg, oder könnte jemand anderes in der nächsten Aufnahme gewinnen? */
const matchBall = (state: MatchState, seat: Seat): Why | null => {
  const { unitsWon, unitsToWin, seats, playoff } = state;
  if (playoff) return 'ball';
  const near = (at: Seat, darts: number): boolean => {
    const left = unitsWon[at] >= unitsToWin - 1 ? restOf(state, at) : null;
    return left !== null && canFinish(left.rest, darts, left.out);
  };
  return near(seat, 1) ? 'ball' : seats.some((_, at) => at !== seat && near(at, 3)) ? 'danger' : null;
};

export interface Load {
  /** 0 bis 100, ohne Rücksicht darauf, wer es aushält. */
  raw: number;
  /** Gründe, der stärkste zuerst. */
  why: Why[];
}

/** Was in diesem Augenblick auf einem Platz lastet. `null` in Matches ohne Druck. */
export const loadOf = (state: MatchState, seat: Seat): Load | null => {
  const { pulse, format } = state;
  if (!pulse || format.pressure === undefined) return null;
  const { stage, round } = format.pressure;
  const ball = matchBall(state, seat);
  const parts: [number, Why | null][] = [[stage, 'stage'], [round ? ROUND[round] : 0, round ?? null], [ball ? PUSH.ball : 0, ball], [pulse.swing[seat], pulse.why[seat]], [tentLoad(state, seat), 'jeer']];
  return { raw: clamp(parts.reduce((sum, [n]) => sum + n, 0), 0, 100), why: parts.filter(([n, why]) => n > 0 && why !== null).sort(([a], [b]) => b - a).map(([, why]) => why as Why) };
};

// --- Wer es wie gut aushält --------------------------------------------------

/** Nerven dämpfen am stärksten, dann Erfahrung, dann Ruhe. Ganz kalt lässt es niemanden. */
export const shareOf = ({ nerve = 0, cool = 0, stability = 60 }: { nerve?: number; cool?: number; stability?: number }): number =>
  Math.max(1 - 0.075 * nerve - 0.25 * cool - 0.12 * clamp((stability - 60) / 30, 0, 1), 0.2);

/** „Locker“ und „Ruhig“ halbieren den Druck. */
const EASE: Record<AssistId, number> = { locker: 0.5, normal: 1, profi: 1, ruhig: 0.5 };

/** Bei gleichen Bedingungen und zu zweit an einem Gerät trägt jeder dieselbe Last. */
const isEven = ({ format, seats }: MatchState): boolean => format.fair === true || seats.filter(({ kind }) => kind === 'human').length > 1;

/** Gefühlter Druck eines Menschen, 0 bis 1. */
export const feltBy = (state: MatchState, seat: Seat, assist: AssistId): number => {
  const load = loadOf(state, seat);
  if (!load) return 0;
  const gear = state.seats[seat].gear;
  const share = isEven(state) ? 1 : shareOf({ nerve: gear?.nerve, cool: gear?.cool, stability: gear?.stats.stability });
  const twice = state.format.pressure?.twice === seat ? 2 : 1;
  return Math.min((load.raw * share * EASE[assist] * twice) / 100, 1);
};

/** Voller Puls: ein Viertel mehr Schwanken und ein Achtel weniger Zeit. */
export const SWAY_UP = 0.25;
export const WINDOW_DOWN = 0.12;
export const underPressure = <T extends { sway: number; window: number }>(tweak: T, felt: number): T => (felt > 0 ? { ...tweak, sway: tweak.sway * (1 + SWAY_UP * felt), window: tweak.window * (1 - WINDOW_DOWN * felt) } : tweak);

/** Ab hier lohnt sich Durchatmen, und der Knopf erscheint. */
export const BREATHE_FROM = 0.2;
export const canBreathe = (state: MatchState, felt: number): boolean => state.phase === 'aiming' && !state.paused && state.pulse !== undefined && !state.pulse.breathed && felt >= BREATHE_FROM;

/** Die Ecke hilft nur einmal, darum meldet sie sich erst, wenn es sich lohnt. */
export const CALL_FROM = 0.28;
export const canCall = (state: MatchState, felt: number): boolean => state.phase === 'aiming' && !state.paused && state.pulse !== undefined && !state.pulse.called && state.format.pressure?.corner !== undefined && felt >= CALL_FROM;

/** So schwer muss es sein, damit ein Treffer die Nerven stärkt. */
export const HOT = 40;
