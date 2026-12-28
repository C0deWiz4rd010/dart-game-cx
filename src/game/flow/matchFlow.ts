import type { PointMm } from '../rules/board';
import { hashInts, type DartKey } from '../rules/rng';
import { DARTS_PER_VISIT, toScoredDart, type ScoredDart } from '../rules/x01';
import type { Practice } from '../ai/practice';
import type { GhostThrow } from '../extras/ghosts';
import type { Honour } from '../album/medals';
import type { Gear } from '../rpg/gear';
import { toggleSpark, type Spark, type StyleId } from '../rpg/style';
import type { Parts } from '../rpg/parts';
import type { ProfileId } from '../save/schema';
import type { SettledThrow } from '../throw/settleLanding';
import type { ApplyResult, MatchFormat, ModeEngine, ModeVerdict } from './modeEngine';
import { firstPulse, pulseAfterDart, pulseAfterVisit, withBreath, withCorner, type Pulse } from './pressure';
import { cheerOf, firstTent, logVisit, type TentLog } from './tent';
import { firstSpark, sparkStep, styleAt } from './spark';

/** Platz ab 0, höchstens `MAX_SEATS`. */
export type Seat = number;
export const MAX_SEATS = 4;
export type Phase = 'intro' | 'handover' | 'aiming' | 'botAiming' | 'flight' | 'landed' | 'visitEnd' | 'unitEnd' | 'result' | 'aborted';

export interface SeatConfig {
  kind: 'human' | 'bot';
  name: string;
  profile: ProfileId | null;
  rivalId: string | null;
  strengthOffset: number;
  /** Pfeil und Werte eines Menschen beim Beginn des Matches. Fehlt in älteren Ständen und bei Gegnern. */
  gear?: Gear;
  /** Probewurf aus dem Laden: `gear` gilt wie mitgegeben, und diese Teile stecken am Dart. */
  trial?: Parts;
  /** Angesteckte Orden und Titel, nur Schmuck. */
  honour?: Honour;
  /** Spielt diese gespeicherten Würfe nach, statt selbst zu zielen. */
  ghost?: readonly GhostThrow[];
  /** Was ein Erzrivale für diesen Abend geübt hat. */
  practice?: Practice;
}

export interface MatchConfig {
  matchId: string;
  seed: number;
  format: MatchFormat;
  /** Ein bis vier Plätze. */
  seats: SeatConfig[];
  starter: Seat;
  /** Unterscheidet zwei Starts mit gleichem Seed, etwa am Automaten der Woche. */
  run?: number;
}

/** Über das ganze Match. Jeder geworfene Dart zählt, eine überworfene Aufnahme bringt 0 Punkte. */
export interface SeatStats {
  darts: number;
  points: number;
  busts: number;
  bounces: number;
  visits: number;
}

export interface Outcome {
  verdict: ModeVerdict;
  visitOver: boolean;
  unitWonBy: number | null;
  sessionOver: boolean;
  tied?: number[];
  visitPoints?: number;
  unfinished?: true;
}

/** Ein Dart je Platz, der nächste am Bull gewinnt. Bei gleichem Abstand werfen die Besten noch einmal. */
export interface Playoff {
  seats: Seat[];
  /** Abstand zur Mitte, `null` vor dem Wurf. */
  mm: (number | null)[];
  round: number;
}

/** Reines JSON. Ein gespeicherter Stand läuft aus jeder Phase genauso weiter. */
export interface MatchState<S = unknown> {
  v: 1;
  matchId: string;
  seed: number;
  /** Siehe `MatchConfig`. Fehlt in älteren Ständen. */
  run?: number;
  format: MatchFormat;
  seats: SeatConfig[];
  phase: Phase;
  paused: boolean;
  /** Der Spieler holt gerade aus. */
  holding: boolean;
  phaseMs: number;
  /** Verbrauchte Zeit für Modi mit Zeitgrenze. Läuft nur, solange gezielt wird. */
  clockMs: number;
  seat: Seat;
  /** Wer den laufenden Abschnitt begonnen hat. */
  starter: Seat;
  unitNo: number;
  /** Aufnahmen aller Plätze in diesem Abschnitt, ab 0. */
  visitNo: number;
  dartInVisit: 0 | 1 | 2;
  visitDarts: ScoredDart[];
  /** Darts, die in dieser Aufnahme stecken geblieben sind. */
  stuck: PointMm[];
  throwId: number;
  /** Feststehender Wurf ohne Punkte. Beim Bot schon während `botAiming` gesetzt. */
  pending: SettledThrow | null;
  /** Urteil über den letzten Dart, solange er noch gezeigt wird. */
  outcome: Outcome | null;
  unitDarts: number[];
  unitsWon: number[];
  unitsToWin: number;
  mode: S;
  stats: SeatStats[];
  winner: Seat | null;
  /** Nur während eines Stechens. */
  playoff?: Playoff;
  /** Ladung für den Kniff, wenn jemand am Tisch einen Spielstil hat. */
  spark?: Spark;
  /** Druck je Platz, siehe `pressure.ts`. */
  pulse?: Pulse;
  /** Nur im Festzelt: was das Publikum von den letzten Aufnahmen hielt. */
  tent?: TentLog;
}

/**
 * `continue` beendet jede Phase vorzeitig, in der nur gezeigt wird. In `botAiming` wirft der Bot dann sofort.
 * Mit `phase` gilt es nur dort, damit ein doppelter Tipp oder ein alter Timer nicht die nächste Phase überspringt.
 */
export type FlowEvent =
  | { t: 'start' }
  | { t: 'tick'; dtMs: number }
  | { t: 'continue'; phase?: Phase }
  | { t: 'holdStart' }
  | { t: 'holdCancel' }
  | { t: 'release'; settled: SettledThrow }
  /** Aufhören und behalten, was in dieser Aufnahme zusammenkam. Nur in Modi mit `bank`. */
  | { t: 'bank' }
  /** Kniff für den nächsten Dart scharf machen oder wieder zurücknehmen. */
  | { t: 'spark' }
  /** Einmal je Aufnahme durchatmen. */
  | { t: 'breathe' }
  /** Wer in der Ecke steht, ruft etwas Beruhigendes. */
  | { t: 'corner' }
  /** Andere Pfeile, nur zwischen zwei eigenen Aufnahmen. */
  | { t: 'gear'; seat: Seat; gear: Gear }
  | { t: 'landed'; throwId: number }
  | { t: 'pause' }
  | { t: 'resume' }
  | { t: 'abort' };

export type FlowEffect =
  | { t: 'phase'; phase: Phase }
  | { t: 'fly'; throwId: number; settled: SettledThrow; bot: boolean }
  | { t: 'dartScored'; seat: Seat; throwId: number; verdict: ModeVerdict; dart: ScoredDart; settled: SettledThrow; couldFinish: boolean }
  /** Ein Dart mit Kniff ist gelandet. `hit`: genau im gezielten Feld. */
  | { t: 'sparked'; seat: Seat; style: StyleId; hit: boolean }
  | { t: 'visitClosed'; seat: Seat; score: number; bust: boolean }
  /** `unfinished`: gewonnen, ohne das Ziel zu erreichen. */
  | { t: 'unitWon'; seat: Seat; darts: number; unfinished?: true }
  | { t: 'matchWon'; seat: Seat }
  | { t: 'timeUp'; seat: Seat }
  | { t: 'banked'; seat: Seat; points: number }
  | { t: 'playoff'; seats: Seat[]; round: number }
  /** `mm` ist `null`, wenn der Dart nicht steckt. */
  | { t: 'playoffDart'; seat: Seat; mm: number | null; settled: SettledThrow }
  | { t: 'cancelHold' }
  /** Alle Darts von der Scheibe nehmen. Nach dem Laden stecken danach noch die aus `state.stuck`. */
  | { t: 'clearDarts' }
  | { t: 'watchdog'; phase: Phase };

export interface FlowDeps {
  engine: ModeEngine;
  /** Muss allein von den Argumenten abhängen, sonst ändert Vorspulen das Ergebnis. */
  planBotDart(state: MatchState, key: DartKey): SettledThrow;
  /** Ob ein Bot hier lieber sichert als wirft. */
  botBanks?(state: MatchState, key: DartKey): boolean;
}

export interface FlowStep {
  state: MatchState;
  effects: FlowEffect[];
}

/** Spätestens dann geht es ohne Signal der Darstellung weiter. Phasen, die hier fehlen, warten auf den Spieler. */
const WATCHDOG_MS: Partial<Record<Phase, number>> = {
  intro: 6000,
  botAiming: 4000,
  flight: 1200,
  landed: 1500,
  visitEnd: 3000,
  unitEnd: 8000
};
const FIRST_BOT_DART_MS = 7000;

/** Bots, die nie treffen, würden sonst ewig spielen. */
export const MAX_BOT_VISITS = 200;

export const watchdogMs = (state: MatchState): number | null =>
  state.phase === 'botAiming' && state.dartInVisit === 0 ? FIRST_BOT_DART_MS : (WATCHDOG_MS[state.phase] ?? null);

/** Schlüssel des nächsten Darts. Ein abgebrochenes Ausholen ändert ihn nicht. */
export const dartKey = (state: MatchState): DartKey => ({
  matchSeed: state.seed,
  leg: state.unitNo,
  visit: state.visitNo,
  seat: state.seat,
  dart: state.dartInVisit
});

/** Restliche Zeit zum Zielen oder `null` ohne Zeitgrenze. */
export const timeLeftMs = (state: MatchState, engine: ModeEngine): number | null => {
  const limit = state.playoff ? null : (engine.timeLimitMs?.(state.mode) ?? null);
  return limit === null ? null : Math.max(0, limit - state.clockMs);
};

const isBot = (state: MatchState, seat: Seat): boolean => state.seats[seat].kind === 'bot';
const botsOnly = (state: MatchState): boolean => state.seats.every((seat) => seat.kind === 'bot');
/** Mehrere Menschen teilen sich das Gerät. */
export const sharesDevice = (state: Pick<MatchState, 'seats'>): boolean => state.seats.filter((seat) => seat.kind === 'human').length > 1;
const nextSeat = (state: MatchState, seat: Seat): Seat => (seat + 1) % state.seats.length;
const zeros = (state: { seats: readonly SeatConfig[] }): number[] => state.seats.map(() => 0);
const sum = (darts: readonly ScoredDart[]): number => darts.reduce((total, dart) => total + dart.points, 0);

const unitMode = (engine: ModeEngine, config: Pick<MatchState, 'format' | 'seats' | 'seed'>, unitNo: number): unknown =>
  engine.init(config.format, config.seats.length, hashInts(config.seed, unitNo));

export const createMatch = (cfg: MatchConfig, deps: FlowDeps): MatchState => ({
  v: 1,
  matchId: cfg.matchId,
  seed: cfg.seed,
  ...(cfg.run !== undefined && { run: cfg.run }),
  format: cfg.format,
  seats: cfg.seats,
  phase: 'intro',
  paused: false,
  holding: false,
  phaseMs: 0,
  clockMs: 0,
  seat: cfg.starter,
  starter: cfg.starter,
  unitNo: 0,
  visitNo: 0,
  dartInVisit: 0,
  visitDarts: [],
  stuck: [],
  throwId: 0,
  pending: null,
  outcome: null,
  unitDarts: zeros(cfg),
  unitsWon: zeros(cfg),
  unitsToWin: cfg.format.legsToWin,
  mode: unitMode(deps.engine, cfg, 0),
  stats: cfg.seats.map(() => ({ darts: 0, points: 0, busts: 0, bounces: 0, visits: 0 })),
  winner: null,
  ...(firstSpark(cfg) && { spark: firstSpark(cfg) }),
  ...(firstPulse(cfg) && { pulse: firstPulse(cfg) }),
  ...(cfg.format.tent && { tent: firstTent(cfg.seats.length) })
});

const enter = (state: MatchState, phase: Phase, effects: FlowEffect[]): FlowStep => ({
  state: { ...state, phase, phaseMs: 0, holding: false },
  effects: [...effects, ...(state.holding ? [{ t: 'cancelHold' } as const] : []), { t: 'phase', phase }]
});

const addStats = (state: MatchState, add: Partial<SeatStats>): SeatStats[] =>
  state.stats.map((stats, seat) => {
    if (seat !== state.seat) return stats;
    const next = { ...stats };
    for (const key of Object.keys(add) as (keyof SeatStats)[]) next[key] += add[key] ?? 0;
    return next;
  });

const bank = (state: MatchState, deps: FlowDeps, effects: FlowEffect[]): FlowStep | null => {
  const result = deps.engine.bank?.(state.mode, state.seat);
  return result ? follow(withResult(state, result), deps, [...effects, { t: 'banked', seat: state.seat, points: result.points ?? 0 }]) : null;
};

const beginDart = (state: MatchState, deps: FlowDeps, effects: FlowEffect[]): FlowStep => {
  const ready: MatchState = { ...state, dartInVisit: state.visitDarts.length as 0 | 1 | 2, outcome: null };
  if (!isBot(ready, ready.seat)) return enter(ready, 'aiming', effects);
  if (!ready.playoff && deps.botBanks?.(ready, dartKey(ready))) {
    const step = bank(ready, deps, effects);
    if (step) return step;
  }
  // Der Wurf steht schon vor dem Zielen fest, damit die Inszenierung zu ihm passen kann.
  return enter({ ...ready, pending: deps.planBotDart(ready, dartKey(ready)) }, 'botAiming', effects);
};

const openVisit = (state: MatchState, seat: Seat, deps: FlowDeps): FlowStep => {
  const effects: FlowEffect[] = state.visitDarts.length > 0 ? [{ t: 'clearDarts' }] : [];
  // Wer das Gerät zu Beginn hält, ist unbekannt, bei einer Revanche oft der Falsche.
  const handover = sharesDevice(state) && !isBot(state, seat) && (seat !== state.seat || state.phase === 'intro');
  const open: MatchState = {
    ...state,
    seat,
    dartInVisit: 0,
    visitDarts: [],
    stuck: [],
    outcome: null,
    mode: state.playoff ? state.mode : deps.engine.beginVisit(state.mode, seat),
    ...(state.pulse && { pulse: { ...state.pulse, breathed: false } })
  };
  return handover ? enter(open, 'handover', effects) : beginDart(open, deps, effects);
};

const launch = (state: MatchState, settled: SettledThrow): FlowStep => {
  const throwId = state.throwId + 1;
  // Losgelassen ist nicht abgebrochen, deshalb endet das Ausholen hier ohne `cancelHold`.
  return enter({ ...state, holding: false, throwId, pending: settled }, 'flight', [
    { t: 'fly', throwId, settled, bot: isBot(state, state.seat) }
  ]);
};

const withResult = (state: MatchState, result: ApplyResult<unknown>): MatchState => ({
  ...state,
  mode: result.state,
  clockMs: result.restartClock ? 0 : state.clockMs,
  outcome: { verdict: result.verdict, visitOver: result.visitOver, unitWonBy: result.unitWonBy, sessionOver: result.sessionOver, ...(result.tied && { tied: result.tied }), ...(result.visitPoints !== undefined && { visitPoints: result.visitPoints }), ...(result.unfinished && { unfinished: true as const }) }
});

/** Neben der Scheibe und nach einem Abpraller zählt die größte Entfernung. */
const FAR_MM = 999;
/** So oft wird bei gleichem Abstand wiederholt, danach gewinnt der erste. */
const PLAYOFF_ROUNDS = 6;

/** Ein Dart im Stechen. Er bringt keine Punkte und zählt in keiner Statistik. */
const landPlayoff = (state: MatchState, playoff: Playoff, settled: SettledThrow): FlowStep => {
  const { seat } = state;
  const { kind, point } = settled.settled;
  const at = kind === 'stuck' ? Math.hypot(point.x, point.y) : null;
  const mm = playoff.mm.map((old, i) => (playoff.seats[i] === seat ? (at ?? FAR_MM) : old));
  const all = mm.every((value) => value !== null);
  const best = Math.min(...mm.map((value) => value ?? Infinity));
  const first = playoff.seats.filter((_, i) => (mm[i] ?? Infinity) - best < 0.01);
  const over = all && (first.length === 1 || playoff.round >= PLAYOFF_ROUNDS);
  return enter(
    {
      ...state,
      pending: null,
      visitDarts: [...state.visitDarts, { ...toScoredDart(settled.settled), points: 0 }],
      stuck: at === null ? state.stuck : [...state.stuck, point],
      playoff: { ...playoff, mm },
      outcome: { verdict: { kind: 'progress' }, visitOver: true, unitWonBy: over ? first[0] : null, sessionOver: over, ...(all && !over && { tied: first }) }
    },
    'landed',
    [{ t: 'playoffDart', seat, mm: at, settled }]
  );
};

const startPlayoff = (state: MatchState, seats: Seat[], effects: FlowEffect[]): FlowStep => {
  const round = (state.playoff?.round ?? 0) + 1;
  return enter({ ...state, playoff: { seats, mm: seats.map(() => null), round } }, 'visitEnd', [...effects, { t: 'playoff', seats, round }]);
};

/** Einzige Stelle, an der ein Dart Punkte bringt. */
const land = (state: MatchState, deps: FlowDeps): FlowStep => {
  const settled = state.pending;
  if (!settled) return { state, effects: [] };
  if (state.playoff) return landPlayoff(state, state.playoff, settled);
  const { seat, throwId } = state;
  const thrown = toScoredDart(settled.settled);
  const result = deps.engine.applyDart(state.mode, seat, thrown, settled);
  const dart: ScoredDart = { ...thrown, ...(result.points !== undefined && { points: result.points }), ...(result.verdict.kind === 'miss' && { missed: true as const }) };
  const bust = result.verdict.kind === 'bust';
  const kniff = sparkStep(state, settled);
  const scored: MatchState = {
    ...withResult(state, result),
    ...(kniff && { spark: kniff.spark }),
    ...(state.pulse && { pulse: pulseAfterDart(state.pulse, seat, result.verdict, result.couldFinish ?? false) }),
    pending: null,
    visitDarts: [...state.visitDarts, dart],
    stuck: settled.settled.kind === 'stuck' ? [...state.stuck, settled.settled.point] : state.stuck,
    unitDarts: state.unitDarts.map((darts, i) => (i === seat ? darts + 1 : darts)),
    stats: addStats(state, {
      darts: 1,
      // Überworfen: Die früheren Darts dieser Aufnahme verlieren ihre Punkte wieder.
      points: bust ? -sum(state.visitDarts) : dart.points,
      busts: bust ? 1 : 0,
      bounces: dart.bounced ? 1 : 0
    })
  };
  return enter(scored, 'landed', [
    { t: 'dartScored', seat, throwId, verdict: result.verdict, dart, settled, couldFinish: result.couldFinish ?? false },
    ...(kniff?.used ? [{ t: 'sparked', seat, style: kniff.style, hit: kniff.used === 'hit' } as const] : [])
  ]);
};

/** Ohne Sieger endet hier die ganze Partie. */
const endUnit = (state: MatchState, winner: number | null, last: boolean, effects: FlowEffect[]): FlowStep => {
  if (winner === null) return enter(state, 'result', effects);
  const seat = winner as Seat;
  const unitsWon = state.unitsWon.map((won, i) => (i === seat ? won + 1 : won));
  const won: FlowEffect[] = [...effects, { t: 'unitWon', seat, darts: state.unitDarts[seat], ...((state.playoff || state.outcome?.unfinished) && { unfinished: true as const }) }];
  if (!last && unitsWon[seat] < state.unitsToWin) return enter({ ...state, unitsWon }, 'unitEnd', won);
  return enter({ ...state, unitsWon, winner: seat }, 'result', [...won, { t: 'matchWon', seat }]);
};

/** Nach einem gezeigten Dart oder abgelaufener Zeit: nächster Dart, Ende der Aufnahme oder Ende des Abschnitts. */
const follow = (state: MatchState, deps: FlowDeps, effects: FlowEffect[]): FlowStep => {
  const { outcome, visitDarts, seat } = state;
  if (!outcome) return { state, effects };
  const { unitWonBy, sessionOver, tied } = outcome;
  if (state.playoff) {
    if (unitWonBy !== null) return endUnit(state, unitWonBy, true, effects);
    return tied ? startPlayoff(state, tied, effects) : enter(state, 'visitEnd', effects);
  }
  const ends = unitWonBy !== null || sessionOver;
  if (!ends && !outcome.visitOver && visitDarts.length < DARTS_PER_VISIT) return beginDart(state, deps, effects);

  const bust = outcome.verdict.kind === 'bust';
  const thrown = visitDarts.length > 0;
  const score = bust ? 0 : (outcome.visitPoints ?? sum(visitDarts));
  // Punkte anderer Modi sagen nichts über eine starke Aufnahme.
  const pulse = state.pulse && pulseAfterVisit(state.pulse, seat, state.format.mode === 'x01' ? score : 0, unitWonBy === seat);
  const won = unitWonBy === seat;
  const tent = state.tent && logVisit(state.tent, seat, state.format.mode === 'x01' ? cheerOf(score, bust, won) : won ? 2 : 0);
  const closed: MatchState = thrown ? { ...state, stats: addStats(state, { visits: 1 }), ...(pulse && { pulse }), ...(tent && { tent }) } : state;
  const all: FlowEffect[] = thrown ? [...effects, { t: 'visitClosed', seat, score, bust }] : effects;
  if (sessionOver && tied && tied.length > 1) return startPlayoff(closed, tied, all);
  return ends ? endUnit(closed, unitWonBy, sessionOver, all) : enter(closed, 'visitEnd', all);
};

const timeOut = (state: MatchState, deps: FlowDeps, result: ApplyResult<unknown>): FlowStep =>
  follow({ ...withResult(state, result), clockMs: 0 }, deps, [{ t: 'timeUp', seat: state.seat }]);

const nextUnit = (state: MatchState, deps: FlowDeps): FlowStep => {
  const starter = nextSeat(state, state.starter);
  const unitNo = state.unitNo + 1;
  return openVisit(
    { ...state, starter, unitNo, visitNo: 0, clockMs: 0, unitDarts: zeros(state), mode: unitMode(deps.engine, state, unitNo) },
    starter,
    deps
  );
};

/** Im Stechen ist nur dran, wer noch nicht geworfen hat. Ausgeschiedene werden übersprungen. */
const nextThrower = (state: MatchState, engine: ModeEngine): Seat => {
  const { playoff } = state;
  if (playoff) return playoff.seats.find((_, i) => playoff.mm[i] === null) ?? playoff.seats[0];
  let seat = nextSeat(state, state.seat);
  for (let i = 1; i < state.seats.length && engine.isOut?.(state.mode, seat); i += 1) seat = nextSeat(state, seat);
  return seat;
};

/** Beendet die laufende Phase so, wie es die Darstellung oder der Wächter tun würde. */
const advance = (state: MatchState, deps: FlowDeps): FlowStep => {
  switch (state.phase) {
    case 'intro':
      return openVisit(state, state.starter, deps);
    case 'handover':
      return beginDart(state, deps, []);
    case 'botAiming':
      return state.pending ? launch(state, state.pending) : { state, effects: [] };
    case 'flight':
      return land(state, deps);
    case 'landed':
      return follow(state, deps, []);
    case 'visitEnd':
      if (botsOnly(state) && !state.playoff && state.visitNo + 1 >= MAX_BOT_VISITS) {
        return endUnit(state, deps.engine.leader?.(state.mode) ?? null, false, []);
      }
      return openVisit({ ...state, visitNo: state.visitNo + 1 }, nextThrower(state, deps.engine), deps);
    case 'unitEnd':
      return nextUnit(state, deps);
    default:
      return { state, effects: [] };
  }
};

const tick = (state: MatchState, dtMs: number, deps: FlowDeps): FlowStep => {
  const next: MatchState = { ...state, phaseMs: state.phaseMs + dtMs };
  if (deps.engine.tick && !state.playoff && !isBot(state, state.seat) && (state.phase === 'aiming' || state.phase === 'flight')) next.mode = deps.engine.tick(state.mode, dtMs);
  if (state.phase === 'aiming') {
    if (timeLeftMs(state, deps.engine) === null) return { state: next, effects: [] };
    next.clockMs += dtMs;
    const result = timeLeftMs(next, deps.engine) === 0 ? deps.engine.onTimeout?.(next.mode) : undefined;
    return result ? timeOut(next, deps, result) : { state: next, effects: [] };
  }
  const limit = watchdogMs(state);
  if (limit === null || next.phaseMs < limit) return { state: next, effects: [] };
  const step = advance(next, deps);
  return { state: step.state, effects: [{ t: 'watchdog', phase: state.phase }, ...step.effects] };
};

/** Ein schon gezeigter Sieg zählt auch dann, wenn der Spieler vor dem Weiterschalten geht. */
const abort = (state: MatchState, deps: FlowDeps): FlowStep => {
  const left: MatchState = { ...state, paused: false, pending: null };
  const { phase, outcome } = state;
  if (phase !== 'landed' || !outcome || (outcome.unitWonBy === null && (!outcome.sessionOver || outcome.tied))) return enter(left, 'aborted', []);
  const step = follow(left, deps, []);
  return step.state.phase === 'result' ? step : enter(step.state, 'aborted', step.effects.filter((effect) => effect.t !== 'phase'));
};

/** Pfeile wechseln darf ein Mensch jederzeit, nur nicht mitten in der eigenen Aufnahme. */
export const mayChangeDarts = (state: MatchState, seat: Seat): boolean => {
  const { kind, trial } = state.seats[seat];
  return kind === 'human' && !trial && !(state.seat === seat && (state.visitDarts.length > 0 || state.pending !== null || state.holding)) && !['result', 'aborted'].includes(state.phase);
};

/** Ereignisse, die nicht zur Phase passen, liefern denselben Zustand zurück. */
export const reduce = (state: MatchState, ev: FlowEvent, deps: FlowDeps): FlowStep => {
  const ignored: FlowStep = { state, effects: [] };
  const { phase } = state;
  if (phase === 'result' || phase === 'aborted') return ignored;
  if (ev.t === 'abort') return abort(state, deps);
  if (state.paused) return ev.t === 'resume' ? { state: { ...state, paused: false }, effects: [] } : ignored;

  switch (ev.t) {
    case 'tick':
      return ev.dtMs > 0 ? tick(state, ev.dtMs, deps) : ignored;
    case 'start':
      return phase === 'intro' ? advance(state, deps) : ignored;
    case 'continue':
      // Ein fliegender Dart landet nur mit seiner eigenen Kennung.
      return phase === 'aiming' || phase === 'flight' || (ev.phase ?? phase) !== phase ? ignored : advance(state, deps);
    case 'holdStart':
      return phase === 'aiming' && !state.holding ? { state: { ...state, holding: true }, effects: [] } : ignored;
    case 'holdCancel':
      return state.holding ? { state: { ...state, holding: false }, effects: [] } : ignored;
    case 'release':
      return state.holding ? launch(state, ev.settled) : ignored;
    case 'bank':
      return phase === 'aiming' && !state.holding && !state.playoff ? (bank(state, deps, []) ?? ignored) : ignored;
    case 'spark':
      return phase === 'aiming' && !state.holding && state.spark && styleAt(state) ? { state: { ...state, spark: toggleSpark(state.spark) }, effects: [] } : ignored;
    case 'corner':
      return phase === 'aiming' && !state.holding && state.pulse && !state.pulse.called && state.format.pressure?.corner ? { state: { ...state, pulse: withCorner(state.pulse, state.seat) }, effects: [] } : ignored;
    case 'breathe':
      return phase === 'aiming' && !state.holding && state.pulse && !state.pulse.breathed ? { state: { ...state, pulse: withBreath(state.pulse, state.seat) }, effects: [] } : ignored;
    case 'gear':
      return mayChangeDarts(state, ev.seat) ? { state: { ...state, seats: state.seats.map((entry, i) => (i === ev.seat ? { ...entry, gear: ev.gear } : entry)) }, effects: [] } : ignored;
    case 'landed':
      return phase === 'flight' && ev.throwId === state.throwId ? land(state, deps) : ignored;
    case 'pause':
      return { state: { ...state, paused: true, holding: false }, effects: state.holding ? [{ t: 'cancelHold' }] : [] };
    default:
      return ignored;
  }
};

const waitsForPlayer = (state: MatchState): boolean => state.paused || watchdogMs(state) === null;

/**
 * Spult vor, bis ein Mensch gefragt ist. Bei einem Leg-Ende hält es ebenfalls an, damit niemand das Ergebnis verpasst.
 * Flüge und Zwischenphasen fehlen in den Effekten, weil es für sie nichts mehr zu zeigen gibt.
 */
export const skipToHuman = (state: MatchState, deps: FlowDeps): FlowStep => {
  let current = state;
  const effects: FlowEffect[] = [];
  while (!waitsForPlayer(current)) {
    const step = advance(current, deps);
    current = step.state;
    effects.push(...step.effects.filter((effect) => effect.t !== 'fly' && effect.t !== 'phase'));
    if (current.phase === 'unitEnd' && !botsOnly(current)) break;
  }
  if (current !== state) effects.push({ t: 'phase', phase: current.phase });
  return { state: current, effects };
};
