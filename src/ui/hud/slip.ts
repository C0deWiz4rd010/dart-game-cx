import type { LevelProgress } from '../../game/rpg/setLevel';
import { MAX_LEVEL, PLAYER_LEVELS } from '../../game/rpg/player';
import { progressIn } from '../../game/rpg/setLevel';
import type { Highlight } from '../../game/extras/highlights';
import { button, h } from '../dom';
import { picture } from '../picture';
import { strings } from '../strings';
import { careerText } from '../texts/career';
import { rpgText } from '../texts/rpg';

const COUNT_MS = 1100;

/** Zwischenstand beim Hochzählen, `k` läuft von 0 bis 1. Am Ende stehen immer genau die Endwerte da. */
export const countAt = (from: number, to: number, k: number): number => {
  const done = Math.min(1, Math.max(0, k));
  return Math.round(from + (to - from) * (1 - (1 - done) ** 3));
};

export interface SlipContent {
  coins: number;
  /** Woraus sie bestehen, nur genannt, wenn es mehr als eine Quelle ist. */
  sources: readonly (readonly [string, number])[];
  /** Erfahrung vor und nach dem Match. */
  xp: { from: number; to: number };
  /** Eigene Treffer als Bild. */
  hits: HTMLElement | null;
  /** Wie oft die Eigenart wirkte. */
  knack?: string | null;
  /** Glanzlichter aus dem Match, so viele wie Platz ist: `limit` ist die Zahl freier Zeilen neben der Scheibe. */
  highlights?: (limit: number) => readonly Highlight[];
  /** Freie Punkte, je ein Knopf dorthin. */
  points: readonly { label: string; run: () => void }[];
}

/** Zeilen neben der Trefferscheibe. */
const ROWS = 3;

const share = ({ xp, from, to }: LevelProgress): number => (to === null ? 1 : (xp - from) / (to - from));

/** Der Lohn auf dem Kneipenzettel. Ein Klick irgendwohin zeigt sofort die Endwerte. */
export const createSlip = ({ coins, sources, xp, hits, knack, highlights, points }: SlipContent, isCalm: boolean): HTMLElement => {
  const last = progressIn(PLAYER_LEVELS, xp.to);
  const count = h('strong', { 'aria-hidden': 'true' });
  const level = h('b', { 'aria-hidden': 'true' });
  const bar = h('i', {});
  const show = (k: number): void => {
    count.textContent = `+${countAt(0, coins, k)}`;
    const now = progressIn(PLAYER_LEVELS, countAt(xp.from, xp.to, k));
    level.textContent = rpgText.level(now.level);
    bar.style.setProperty('--full', String(share(now)));
  };
  const parts = sources.filter(([, n]) => n > 0);
  const gained = xp.to - xp.from;
  const best = hits ? (highlights?.(ROWS - Number(coins > 0) - Number(gained > 0)) ?? []) : [];
  const el = h(
    'div',
    { class: hits ? 'slip slip--hits' : 'slip' },
    h(
      'div',
      { class: 'slip__gain' },
      coins > 0 && h('p', { class: 'slip__coins' }, picture('muenze'), count, h('span', { class: 'sr-only' }, careerText.earned(coins))),
      coins > 0 && parts.length > 1 && h('small', {}, parts.map(([name, n]) => `${name} ${n}`).join(' · ')),
      gained > 0 && h('div', { class: 'slip__level' }, level, h('span', { class: 'slip__bar', 'aria-hidden': 'true' }, bar), h('small', {}, last.level >= MAX_LEVEL ? rpgText.top : rpgText.gain(gained, last))),
      best.length > 0 && h('ul', { class: 'slip__best' }, ...best.map(({ id, value }) => {
        const [figure, meaning] = strings.card.highlights[id](value);
        return h('li', {}, h('b', {}, figure), h('span', {}, meaning));
      })),
      !!knack && h('small', { class: 'slip__knack' }, knack)
    ),
    hits,
    points.length > 0 && h('div', { class: 'slip__points' }, ...points.map(({ label, run }) => button(label, run)))
  );
  if (isCalm) {
    show(1);
    return el;
  }
  show(0);
  let start: number | null = null;
  let done = false;
  const finish = (): void => {
    done = true;
    window.removeEventListener('pointerdown', finish, true);
    show(1);
  };
  // Gilt ab sofort, auch wenn das erste Bild noch auf sich warten lässt.
  window.addEventListener('pointerdown', finish, true);
  const step = (at: number): void => {
    if (done) return;
    start ??= at;
    const k = (at - start) / COUNT_MS;
    if (k >= 1) return finish();
    show(k);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return el;
};
