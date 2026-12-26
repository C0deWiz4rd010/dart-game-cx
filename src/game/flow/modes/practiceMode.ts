import type { PointMm } from '../../rules/board';
import type { ModeEngine } from '../modeEngine';

/** Beim Probewurf: was noch bleibt und wo die Darts gelandet sind. Freies Werfen ohne Ende kennt keinen Zustand. */
export type PracticeState = { left: number; hits: PointMm[] } | null;

/** Freies Werfen. Darts und Punkte zählt der Ablauf. */
export const practiceMode: ModeEngine<PracticeState> = {
  id: 'practice',
  init: ({ darts }) => (darts ? { left: darts, hits: [] } : null),
  beginVisit: (state) => state,
  applyDart: (state, _seat, _dart, { settled }) => {
    const next = state && { left: state.left - 1, hits: [...state.hits, settled.point] };
    return { state: next, verdict: { kind: 'progress' }, visitOver: false, unitWonBy: null, sessionOver: next !== null && next.left <= 0 };
  }
};
