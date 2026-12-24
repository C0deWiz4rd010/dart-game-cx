import type { PointMm } from '../rules/board';
import { hashInts, type DartKey } from '../rules/rng';
import { DARTS_PER_VISIT, toScoredDart, type ScoredDart } from '../rules/x01';
import type { SettledThrow } from '../throw/settleLanding';
import type { ApplyResult, MatchFormat, ModeEngine, ModeVerdict } from './modeEngine';

export type Seat = 0 | 1;
export type Phase = 'intro' | 'handover' | 'aiming' | 'botAiming' | 'flight' | 'landed' | 'visitEnd' | 'unitEnd' | 'result' | 'aborted';

export interface SeatConfig {
  kind: 'human' | 'bot';
  name: string;
  profile: 'owner' | 'guest' | null;
  rivalId: string | null;
  strengthOffset: number;
}

export interface MatchConfig {
  matchId: string;
  seed: number;
  format: MatchFormat;
  /** Ein oder zwei Plätze. */
  seats: SeatConfig[];
  starter: Seat;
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
}

/** Reines JSON. Ein gespeicherter Stand läuft aus jeder Phase genauso weiter. */
export interface MatchState<S = unknown> {
  v: 1;
  matchId: string;
  seed: number;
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
  /** Aufnahmen beider Plätze in diesem Abschnitt, ab 0. */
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
  | { t: 'landed'; throwId: number }
  | { t: 'pause' }
  | { t: 'resume' }
  | { t: 'abort' };

export type FlowEffect =
  | { t: 'phase'; phase: Phase }
  | { t: 'fly'; throwId: number; settled: SettledThrow; bot: boolean }
  | { t: 'dartScored'; seat: Seat; throwId: number; verdict: ModeVerdict; dart: ScoredDart; settled: SettledThrow; couldFinish: boolean }
  | { t: 'visitClosed'; seat: Seat; score: number; bust: boolean }
  | { t: 'unitWon'; seat: Seat; darts: number }
  | { t: 'matchWon'; seat: Seat }
  | { t: 'timeUp'; seat: Seat }
  | { t: 'cancelHold' }
  /** Alle Darts von der Scheibe nehmen. Nach dem Laden stecken danach noch die aus `state.stuck`. */
  | { t: 'clearDarts' }
  | { t: 'watchdog'; phase: Phase };

export interface FlowDeps {
  engine: ModeEngine;
  /** Muss allein von den Argumenten abhängen, sonst ändert Vorspulen das Ergebnis. */
  planBotDart(state: MatchState, key: DartKey): SettledThrow;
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
  const limit = engine.timeLimitMs?.(state.mode) ?? null;
  return limit === null ? null : Math.max(0, limit - state.clockMs);
};

const isBot = (state: MatchState, seat: Seat): boolean => state.seats[seat].kind === 'bot';
const botsOnly = (state: MatchState): boolean => state.seats.every((seat) => seat.kind === 'bot');
export const twoHumans = (state: Pick<MatchState, 'seats'>): boolean => state.seats.length === 2 && state.seats.every((seat) => seat.kind === 'human');
const nextSeat = (state: MatchState, seat: Seat): Seat => (state.seats.length > 1 && seat === 0 ? 1 : 0);
const zeros = (state: { seats: readonly SeatConfig[] }): number[] => state.seats.map(() => 0);
const sum = (darts: readonly ScoredDart[]): number => darts.reduce((total, dart) => total + dart.points, 0);

const unitMode = (engine: ModeEngine, config: Pick<MatchState, 'format' | 'seats' | 'seed'>, unitNo: number): unknown =>
  engine.init(config.format, config.seats.length, hashInts(config.seed, unitNo));

export const createMatch = (cfg: MatchConfig, deps: FlowDeps): MatchState => ({
  v: 1,
  matchId: cfg.matchId,
  seed: cfg.seed,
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
  winner: null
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

const beginDart = (state: MatchState, deps: FlowDeps, effects: FlowEffect[]): FlowStep => {
  const ready: MatchState = { ...state, dartInVisit: state.visitDarts.length as 0 | 1 | 2, outcome: null };
  if (!isBot(ready, ready.seat)) return enter(ready, 'aiming', effects);
  // Der Wurf steht schon vor dem Zielen fest, damit die Inszenierung zu ihm passen kann.
  return enter({ ...ready, pending: deps.planBotDart(ready, dartKey(ready)) }, 'botAiming', effects);
};

const openVisit = (state: MatchState, seat: Seat, deps: FlowDeps): FlowStep => {
  const effects: FlowEffect[] = state.visitDarts.length > 0 ? [{ t: 'clearDarts' }] : [];
  // Wer das Gerät zu Beginn hält, ist unbekannt, bei einer Revanche oft der Falsche.
  const handover = twoHumans(state) && (seat !== state.seat || state.phase === 'intro');
  const open: MatchState = {
    ...state,
    seat,
    dartInVisit: 0,
    visitDarts: [],
    stuck: [],
    outcome: null,
    mode: deps.engine.beginVisit(state.mode, seat)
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
  outcome: { verdict: result.verdict, visitOver: result.visitOver, unitWonBy: result.unitWonBy, sessionOver: result.sessionOver }
});

/** Einzige Stelle, an der ein Dart Punkte bringt. */
const land = (state: MatchState, deps: FlowDeps): FlowStep => {
  const settled = state.pending;
  if (!settled) return { state, effects: [] };
  const { seat, throwId } = state;
  const dart = toScoredDart(settled.settled);
  const result = deps.engine.applyDart(state.mode, seat, dart);
  const bust = result.verdict.kind === 'bust';
  const scored: MatchState = {
    ...withResult(state, result),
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
    { t: 'dartScored', seat, throwId, verdict: result.verdict, dart, settled, couldFinish: result.couldFinish ?? false }
  ]);
};

/** Ohne Sieger endet hier die ganze Partie. */
const endUnit = (state: MatchState, winner: number | null, last: boolean, effects: FlowEffect[]): FlowStep => {
  if (winner === null) return enter(state, 'result', effects);
  const seat = winner as Seat;
  const unitsWon = state.unitsWon.map((won, i) => (i === seat ? won + 1 : won));
  const won: FlowEffect[] = [...effects, { t: 'unitWon', seat, darts: state.unitDarts[seat] }];
  if (!last && unitsWon[seat] < state.unitsToWin) return enter({ ...state, unitsWon }, 'unitEnd', won);
  return enter({ ...state, unitsWon, winner: seat }, 'result', [...won, { t: 'matchWon', seat }]);
};

/** Nach einem gezeigten Dart oder abgelaufener Zeit: nächster Dart, Ende der Aufnahme oder Ende des Abschnitts. */
const follow = (state: MatchState, deps: FlowDeps, effects: FlowEffect[]): FlowStep => {
  const { outcome, visitDarts, seat } = state;
  if (!outcome) return { state, effects };
  const { unitWonBy, sessionOver } = outcome;
  const ends = unitWonBy !== null || sessionOver;
  if (!ends && !outcome.visitOver && visitDarts.length < DARTS_PER_VISIT) return beginDart(state, deps, effects);

  const bust = outcome.verdict.kind === 'bust';
  const thrown = visitDarts.length > 0;
  const closed: MatchState = thrown ? { ...state, stats: addStats(state, { visits: 1 }) } : state;
  const all: FlowEffect[] = thrown
    ? [...effects, { t: 'visitClosed', seat, score: bust ? 0 : sum(visitDarts), bust }]
    : effects;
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
      if (botsOnly(state) && state.visitNo + 1 >= MAX_BOT_VISITS) {
        return endUnit(state, deps.engine.leader?.(state.mode) ?? null, false, []);
      }
      return openVisit({ ...state, visitNo: state.visitNo + 1 }, nextSeat(state, state.seat), deps);
    case 'unitEnd':
      return nextUnit(state, deps);
    default:
      return { state, effects: [] };
  }
};

const tick = (state: MatchState, dtMs: number, deps: FlowDeps): FlowStep => {
  const next: MatchState = { ...state, phaseMs: state.phaseMs + dtMs };
  if (state.phase === 'aiming') {
    if (timeLeftMs(state, deps.engine) === null) return { state: next, effects: [] };
    next.clockMs += dtMs;
    const result = timeLeftMs(next, deps.engine) === 0 ? deps.engine.onTimeout?.(state.mode) : undefined;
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
  if (phase !== 'landed' || !outcome || (outcome.unitWonBy === null && !outcome.sessionOver)) return enter(left, 'aborted', []);
  const step = follow(left, deps, []);
  return step.state.phase === 'result' ? step : enter(step.state, 'aborted', step.effects.filter((effect) => effect.t !== 'phase'));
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
