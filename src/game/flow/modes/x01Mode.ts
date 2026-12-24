import { isFinishDart } from '../../rules/checkout';
import { applyDart, beginVisit, type X01Config, type X01Visit } from '../../rules/x01';
import type { ModeEngine } from '../modeEngine';

export interface X01State {
  cfg: X01Config;
  /** Aktueller Rest je Platz, auch mitten in der Aufnahme. */
  rests: number[];
  visit: X01Visit;
}

export const x01Mode: ModeEngine<X01State> = {
  id: 'x01',
  init: (format, seats) => {
    const cfg: X01Config = { start: format.start ?? 501, out: format.out ?? 'double' };
    return { cfg, rests: Array.from({ length: seats }, () => cfg.start), visit: beginVisit(cfg.start) };
  },
  beginVisit: (state, seat) => ({ ...state, visit: beginVisit(state.rests[seat]) }),
  applyDart: (state, seat, dart) => {
    const { visit, verdict, visitOver } = applyDart(state.cfg, state.visit, dart);
    return {
      state: { ...state, visit, rests: state.rests.map((rest, i) => (i === seat ? visit.rest : rest)) },
      verdict,
      visitOver,
      unitWonBy: verdict.kind === 'checkout' ? seat : null,
      sessionOver: false,
      couldFinish: isFinishDart(state.visit.rest, state.cfg.out)
    };
  },
  leader: (state) => state.rests.indexOf(Math.min(...state.rests))
};
