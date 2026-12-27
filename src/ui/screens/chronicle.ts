import { MEASURES, chronicleOf, formOf, weekCurve, weeksBetween, type Chronicle, type MatchNote, type Measure, type WeekPoint } from '../../game/career/chronicle';
import { isRival } from '../../game/ai/roster';
import { isOpponent } from '../../game/career/ladder';
import { cardOpponent } from '../../game/album/rivals';
import type { SaveV2 } from '../../game/save/schema';
import { localDay } from '../../game/systems/day';
import { button, h } from '../dom';
import { formatName } from '../hud/matchView';
import { svg } from '../radar';
import { chronicleDe as t } from '../texts/chronicle.de';
import { face } from './face';

const W = 320;
const H = 132;
const PAD = { left: 34, right: 12, top: 22, bottom: 20 };
/** Wenige Wochen sollen nicht über die ganze Breite gezerrt werden. */
const MIN_SPAN = 5;
const BOOK_OPEN = 8;
const SIGNS = { level: '▲', set: '◆', cup: '★' } as const;

const topOf = (measure: Measure, points: readonly WeekPoint[]): number => {
  const most = Math.max(...points.map(({ value }) => value));
  return measure === 'average' ? Math.max(40, Math.ceil(most / 20) * 20) : Math.min(1, Math.max(0.4, Math.ceil(most * 5) / 5));
};

const curve = ({ marks }: Chronicle, measure: Measure, points: readonly WeekPoint[]): HTMLElement => {
  const top = topOf(measure, points);
  const [first, last] = [points[0], points[points.length - 1]];
  const span = Math.max(last.at, MIN_SPAN);
  const x = (at: number): number => PAD.left + (at / span) * (W - PAD.left - PAD.right);
  const y = (value: number): number => H - PAD.bottom - (value / top) * (H - PAD.top - PAD.bottom);
  const values = points.map(({ week, value }) => `${t.week(week)}: ${t.value(measure, value)}`);
  const picture = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'trend__chart weeks', role: 'img', 'aria-label': t.chart(measure, values) });
  for (const value of [0, top / 2, top]) picture.append(svg('line', { x1: PAD.left, x2: W - PAD.right, y1: y(value), y2: y(value), class: 'trend__grid' }), svg('text', { x: PAD.left - 6, y: y(value) + 3.5, 'text-anchor': 'end', class: 'trend__label' }, measure === 'average' ? String(value) : `${Math.round(value * 100)} %`));
  picture.append(svg('text', { x: x(0), y: H - 5, class: 'trend__label' }, t.day(first.week)));
  if (last.at > 2) picture.append(svg('text', { x: x(last.at), y: H - 5, 'text-anchor': 'end', class: 'trend__label' }, t.day(last.week)));

  const shown = marks.flatMap((mark) => {
    const at = weeksBetween(mark.week, first.week);
    return at >= 0 && at <= last.at ? [{ mark, at }] : [];
  });
  shown.forEach(({ mark, at }, i) => {
    // Mehrere in einer Woche stehen übereinander nicht im Weg, sondern nebeneinander.
    const beside = shown.slice(0, i).filter((other) => other.at === at).length;
    picture.append(svg('line', { x1: x(at), x2: x(at), y1: PAD.top - 6, y2: H - PAD.bottom, class: 'weeks__mark' }), svg('text', { x: x(at) + beside * 11, y: PAD.top - 9, 'text-anchor': 'middle', class: 'weeks__sign' }, SIGNS[mark.kind]));
  });
  picture.append(svg('polyline', { points: points.map(({ at, value }) => `${x(at).toFixed(1)},${y(value).toFixed(1)}`).join(' '), class: 'trend__line' }));
  const text = h('p', { class: 'weeks__text', 'aria-live': 'polite' }, values[values.length - 1]);
  const dots = points.map(({ at, value }) => svg('circle', { cx: x(at).toFixed(1), cy: y(value).toFixed(1), r: 4, class: 'trend__dot' }));
  picture.append(...dots);
  const show = (i: number): void => {
    text.textContent = [values[i], ...marks.filter(({ week }) => week === points[i].week).map(t.mark)].join(' · ');
    dots.forEach((dot, k) => dot.setAttribute('r', k === i ? '6' : '4'));
    slider.value = String(i);
    slider.setAttribute('aria-valuetext', text.textContent);
  };
  const slider = h('input', { type: 'range', class: 'sr-only weeks__slider', min: 0, max: points.length - 1, value: points.length - 1, 'aria-label': t.curve, oninput: () => show(Number(slider.value)) });
  picture.addEventListener('click', ({ clientX }) => {
    const box = picture.getBoundingClientRect();
    const at = ((clientX - box.left) / box.width) * W;
    const far = ({ at: week }: WeekPoint): number => Math.abs(x(week) - at);
    show(points.reduce((best, point, i) => (far(point) < far(points[best]) ? i : best), 0));
  });
  show(points.length - 1);
  return h(
    'figure',
    { class: 'trend' },
    slider,
    picture,
    text,
    shown.length > 0 && h('ul', { class: 'weeks__marks' }, ...shown.slice(-4).reverse().map(({ mark }) => h('li', {}, h('b', { 'aria-hidden': 'true' }, SIGNS[mark.kind]), ` ${t.mark(mark)}`, h('small', {}, t.week(mark.week)))))
  );
};

let measure: Measure = 'average';

const history = (chronicle: Chronicle): HTMLElement => {
  const box = h('div', { class: 'stack' });
  const draw = (): void => {
    const points = weekCurve(chronicle, measure, localDay());
    const early = points.length === 1 ? `${t.one(measure, t.value(measure, points[0].value))}. ${t.early}` : t.early;
    box.replaceChildren(h('p', { class: 'note' }, t.about[measure]), points.length > 1 ? curve(chronicle, measure, points) : h('p', { class: 'note' }, early));
  };
  draw();
  return h(
    'div',
    { class: 'stack' },
    h(
      'fieldset',
      { class: 'tabs' },
      h('legend', { class: 'sr-only' }, t.curve),
      ...MEASURES.map((id) => h('label', {}, h('input', { type: 'radio', name: 'verlauf', value: id, checked: id === measure, onchange: () => {
        measure = id;
        draw();
      } }), h('span', {}, t.measures[id])))
    ),
    box
  );
};

const formCard = (chronicle: Chronicle): (Node | null)[] => {
  const { last, shape } = formOf(chronicle);
  if (last.length === 0) return [];
  return [
    h('h2', {}, t.form),
    h('p', { class: 'form', role: 'img', 'aria-label': t.last(last) }, ...last.map((won) => h('span', { class: won ? 'form__won' : 'form__lost' }, won ? t.won : t.lost))),
    shape && h('p', { class: 'note' }, t.shape(shape, formatName(shape.mode)))
  ];
};

const entry = (note: MatchNote): HTMLElement => {
  // Wer nicht mehr im Spiel ist, behält wenigstens seinen Eintrag.
  const figure = note.vs !== null && (isOpponent(note.vs) || isRival(note.vs)) ? cardOpponent(note.vs) : null;
  const name = figure?.name ?? note.name ?? note.vs ?? '';
  return h(
    'li',
    { class: note.won ? 'book__item book__item--won' : 'book__item' },
    // Mitspieler am selben Gerät haben kein Bild, nur ihren Anfangsbuchstaben.
    figure ? face(figure.portrait, name) : h('span', { class: 'face', 'aria-hidden': 'true' }, name[0]),
    h('div', {}, h('strong', {}, name), h('small', {}, [t.day(note.day), formatName(note.mode), note.avg === undefined ? '' : t.average(note.avg)].filter(Boolean).join(' · '))),
    h('div', { class: 'book__end' }, h('b', {}, h('span', { class: 'sr-only' }, `${t.spoken(note.won)} `), t.result(note)), note.stamp !== undefined && h('span', { class: `stamp stamp--${note.stamp}` }, t.stamps[note.stamp]))
  );
};

const book = ({ matches }: Chronicle): HTMLElement => {
  if (matches.length === 0) return h('p', { class: 'note' }, t.empty);
  const all = [...matches].reverse();
  const list = h('ul', { class: 'book' }, ...all.slice(0, BOOK_OPEN).map(entry));
  const more = button(t.more, () => {
    list.append(...all.slice(BOOK_OPEN).map(entry));
    more.remove();
    list.children[BOOK_OPEN].setAttribute('tabindex', '-1');
    (list.children[BOOK_OPEN] as HTMLElement).focus({ preventScroll: true });
  }, 'ghost');
  return h('div', { class: 'stack' }, list, all.length > BOOK_OPEN && more);
};

/** Verlauf über Wochen, Form und Matchbuch. */
export const chronicleView = (save: SaveV2): (Node | null)[] => {
  const chronicle = chronicleOf(save);
  return [h('h2', {}, t.curve), history(chronicle), ...formCard(chronicle), h('h2', {}, t.book), book(chronicle)];
};
