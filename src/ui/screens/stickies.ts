import { h } from '../dom';
import { svg } from '../radar';

/** Bis hierhin wird abgestrichen wie auf dem Bierdeckel, darüber steht nur die Zahl. */
const MOST_STROKES = 15;

/** Leicht schief von Hand, aber bei jedem Zeichnen gleich. */
const wobble = (i: number): number => Math.sin(i * 12.9) * 1.1;

/** Strichliste: fünf sind ein Bund, der fünfte liegt quer. Was noch fehlt, ist blass vorgezeichnet. */
export const tally = (done: number, target: number): SVGElement | null => {
  if (target > MOST_STROKES) return null;
  const strokes = Array.from({ length: target }, (_, i) => {
    const x = Math.floor(i / 5) * 36 + 4;
    const at = i % 5;
    const d = at === 4 ? `M${x - 3} ${(18 + wobble(i)).toFixed(1)}L${x + 25} ${(6 + wobble(i + 1)).toFixed(1)}` : `M${(x + at * 7 + wobble(i)).toFixed(1)} 3L${(x + at * 7 + wobble(i + 3)).toFixed(1)} 21`;
    return svg('path', { d, class: i < done ? 'strokes__done' : 'strokes__open' });
  });
  const groups = Math.ceil(target / 5);
  const last = target % 5 === 0 ? 5 : target % 5;
  const picture = svg('svg', { viewBox: `-1 0 ${(groups - 1) * 36 + (last === 5 ? 32 : last * 7 + 5)} 24`, class: 'strokes', 'aria-hidden': 'true' });
  picture.append(...strokes);
  return picture;
};

export type NoteColor = 'gelb' | 'mint' | 'rosa' | 'blau';

export interface Note {
  color: NoteColor;
  title: string;
  /** Kleine Zeile oben: von wem oder wofür. */
  from: string;
  face?: HTMLElement;
  done: number;
  target: number;
  /** Fortschritt in Worten. */
  progress: string;
  actions?: (HTMLElement | false | null)[];
  isDone?: boolean;
}

/** Klebezettel mit Strichliste. */
export const postit = ({ color, title, from, face = undefined, done, target, progress, actions = [], isDone = false }: Note): HTMLElement => {
  const strokes = tally(done, target);
  return h(
    'li',
    { class: `postit postit--${color}${isDone ? ' postit--done' : ''}` },
    h('span', { class: 'postit__from' }, face ?? null, h('small', {}, from)),
    h('strong', {}, title),
    h('span', { class: 'postit__count' }, strokes as unknown as Node | null, h('small', {}, progress)),
    actions.some(Boolean) && h('span', { class: 'postit__actions' }, ...actions)
  );
};
