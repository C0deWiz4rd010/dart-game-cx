import type { MatchState } from '../../game/flow/matchFlow';
import { scoreOf } from '../hud/matchView';
import { h, tile } from '../dom';
import { picture } from '../picture';
import { strings } from '../strings';

/** So lange lässt sich ein weggewischtes Spiel zurückholen. */
export const UNDO_MS = 5000;
/** Dauer des Wischens, wie `wipe` in styles/rail.css. */
export const WIPE_MS = 620;

/** Der Stand mit Kreide auf dem Bierdeckel. Ab drei Leuten stehen die Zahlen untereinander. */
export const chalkMat = (state: MatchState): HTMLElement => {
  const scores = state.seats.map((_, seat) => scoreOf(state, seat));
  return h('span', { class: scores.length > 2 ? 'mat mat--many' : 'mat', 'aria-hidden': 'true' }, picture('bierfilz'), h('span', { class: 'mat__chalk' }, ...scores.map((score) => h('b', {}, score))), Object.assign(picture('schwamm'), { className: 'mat__sponge' }));
};

/** Ein offenes Spiel liegt als Bierdeckel da, daneben der Schwamm. */
export const openGame = (state: MatchState, text: string, { first, counts, resume, wipe }: { first: boolean; /** Gewertet: Wegwischen heißt hier aufgeben. */ counts: boolean; resume: () => void; wipe: (row: HTMLElement) => void }): HTMLElement => {
  const row = h(
    'div',
    { class: 'split left' },
    tile(strings.home.resume, text, resume, { class: first ? 'tile tile--primary left__tile' : 'tile left__tile' }, chalkMat(state)),
    h('button', { type: 'button', class: 'wipe', onclick: () => wipe(row) }, picture('schwamm'), h('span', {}, counts ? strings.home.forfeit : strings.home.discard))
  );
  return row;
};

/** Was nach dem Wischen kurz dasteht. */
export const wipedGame = (undo: () => void): HTMLElement =>
  h('div', { class: 'split wiped' }, h('p', { role: 'status' }, picture('bierfilz'), strings.home.wiped), h('button', { type: 'button', class: 'wiped__undo', onclick: undo }, strings.home.undo));
