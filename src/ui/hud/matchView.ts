import { isArcadeMode } from '../../game/flow/modes/arcadeModes';
import type { DrillState } from '../../game/flow/modes/drillMode';
import { medalText } from '../texts/medals';
import { arcadeModesText } from '../texts/arcadeModes';
import { trainingText } from '../texts/training';
import type { EchoState } from '../../game/flow/modes/night/echoMode';
import { arcadeGain, arcadeLoss, calledField, arcadeSpeech, arcadeTip, bankLabel } from './arcadeViews';
import type { TallyCell } from './modeView';
import type { PlaqueModel } from './plaque';
import { countsPoints, dartText, dartsLeft, modeInfo, modeRound, restOf, sideNote, sideScore, tallyOf } from './modeView';
import { DARTS_PER_VISIT, type OutRule, type ScoredDart } from '../../game/rules/x01';
import type { FlowEffect, MatchState, Playoff, Seat } from '../../game/flow/matchFlow';
import { timeLeftMs } from '../../game/flow/matchFlow';
import { hasRule } from '../../game/career/house';
import { houseText } from '../texts/house';
import { taleText } from '../texts/tale';
import { isShut, type X01State } from '../../game/flow/modes/x01Mode';
import { engineFor } from '../../game/flow/matchSetup';
import type { ChallengeState } from '../../game/flow/modes/challengeMode';
import { threeDartAverage } from '../../game/rules/average';
import { fieldById, isDarkSegment, type Field, type FieldId } from '../../game/rules/board';
import { planField, planRoute } from '../../game/flow/rest';
import { styleAt } from '../../game/flow/spark';
import { fitsStyle } from '../../game/rpg/style';
import { styleText } from '../texts/style';
import type { SparkModel } from './sparkButton';
import { setupTarget } from '../../game/rules/checkout';
import { strings, fieldName } from '../strings';
import type { Settled } from '../../game/throw/settleLanding';
import type { Message } from './messageQueue';

export interface HudSide {
  name: string;
  score: string;
  note: string;
  units: number;
  rivalId: string | null;
  /** Angesteckte Orden. */
  pins: readonly string[];
  /** Titel, leer ohne. */
  rank: string;
}

/** Ein geworfener Dart in der Leiste. */
export interface HudDart {
  text: string;
  /** Bestimmt Farbe und Zeichen des Schilds. */
  kind: 'single' | 'double' | 'triple' | 'outerBull' | 'bull' | 'miss' | 'bounce';
  /** Dunkles Segment wie die 20, sonst hell wie die 1. */
  dark: boolean;
  /** Was er gebracht hat, leer in Modi ohne Punkte. */
  points: string;
}

export interface HudModel {
  plaque: PlaqueModel;
  /** Am Automaten zeigt die Punktanzeige über der Scheibe dasselbe noch einmal groß. */
  edart: boolean;
  sides: HudSide[];
  active: Seat;
  /** Ab zwei Legs zum Sieg zeigt die Leiste gewonnene Legs an. */
  unitsToWin: number;
  darts: HudDart[];
  /** So viele Darts hat eine Aufnahme. */
  slots: number;
  sum: string;
  /** Vorschlag für den nächsten eigenen Dart, z. B. `T20 T20 Bull`. */
  tip: string;
  /** Derselbe Vorschlag als Felder, leer ohne Weg auf null. */
  route: readonly FieldId[];
  /** Diese Aufnahme zählt nicht. */
  bust: boolean;
  /** Hinweis für Vorleseprogramme, `null` heißt wie `tip`. */
  spoken: string | null;
  /** Knopf zum Sichern, leer ohne etwas im Topf. */
  bank: string;
  /** Kniff des Spielstils, `null` ohne Stil. */
  spark: SparkModel | null;
  /** Tafel mit den Marken, nur bei Cricket. */
  tally: TallyCell[] | null;
}

/** So stehen Felder auf der Tafel: 20, T20, D16, 25, Bull. */
export const shortField = (id: FieldId): string => {
  if (id === 'D25') return 'Bull';
  if (id === 'MISS') return strings.hud.miss;
  return id.startsWith('S') ? id.slice(1) : id;
};

const isHumanTurn = (state: MatchState): boolean => state.seats[state.seat].kind === 'human';

const visitOver = (state: MatchState): boolean =>
  ['visitEnd', 'unitEnd', 'result', 'aborted'].includes(state.phase) || (state.outcome?.visitOver ?? false);

/** Der Mensch am Zug könnte jetzt an ein Finish denken. */
const mayFinish = (state: MatchState): boolean =>
  isHumanTurn(state) && !visitOver(state) && !state.playoff && !(state.format.mode === 'x01' && isShut(state.mode as X01State, state.seat));

const finishRoute = (state: MatchState): readonly FieldId[] => (mayFinish(state) && planRoute(state)) || [];

export const finishTip = (state: MatchState): string => {
  const aim = restOf(state, state.seat);
  if (!aim || !mayFinish(state)) return '';
  const left = dartsLeft(state);
  const route = finishRoute(state);
  if (route.length > 0) return route.map(shortField).join('  ');
  // Mit dem letzten Dart lässt sich noch ein bequemes Finish stellen.
  // Im Finish-Training gibt es keine nächste Aufnahme, dort hilft Stellen nichts.
  const setup = left === 1 && state.format.mode === 'x01' ? setupTarget(aim.rest, aim.out) : null;
  return setup ? strings.hud.setup(shortField(setup)) : '';
};

const hudDart = ({ fieldId: hit, bounced, points }: ScoredDart, at: number, state: MatchState): HudDart => {
  const fieldId = calledField(state, at, hit);
  const { ring, segment } = fieldById(fieldId);
  const scored = !state.playoff && (countsPoints(state.format.mode) || state.format.mode === 'finish');
  return {
    text: bounced ? strings.hud.bounced : shortField(fieldId),
    kind: bounced ? 'bounce' : ring,
    dark: isDarkSegment(segment),
    points: scored && !bounced && points > 0 ? String(points) : ''
  };
};

/** Im Stechen: Millimeter bis zur Mitte, `?` vor dem Wurf, `–` für alle, die nicht mehr mitmachen. */
const playoffScore = ({ seats, mm }: Playoff, seat: number): string => {
  const at = mm[seats.indexOf(seat)];
  if (at === undefined) return '–';
  return at === null ? '?' : at < 900 ? String(Math.round(at)) : '×';
};

export const scoreOf = (state: MatchState, seat: number): string => {
  if (state.playoff) return playoffScore(state.playoff, seat);
  if (state.format.mode === 'x01') return String(restOf(state, seat)?.rest);
  if (state.format.mode === 'challenge') return String((state.mode as ChallengeState).streak);
  return sideScore(state, seat) ?? String(state.stats[seat].points);
};

const infoOf = (state: MatchState): string => {
  const { format } = state;
  if (format.mode === 'challenge' && !state.playoff) {
    const left = timeLeftMs(state, engineFor('challenge')) ?? 0;
    const { target, dartsLeft } = state.mode as ChallengeState;
    return strings.hud.challenge(fieldName(fieldById(target)), Math.ceil(left / 1000), dartsLeft);
  }
  const own = modeInfo(state);
  if (own !== null) return own;
  if (state.unitsToWin > 1) return strings.hud.leg([...state.unitsWon], state.unitsToWin);
  return strings.hud.visit(Math.floor(state.visitNo / state.seats.length) + 1);
};

export const matchTitle = ({ format }: Pick<MatchState, 'format'>): string => {
  if (format.mode === 'drill') return trainingText.drills[format.drill ?? 'auge'].name;
  if (format.mode !== 'x01') return strings.modeNames[format.mode];
  return `${format.board === 'soft' ? 'E-' : ''}${format.start} · ${format.in ? `${strings.hud.in} · ` : ''}${strings.hud.out[format.out ?? 'double']}`;
};

const plaqueOf = (state: MatchState): PlaqueModel => {
  const { format, unitsWon, unitsToWin, playoff } = state;
  const { mode } = format;
  const base = { mode, soft: format.board === 'soft', info: infoOf(state), out: null, legs: null, round: null, tag: '' };
  if (playoff) return { ...base, mode: 'finish', name: strings.hud.playoff };
  const legs = unitsToWin > 1 ? { won: [...unitsWon], toWin: unitsToWin } : null;
  if (mode !== 'x01') return { ...base, legs, name: matchTitle(state), round: modeRound(state) };
  const out = format.out ?? 'double';
  return { ...base, legs, out, name: String(format.start), tag: `${format.in ? `${strings.hud.in} · ` : ''}${strings.hud.out[out]}` };
};

/** Der Knopf bleibt auch stehen, während andere werfen. */
const sparkOf = ({ spark, seats, seat, phase, playoff }: MatchState): SparkModel | null => {
  const at = seats.findIndex(({ gear }) => gear?.style);
  const style = seats[at]?.gear?.style;
  return spark && style && !playoff ? { style, charge: spark.charge, armed: spark.armed, usable: seat === at && phase === 'aiming' } : null;
};

/** Name des scharfen Kniffs mit dem Feld, für das er gilt. */
export const sparkLabel = (state: MatchState, aimed: Field): string | null => {
  const style = styleAt(state);
  if (!style) return null;
  const { trick } = styleText.list[style];
  const plan = planField(state);
  if (style === 'showman') return styleText.armed(trick, fitsStyle(style, aimed, plan) ? fieldName(aimed) : styleText.bold);
  return style === 'rechner' && plan !== null ? styleText.armed(trick, fitsStyle(style, aimed, plan) ? fieldName(aimed) : styleText.only(fieldName(fieldById(plan)))) : trick;
};

export const hudModel = (state: MatchState): HudModel => ({
  edart: state.format.board === 'soft',
  sides: state.seats.map((seat, i) => {
    const { darts, points } = state.stats[i];
    return {
      name: seat.name,
      score: scoreOf(state, i),
      note: sideNote(state, i) ?? (darts > 0 && countsPoints(state.format.mode) ? strings.hud.average(threeDartAverage([{ points, dartsThrown: darts }])) : ''),
      units: state.unitsWon[i],
      rivalId: seat.rivalId,
      pins: seat.honour?.pins ?? [],
      rank: seat.honour?.title ? medalText.titleOf(seat.honour.title) : ''
    };
  }),
  active: state.seat,
  unitsToWin: state.unitsToWin,
  plaque: plaqueOf(state),
  slots: state.playoff ? 1 : DARTS_PER_VISIT,
  darts: state.visitDarts.map((dart, at) => hudDart(dart, at, state)),
  bust: state.outcome?.verdict.kind === 'bust',
  sum: state.visitDarts.length > 0 && !state.playoff && (countsPoints(state.format.mode) || state.format.mode === 'finish') ? String(state.outcome?.verdict.kind === 'bust' ? 0 : state.visitDarts.reduce((sum, dart) => sum + dart.points, 0)) : '',
  route: finishRoute(state),
  tip: finishTip(state) || arcadeTip(state),
  spoken: arcadeSpeech(state),
  bank: bankLabel(state),
  spark: sparkOf(state),
  tally: tallyOf(state)
});

export interface HitPop {
  text: string;
  /** 0 einfach, 1 Doppel oder Triple, 2 ab 50 Punkten */
  level: 0 | 1 | 2;
}

/** Was am Einschlag kurz aus der Scheibe springt. Fehlwürfe und Überwerfen erklärt schon die Meldung. */
export const hitPop = ({ kind, field, score, point }: Settled, state: MatchState): HitPop | null => {
  if (state.playoff) return kind === 'stuck' ? { text: strings.hud.fromBull(Math.hypot(point.x, point.y)), level: field.segment === 25 ? 2 : 0 } : null;
  if (state.format.mode === 'drill') {
    const { last } = state.mode as DrillState;
    return last > 0 ? { text: `+${last}`, level: last > 2 ? 2 : last > 1 ? 1 : 0 } : null;
  }
  if (kind !== 'stuck' || field.ring === 'miss' || state.outcome?.verdict.kind === 'bust') return null;
  // Vor dem Doppel-In zählt der Treffer noch nicht.
  if (state.format.mode === 'x01' && state.outcome?.verdict.kind === 'miss') return { text: shortField(field.id), level: 0 };
  const gain = arcadeGain(state, state.visitDarts[state.visitDarts.length - 1]);
  if (gain) return { text: gain, level: Number(gain) >= 50 ? 2 : field.ring === 'single' ? 0 : 1 };
  const echo = state.format.mode === 'echo' ? (state.mode as EchoState).echoes[state.seat].find(({ at }) => at === field.segment) : undefined;
  if (echo && !echo.swarm) return { text: arcadeModesText.echo.off(echo.steps), level: echo.steps <= 2 ? 1 : 0 };
  const points = countsPoints(state.format.mode) || state.format.mode === 'finish';
  return { text: points ? String(score) : shortField(field.id), level: score >= 50 ? 2 : field.ring === 'single' ? 0 : 1 };
};

const restText = (state: MatchState, seat: Seat): string => (state.format.mode === 'x01' ? strings.msg.rest(restOf(state, seat)?.rest ?? 0) : '');

/** Allein gibt es keinen Gegner zu besiegen, nur eine Aufgabe zu schaffen. */
export const soloWin = ({ format }: Pick<MatchState, 'format'>): string => (isArcadeMode(format.mode) || format.mode === 'drill' ? arcadeModesText.solo : format.mode === 'clock' ? strings.msg.clockDone : strings.msg.legDone(format.start ?? 0));

/** Übersetzt Ereignisse des Ablaufs in Meldungen. `note` erklärt den eigenen Wurf. */
export const messageFor = (effect: FlowEffect, state: MatchState, note = '', before: MatchState | null = null): Message | null => {
  const { mode } = state.format;
  switch (effect.t) {
    case 'phase': {
      const tip = effect.phase === 'aiming' && state.dartInVisit === 0 ? finishTip(state) : '';
      const rest = restOf(state, state.seat)?.rest ?? 0;
      return tip ? { kind: 'finishChance', text: mode === 'finish' ? strings.msg.finishTask(rest) : strings.msg.finishChance(rest), sub: tip } : null;
    }
    case 'dartScored': {
      const { verdict, dart } = effect;
      if (verdict.kind === 'bust') return { kind: 'bust', text: strings.msg.bust, sub: strings.msg.bustReason[verdict.reason] };
      // Bei x01 folgt der Sieg als eigene Meldung.
      if (verdict.kind === 'checkout') return mode === 'finish' ? { kind: 'legWin', text: strings.msg.finishSolved, sub: strings.msg.inDarts(state.visitDarts.length) } : null;
      const lost = dart.bounced || dart.fieldId === 'MISS' ? arcadeLoss({ state, seat: effect.seat, dart, hit: false, before }) : null;
      if (lost !== null) return { kind: 'dart', text: lost, sub: dart.bounced ? strings.msg.bounce : note };
      if (dart.bounced) return { kind: 'bounceOut', text: strings.msg.bounce, sub: note };
      if (dart.fieldId === 'MISS') return { kind: 'dart', text: effect.settled.settled.kind === 'off' ? strings.msg.off : strings.msg.miss, sub: note };
      const own = dartText(state, effect.seat, dart, verdict.kind === 'hit', before);
      if (own !== null) return { kind: 'dart', text: own, sub: mode === 'x01' && verdict.kind === 'miss' ? (state.format.only ? taleText.rules.only : hasRule(state.format, 'odd', effect.seat) ? houseText.even : strings.msg.shutText) : note };
      return { kind: 'dart', text: strings.msg.points(fieldName(fieldById(dart.fieldId)), dart.points), sub: note };
    }
    case 'visitClosed':
      if (mode === 'finish') return effect.bust || state.outcome?.verdict.kind === 'checkout' ? null : { kind: 'visitTotal', text: strings.msg.finishMissed, sub: strings.msg.rest(restOf(state, effect.seat)?.rest ?? 0) };
      if (effect.bust || !countsPoints(mode) || state.phase === 'result' || state.phase === 'unitEnd') return null;
      return effect.score === 180
        ? { kind: 'oneEighty', text: '180!', sub: restText(state, effect.seat) }
        : { kind: 'visitTotal', text: strings.msg.visit(effect.score), sub: restText(state, effect.seat) };
    case 'unitWon':
      return state.phase === 'unitEnd' ? { kind: 'legWin', text: strings.msg.legWon(state.seats[effect.seat].name), sub: strings.msg.inDarts(effect.darts) } : null;
    case 'matchWon':
      return {
        kind: 'matchWin',
        text: state.seats.length > 1 ? strings.msg.matchWon(state.seats[effect.seat].name) : soloWin(state),
        sub: strings.msg.inDarts(state.unitDarts[effect.seat])
      };
    case 'playoff':
      return { kind: 'visitTotal', text: effect.round > 1 ? strings.msg.playoffAgain : strings.msg.playoff, sub: strings.msg.playoffText };
    case 'playoffDart':
      return { kind: 'dart', text: strings.msg.playoffDart(effect.mm), sub: note };
    case 'banked':
      return { kind: 'visitTotal', text: arcadeModesText.banked(effect.points) };
    case 'timeUp':
      return { kind: 'dart', text: strings.msg.timeUp };
    default:
      return null;
  }
};

/** Schlüssel eines Formats wie `x01:501:double` oder `x01:501:double:soft` in Worten. */
export const formatName = (key: string): string => {
  const all = key.split(':');
  const soft = all.includes('soft');
  const [mode, start, out] = all.filter((part) => part !== 'soft' && part !== 'in');
  const opening = all.includes('in') ? `${strings.hud.in} ` : '';
  const name = mode === 'x01' ? `${start} ${opening}${strings.hud.out[out as OutRule] ?? ''}`.trim() : (strings.modeNames[mode] ?? mode);
  return soft && !isArcadeMode(mode) ? `E-Dart ${name}` : name;
};
