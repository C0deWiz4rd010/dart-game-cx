import { addDart, addLeg, addVisit, emptySetStats, type SetStats } from '../darts/setStats';
import { addFieldDart, emptyFields, type FieldStats } from './fieldStats';
import type { FlowEffect, MatchState, Seat } from '../flow/matchFlow';
import { bestKey, hasHeadStart } from '../flow/matchSetup';
import type { X01State } from '../flow/modes/x01Mode';
import type { ModeId, ModeVerdict } from '../flow/modeEngine';
import { boardOf, type BoardSpec } from '../rules/board';
import { isFinishDart } from '../rules/checkout';
import { applyDart, beginVisit, type ScoredDart } from '../rules/x01';
import { defaultSave, type LegLog, type LifetimeStats } from '../save/schema';
import { TRAIT_EFFECT, type Gear } from '../rpg/gear';
import type { SettledThrow } from '../throw/settleLanding';
import { goalById } from './dailyGoal';

export const HIGH_FINISH = 100;
export const FEAT_COINS = { oneEighty: 50, highFinish: 40 } as const;

/** Seit dem letzten Buchen gesammelt. */
export interface Tally {
  /** Zuwachs, keine Gesamtwerte. Alles außer `perMode` stammt nur aus x01, sonst wäre der Schnitt nicht vergleichbar. */
  stats: LifetimeStats;
  legs: LegLog[];
  /** Für das benutzte Dart-Set, aus allen Modi. */
  set: SetStats;
  /** Treffer je Feld auf der Scheibe dieses Matches, aus allen Modi. */
  fields: FieldStats;
  coins: number;
  goalSteps: number;
}

export interface RecorderSetup {
  /** Kalendertag bei Beginn. Ein Match über Mitternacht behält ihn und damit sein Tagesziel. */
  day: string;
  goalId: string | null;
  assist: LegLog['assist'];
}

export interface Recorder extends RecorderSetup {
  seat: Seat;
  /** Dart-Set dieses Matches, `null` in älteren Ständen. */
  setId: string | null;
  /** Münzen je gewonnenem Leg, wenn der Glücksbringer dabei ist und eine Figur gegenübersteht. */
  luck: number;
  mode: ModeId;
  duel: boolean;
  board: BoardSpec;
  /** Format für das beste Leg des Dart-Sets, `null` ohne Bestwert. */
  bestKey: string | null;
  /** In diesem Leg wurden die Pfeile gewechselt. */
  mixed?: true;
  /** Eine eigene Aufnahme oder ein Leg ist zu Ende und noch nicht gebucht. */
  closed: boolean;
  /** Vorlage für jedes Leg dieses Matches. */
  legBase: LegLog;
  leg: { darts: number; points: number };
  visitPoints: number;
  /** Punkte der getroffenen Felder in dieser Aufnahme, ohne Regeln des Modus. */
  faces: number;
  tally: Tally;
}

const emptyTally = (): Tally => ({ stats: defaultSave().stats, legs: [], set: emptySetStats(), fields: emptyFields(), coins: 0, goalSteps: 0 });

const withSet = (rec: Recorder, set: SetStats): Recorder => ({ ...rec, tally: { ...rec.tally, set } });

const withDart = (rec: Recorder, dart: SettledThrow): Recorder => ({
  ...rec,
  tally: { ...rec.tally, set: addDart(rec.tally.set, dart, rec.board), fields: addFieldDart(rec.tally.fields, dart, rec.board) }
});

const score = (rec: Recorder, dart: ScoredDart, verdict: ModeVerdict, couldFinish: boolean): Recorder => {
  const bust = verdict.kind === 'bust';
  const checkout = verdict.kind === 'checkout';
  // Überworfen: Auch die früheren Darts der Aufnahme verlieren ihre Punkte.
  const gain = bust ? -rec.visitPoints : dart.points;
  const visitPoints = rec.visitPoints + gain;
  const leg = { darts: rec.leg.darts + 1, points: rec.leg.points + gain };
  if (rec.mode !== 'x01') return { ...rec, visitPoints, leg };
  const { stats, coins } = rec.tally;
  return {
    ...rec,
    visitPoints,
    leg,
    tally: {
      ...rec.tally,
      coins: coins + (checkout && visitPoints >= HIGH_FINISH ? FEAT_COINS.highFinish : 0),
      stats: {
        ...stats,
        darts: stats.darts + 1,
        points: stats.points + gain,
        checkoutDarts: stats.checkoutDarts + (couldFinish ? 1 : 0),
        checkouts: stats.checkouts + (checkout ? 1 : 0),
        highestCheckout: checkout ? Math.max(stats.highestCheckout, visitPoints) : stats.highestCheckout,
        busts: stats.busts + (bust ? 1 : 0),
        bounces: stats.bounces + (dart.bounced ? 1 : 0)
      }
    }
  };
};

/** Zählt den Zuwachs für einen Modus. */
const countMode = (rec: Recorder, add: { played: number; won: number }): Recorder => {
  // Einwerfen und Probewurf sind kein Match, auch wenn der Probewurf ein Ende hat.
  if (rec.mode === 'practice') return rec;
  const { stats } = rec.tally;
  const old = stats.perMode[rec.mode] ?? { played: 0, won: 0 };
  const perMode = { ...stats.perMode, [rec.mode]: { played: old.played + add.played, won: old.won + add.won } };
  return { ...rec, tally: { ...rec.tally, stats: { ...stats, perMode } } };
};

const closeVisit = (rec: Recorder, points: number): Recorder => {
  const closed = { ...rec, closed: true, visitPoints: 0 };
  if (rec.mode !== 'x01') return closed;
  const { stats, coins } = rec.tally;
  const is180 = points === 180;
  return {
    ...closed,
    tally: {
      ...rec.tally,
      coins: coins + (is180 ? FEAT_COINS.oneEighty : 0),
      stats: { ...stats, count180: stats.count180 + (is180 ? 1 : 0), highestVisit: Math.max(stats.highestVisit, points) }
    }
  };
};

const closeLeg = (rec: Recorder, won: boolean): Recorder => {
  const { mixed: _mixed, ...pure } = rec;
  const closed: Recorder = { ...pure, closed: true, leg: { darts: 0, points: 0 } };
  if (rec.mode !== 'x01') return closed;
  const { stats, legs } = rec.tally;
  return {
    ...closed,
    tally: {
      ...rec.tally,
      legs: [...legs, { ...rec.legBase, ...rec.leg, won }],
      // Allein gibt es weder Sieg noch Niederlage.
      stats: rec.duel ? { ...stats, legsWon: stats.legsWon + (won ? 1 : 0), legsLost: stats.legsLost + (won ? 0 : 1) } : stats
    }
  };
};

const apply = (rec: Recorder, effect: FlowEffect): Recorder => {
  const { set } = rec.tally;
  switch (effect.t) {
    case 'dartScored':
      return effect.seat === rec.seat ? score(withDart(rec, effect.settled), effect.dart, effect.verdict, effect.couldFinish) : rec;
    case 'visitClosed':
      return effect.seat === rec.seat ? closeVisit(withSet(rec, addVisit(set, effect.score)), effect.score) : rec;
    case 'unitWon':
      return effect.seat === rec.seat ? closeLeg(withSet(rec, addLeg(set, effect.darts, effect.unfinished || rec.mixed ? null : rec.bestKey)), true) : closeLeg(rec, false);
    case 'matchWon':
      return effect.seat === rec.seat && (rec.duel || rec.mode !== 'x01') ? countMode(rec, { played: 0, won: 1 }) : rec;
    case 'phase':
      return effect.phase === 'result' ? countMode(rec, { played: 1, won: 0 }) : rec;
    default:
      return rec;
  }
};

const facesAfter = (rec: Recorder, effect: FlowEffect): number => {
  if (effect.t === 'dartScored' && effect.seat === rec.seat) return rec.faces + effect.settled.settled.score;
  return effect.t === 'visitClosed' ? 0 : rec.faces;
};

/** Vervielfachte oder verspielte Punkte der Automatenspiele sind keine echte Aufnahme. Dort zählen die getroffenen Felder. */
const honest = (rec: Recorder, effect: FlowEffect): FlowEffect =>
  effect.t === 'visitClosed' && effect.seat === rec.seat && !['x01', 'practice', 'countup'].includes(rec.mode) ? { ...effect, score: rec.faces } : effect;

/** Verarbeitet einen Effekt des Ablaufs. Würfe von Gast und Bot ändern nichts. */
export const record = (rec: Recorder, raw: FlowEffect): Recorder => {
  const effect = honest(rec, raw);
  const done = apply(rec, effect);
  const faces = facesAfter(rec, raw);
  const next = faces === done.faces ? done : { ...done, faces };
  const steps = goalById(rec.goalId ?? '')?.count(effect, rec.seat, rec.duel) ?? 0;
  return steps === 0 ? next : { ...next, tally: { ...next.tally, goalSteps: next.tally.goalSteps + steps } };
};

/**
 * Nach `record` fragen und dann buchen. Erst beim Phasenwechsel, denn der Leg-Gewinn kommt nach dem Ende der Aufnahme
 * und ginge sonst verloren, wenn die App zwischen zwei Legs geschlossen wird. Nie mitten in der eigenen Aufnahme, außer beim Abbruch.
 */
export const isDue = (rec: Recorder, effect: FlowEffect): boolean =>
  effect.t === 'phase' && (rec.closed || effect.phase === 'result' || effect.phase === 'aborted');

const luckOf = (gear: Gear | undefined, { seats }: MatchState, own: Seat): number =>
  gear?.trait === 'gluecksbringer' && seats.some(({ rivalId }, i) => i !== own && rivalId !== null) ? TRAIT_EFFECT.gluecksbringer.coins[gear.traitUp ? 1 : 0] : 0;

/** Ab jetzt zählt alles für ein anderes Set. Ein Leg mit zwei Sets ist für keines eine Bestmarke. */
export const withDarts = (rec: Recorder, state: MatchState): Recorder => {
  const { gear } = state.seats[rec.seat];
  return { ...rec, setId: gear?.set ?? null, luck: luckOf(gear, state, rec.seat), ...(rec.leg.darts > 0 && { mixed: true as const }) };
};

/**
 * Beginnt bei jedem Match und nach dem Weiterspielen eines gespeicherten. `null`, wenn der Besitzer nicht mitspielt.
 * Gebucht wird nach jeder Aufnahme, deshalb fehlen nach einem Neustart nur die Darts der offenen. Sie werden hier nachgeholt,
 * außer für Tagesziel und Dart-Set, denn der Stand kennt ihre Zielpunkte nicht mehr.
 */
export const startRecorder = (state: MatchState, setup: RecorderSetup): Recorder | null => {
  const seat = state.seats.findIndex((entry) => entry.profile === 'owner') as Seat | -1;
  // Übungen haben eigene Sterne und sollen die Quoten nicht verzerren.
  if (seat < 0 || state.format.mode === 'drill') return null;
  const own = seat as Seat;
  const others = state.seats.filter((_, i) => i !== own);
  // In einer Runde gibt es keinen einzelnen Gegner, der ins Protokoll gehört.
  const other = others.length === 1 ? others[0] : null;
  const key = bestKey(state.format);
  const { gear } = state.seats[own];
  const rec: Recorder = {
    ...setup,
    seat: own,
    setId: gear?.set ?? null,
    luck: luckOf(gear, state, own),
    mode: state.format.mode,
    duel: others.length > 0,
    board: boardOf(state.format),
    bestKey: hasHeadStart(state, own) ? null : key,
    closed: false,
    legBase: {
      day: setup.day,
      mode: key ?? state.format.mode,
      assist: setup.assist,
      opponent: other?.rivalId ?? null,
      offset: other?.strengthOffset ?? 0,
      darts: 0,
      points: 0,
      won: false
    },
    leg: { darts: 0, points: 0 },
    visitPoints: 0,
    faces: 0,
    tally: emptyTally()
  };
  if (state.format.mode !== 'x01' || state.phase === 'unitEnd') return rec;

  const { cfg, rests, visit } = state.mode as X01State;
  const open = state.seat === own && ['aiming', 'flight', 'landed'].includes(state.phase) ? state.visitDarts : [];
  const restBefore = open.length > 0 ? visit.startRest : rests[own];
  const resumed: Recorder = { ...rec, leg: { darts: state.unitDarts[own] - open.length, points: (state.format.rests?.[own] ?? cfg.start) - restBefore } };
  return open.reduce(
    ({ rec: current, at }, dart) => {
      const step = applyDart(cfg, at, dart);
      return { rec: score(current, dart, step.verdict, isFinishDart(at.rest, cfg.out)), at: step.visit };
    },
    { rec: resumed, at: beginVisit(restBefore) }
  ).rec;
};

/** Nach dem Buchen weitermachen. Offene Aufnahme und offenes Leg bleiben erhalten. */
export const emptied = (rec: Recorder): Recorder => ({ ...rec, closed: false, tally: emptyTally() });

export const addStats = (total: LifetimeStats, add: LifetimeStats): LifetimeStats => {
  const perMode = { ...total.perMode };
  for (const [mode, { played, won }] of Object.entries(add.perMode)) {
    const old = perMode[mode] ?? { played: 0, won: 0 };
    perMode[mode] = { played: old.played + played, won: old.won + won };
  }
  return {
    darts: total.darts + add.darts,
    points: total.points + add.points,
    legsWon: total.legsWon + add.legsWon,
    legsLost: total.legsLost + add.legsLost,
    checkoutDarts: total.checkoutDarts + add.checkoutDarts,
    checkouts: total.checkouts + add.checkouts,
    count180: total.count180 + add.count180,
    highestVisit: Math.max(total.highestVisit, add.highestVisit),
    highestCheckout: Math.max(total.highestCheckout, add.highestCheckout),
    busts: total.busts + add.busts,
    bounces: total.bounces + add.bounces,
    perMode
  };
};

/** Anteil der Darts auf ein mögliches Finish, die das Leg beendet haben. `null` ohne solche Darts. */
export const finishRate = (stats: LifetimeStats): number | null =>
  stats.checkoutDarts === 0 ? null : stats.checkouts / stats.checkoutDarts;
