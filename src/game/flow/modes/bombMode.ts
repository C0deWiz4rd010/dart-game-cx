import { SEGMENTS } from '../../rules/board';
import { createRng, hashInts } from '../../rules/rng';
import type { ApplyResult, ModeEngine } from '../modeEngine';
import { fieldOf, paint, wedge } from './lights';

const START_MS = 60_000;
const WRONG_MS = 5_000;
/** Zeit für einen Draht und für die ganze Bombe. Mit jeder Bombe wird es weniger, sonst nähme das Spiel nie ein Ende. */
const cutMs = (bomb: number): number => Math.max(0, 3_000 - 500 * bomb);
const defusedMs = (bomb: number): number => Math.max(4_000, 15_000 - 2_000 * bomb);
/** Drähte der ersten Bombe, jede weitere hat einen mehr. */
const FIRST_WIRES = 3;
const MOST_WIRES = 6;

export interface BombState {
  seed: number;
  /** Entschärfte Bomben. */
  defused: number;
  /** Drähte in der verlangten Reihenfolge, jeder ist eine Gruppe benachbarter Zahlen. */
  wires: number[][];
  /** So viele davon sind durch. */
  cut: number;
  /** Alle durchtrennten Drähte dieser Runde, das ist das Ergebnis. */
  total: number;
  /** Zeit, die es insgesamt gibt. Sie läuft nur beim Zielen. */
  limitMs: number;
}

/** Bei den ersten Bomben sind die Drähte drei Zahlen breit, später zwei und zuletzt nur noch eine. */
const wiresFor = (seed: number, bomb: number): number[][] => {
  const count = Math.min(MOST_WIRES, FIRST_WIRES + bomb);
  const width = bomb < 3 ? 3 : bomb < 6 ? 2 : 1;
  const { next } = createRng(hashInts(seed, bomb));
  const turn = Math.floor(next() * SEGMENTS.length);
  const places = Array.from({ length: count }, (_, i) => turn + Math.floor((i * SEGMENTS.length) / count));
  for (let i = count - 1; i > 0; i -= 1) {
    const k = Math.floor(next() * (i + 1));
    [places[i], places[k]] = [places[k], places[i]];
  }
  return places.map((at) => Array.from({ length: width }, (_, i) => SEGMENTS[(at + i) % SEGMENTS.length]));
};

const running = (state: BombState, kind: 'hit' | 'miss'): ApplyResult<BombState> => ({ state, verdict: { kind }, visitOver: false, unitWonBy: null, sessionOver: false });

/** Alle zusammen gegen die Uhr: Die leuchtenden Drähte der Reihe nach treffen. Der falsche kostet Zeit. */
export const bombMode: ModeEngine<BombState> = {
  id: 'bomb',
  init: ({ perks }, _seats, seed) => ({ seed, defused: 0, wires: wiresFor(seed, 0), cut: 0, total: 0, limitMs: START_MS + (perks?.time ? 8000 : 0) }),
  beginVisit: (state) => state,
  applyDart: (state, _seat, dart) => {
    const { segment } = fieldOf(dart);
    const at = state.wires.findIndex((wire) => segment !== null && wire.includes(segment));
    // Bull und Lücken sind Isolierung, da passiert nichts.
    if (at < state.cut) return running(state, 'miss');
    if (at > state.cut) return running({ ...state, limitMs: state.limitMs - WRONG_MS }, 'miss');
    const next = { ...state, cut: state.cut + 1, total: state.total + 1, limitMs: state.limitMs + cutMs(state.defused) };
    if (next.cut < state.wires.length) return running(next, 'hit');
    const defused = state.defused + 1;
    return running({ ...next, defused, wires: wiresFor(state.seed, defused), cut: 0, limitMs: next.limitMs + defusedMs(state.defused) }, 'hit');
  },
  timeLimitMs: ({ limitMs }) => limitMs,
  onTimeout: (state) => ({ state, verdict: { kind: 'miss' }, visitOver: true, unitWonBy: null, sessionOver: true }),
  lights: ({ wires, cut }) => ({ targets: wires[cut].flatMap(wedge), painted: paint(wires.slice(cut + 1).map((wire) => [wire.flatMap(wedge), 'danger'])) }),
  score: ({ total }) => total
};
