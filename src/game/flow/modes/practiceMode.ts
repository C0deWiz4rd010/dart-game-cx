import type { ModeEngine } from '../modeEngine';

/** Freies Werfen ohne Ende. Darts und Punkte zählt der Ablauf, eigenen Zustand gibt es nicht. */
export const practiceMode: ModeEngine<null> = {
  id: 'practice',
  init: () => null,
  beginVisit: () => null,
  applyDart: () => ({ state: null, verdict: { kind: 'progress' }, visitOver: false, unitWonBy: null, sessionOver: false })
};
