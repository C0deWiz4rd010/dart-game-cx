import { isFinishDart, isOddField, type AimRule } from '../../rules/checkout';
import { DARTS_PER_VISIT, applyDart, beginVisit, type X01Config, type X01Visit } from '../../rules/x01';
import { hasRule } from '../../career/house';
import type { ModeEngine } from '../modeEngine';

export interface X01State {
  cfg: X01Config;
  /** Aktueller Rest je Platz, auch mitten in der Aufnahme. */
  rests: number[];
  visit: X01Visit;
  /** Wer schon sein Doppel getroffen hat. Nur mit Doppel-In vorhanden. */
  open?: boolean[];
  /** Nur Doppel zählen, das ganze Match lang. */
  only?: 'double';
  /** Hausregel: Für diesen Platz zählen nur ungerade Zahlen. */
  odd?: number;
}

/** Womit dieser Platz ausmachen darf. */
export const aimRule = ({ cfg, odd }: X01State, seat: number): AimRule => (odd === seat ? `odd:${cfg.out}` : cfg.out);

/** Gerade zählt nur ein Doppel. */
export const isShut = ({ open, only }: X01State, seat: number): boolean => only === 'double' || (open !== undefined && !open[seat]);

export const x01Mode: ModeEngine<X01State> = {
  id: 'x01',
  init: (format, seats) => {
    const cfg: X01Config = { start: format.start ?? 501, out: format.out ?? 'double', ...(format.in && { in: format.in }) };
    const rests = Array.from({ length: seats }, (_, seat) => format.rests?.[seat] ?? cfg.start);
    return { cfg, rests, visit: beginVisit(rests[0]), ...(format.only && { only: format.only }), ...(format.house && hasRule(format, 'odd', format.house.seat) && { odd: format.house.seat }), ...(format.in && { open: Array.from({ length: seats }, () => false) }) };
  },
  beginVisit: (state, seat) => ({ ...state, visit: beginVisit(state.rests[seat]) }),
  applyDart: (state, seat, dart) => {
    const shut = isShut(state, seat);
    if ((shut && !dart.isDouble) || (state.odd === seat && dart.points > 0 && !isOddField(dart.fieldId))) {
      const visit = { ...state.visit, darts: [...state.visit.darts, dart] };
      return { state: { ...state, visit }, verdict: { kind: 'miss' }, visitOver: visit.darts.length >= DARTS_PER_VISIT, unitWonBy: null, sessionOver: false, points: 0 };
    }
    const { visit, verdict, visitOver } = applyDart(state.cfg, state.visit, dart);
    return {
      state: { ...state, visit, rests: state.rests.map((rest, i) => (i === seat ? visit.rest : rest)), ...(shut && state.open && { open: state.open.map((open, i) => open || i === seat) }) },
      verdict: shut && !state.only && verdict.kind === 'scored' ? { kind: 'hit' } : verdict,
      visitOver,
      unitWonBy: verdict.kind === 'checkout' ? seat : null,
      sessionOver: false,
      couldFinish: (!shut || state.only !== undefined) && isFinishDart(state.visit.rest, aimRule(state, seat))
    };
  },
  leader: (state) => state.rests.indexOf(Math.min(...state.rests))
};
