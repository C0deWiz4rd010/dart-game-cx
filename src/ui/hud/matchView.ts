import type { OutRule } from '../../game/rules/x01';
import type { FlowEffect, MatchState, Seat } from '../../game/flow/matchFlow';
import { timeLeftMs } from '../../game/flow/matchFlow';
import { engineFor } from '../../game/flow/matchSetup';
import type { ChallengeState } from '../../game/flow/modes/challengeMode';
import type { X01State } from '../../game/flow/modes/x01Mode';
import { threeDartAverage } from '../../game/rules/average';
import { fieldById, type FieldId } from '../../game/rules/board';
import { bestRoute, setupTarget } from '../../game/rules/checkout';
import { DARTS_PER_VISIT } from '../../game/rules/x01';
import { de, fieldName } from '../strings.de';
import type { Message } from './messageQueue';

export interface HudSide {
  name: string;
  score: string;
  note: string;
  units: number;
  rivalId: string | null;
}

export interface HudModel {
  sides: HudSide[];
  active: Seat;
  /** Ab zwei Legs zum Sieg zeigt die Leiste gewonnene Legs an. */
  unitsToWin: number;
  title: string;
  info: string;
  darts: string[];
  sum: string;
  /** Vorschlag für den nächsten eigenen Dart, z. B. `T20 T20 Bull`. */
  tip: string;
}

/** So stehen Felder auf der Tafel: 20, T20, D16, 25, Bull. */
export const shortField = (id: FieldId): string => {
  if (id === 'D25') return 'Bull';
  if (id === 'MISS') return de.hud.miss;
  return id.startsWith('S') ? id.slice(1) : id;
};

const isHumanTurn = (state: MatchState): boolean => state.seats[state.seat].kind === 'human';

const visitOver = (state: MatchState): boolean =>
  ['visitEnd', 'unitEnd', 'result', 'aborted'].includes(state.phase) || (state.outcome?.visitOver ?? false);

export const finishTip = (state: MatchState): string => {
  if (state.format.mode !== 'x01' || !isHumanTurn(state) || visitOver(state)) return '';
  const { rests, cfg } = state.mode as X01State;
  const rest = rests[state.seat];
  const left = DARTS_PER_VISIT - state.visitDarts.length;
  const route = bestRoute(rest, left, cfg.out);
  if (route) return route.darts.map(shortField).join('  ');
  // Mit dem letzten Dart lässt sich noch ein bequemes Finish stellen.
  const setup = left === 1 ? setupTarget(rest, cfg.out) : null;
  return setup ? de.hud.setup(shortField(setup)) : '';
};

const scoreOf = (state: MatchState, seat: number): string => {
  if (state.format.mode === 'x01') return String((state.mode as X01State).rests[seat]);
  if (state.format.mode === 'challenge') return String((state.mode as ChallengeState).streak);
  return String(state.stats[seat].points);
};

const infoOf = (state: MatchState): string => {
  const { format } = state;
  if (format.mode === 'challenge') {
    const left = timeLeftMs(state, engineFor('challenge')) ?? 0;
    const { target, dartsLeft } = state.mode as ChallengeState;
    return de.hud.challenge(fieldName(fieldById(target)), Math.ceil(left / 1000), dartsLeft);
  }
  if (state.unitsToWin > 1) return de.hud.leg([...state.unitsWon], state.unitsToWin);
  return de.hud.visit(Math.floor(state.visitNo / state.seats.length) + 1);
};

export const matchTitle = ({ format }: Pick<MatchState, 'format'>): string =>
  format.mode === 'x01' ? `${format.start} · ${de.hud.out[format.out ?? 'double']}` : de.modeNames[format.mode];

export const hudModel = (state: MatchState): HudModel => ({
  sides: state.seats.map((seat, i) => {
    const { darts, points } = state.stats[i];
    return {
      name: seat.name,
      score: scoreOf(state, i),
      note: darts > 0 ? de.hud.average(threeDartAverage([{ points, dartsThrown: darts }])) : '',
      units: state.unitsWon[i],
      rivalId: seat.rivalId
    };
  }),
  active: state.seat,
  unitsToWin: state.unitsToWin,
  title: matchTitle(state),
  info: infoOf(state),
  darts: state.visitDarts.map((dart) => (dart.bounced ? de.hud.bounced : shortField(dart.fieldId))),
  sum: state.visitDarts.length > 0 ? String(state.outcome?.verdict.kind === 'bust' ? 0 : state.visitDarts.reduce((sum, dart) => sum + dart.points, 0)) : '',
  tip: finishTip(state)
});

const restOf = (state: MatchState, seat: Seat): string =>
  state.format.mode === 'x01' ? de.msg.rest((state.mode as X01State).rests[seat]) : '';

/** Übersetzt Ereignisse des Ablaufs in Meldungen. `note` erklärt den eigenen Wurf. */
export const messageFor = (effect: FlowEffect, state: MatchState, note = ''): Message | null => {
  switch (effect.t) {
    case 'phase': {
      const tip = effect.phase === 'aiming' && state.dartInVisit === 0 && state.format.mode === 'x01' ? finishTip(state) : '';
      return tip ? { kind: 'finishChance', text: de.msg.finishChance((state.mode as X01State).rests[state.seat]), sub: tip } : null;
    }
    case 'dartScored': {
      const { verdict, dart } = effect;
      if (verdict.kind === 'bust') return { kind: 'bust', text: de.msg.bust, sub: de.msg.bustReason[verdict.reason] };
      if (verdict.kind === 'checkout') return null;
      if (dart.bounced) return { kind: 'bounceOut', text: de.msg.bounce, sub: note };
      if (verdict.kind === 'hit') return { kind: 'dart', text: de.msg.targetHit, sub: note };
      if (dart.fieldId === 'MISS') return { kind: 'dart', text: effect.settled.settled.kind === 'off' ? de.msg.off : de.msg.miss, sub: note };
      return { kind: 'dart', text: de.msg.points(fieldName(fieldById(dart.fieldId)), dart.points), sub: note };
    }
    case 'visitClosed':
      if (effect.bust || state.format.mode === 'challenge' || state.phase === 'result' || state.phase === 'unitEnd') return null;
      return effect.score === 180
        ? { kind: 'oneEighty', text: '180!', sub: restOf(state, effect.seat) }
        : { kind: 'visitTotal', text: de.msg.visit(effect.score), sub: restOf(state, effect.seat) };
    case 'unitWon':
      return state.phase === 'unitEnd' ? { kind: 'legWin', text: de.msg.legWon(state.seats[effect.seat].name), sub: de.msg.inDarts(effect.darts) } : null;
    case 'matchWon':
      return {
        kind: 'matchWin',
        text: state.seats.length > 1 ? de.msg.matchWon(state.seats[effect.seat].name) : de.msg.legDone(state.format.start ?? 0),
        sub: de.msg.inDarts(state.unitDarts[effect.seat])
      };
    case 'timeUp':
      return { kind: 'dart', text: de.msg.timeUp };
    default:
      return null;
  }
};

/** Schlüssel eines Formats wie `x01:501:double` in Worten. */
export const formatName = (key: string): string => {
  const [mode, start, out] = key.split(':');
  return mode === 'x01' ? `${start} ${de.hud.out[out as OutRule] ?? ''}`.trim() : (de.modeNames[mode] ?? mode);
};
