import { MEASURES, chronicleOf, formOf, weekCurve, weeksBetween, type Chronicle, type MatchNote, type Measure, type WeekPoint } from '../../game/career/chronicle';
import { isRival } from '../../game/ai/roster';
import { isOpponent } from '../../game/career/ladder';
import { cardOpponent } from '../../game/album/rivals';
import { localDay } from '../../game/systems/day';
import { button, h } from '../dom';
import { formatName } from '../hud/matchView';
import { chronicleText as t } from '../texts/chronicle';
import { face } from './face';
import { paperChart } from './paperChart';
import { pressOf } from '../../game/career/press';
import { openPaper } from '../paper/reader';
import { picture } from '../picture';
import type { AppPort } from '../port';
import { paperText } from '../texts/paper';

/** Wenige Wochen sollen nicht über die ganze Breite gezerrt werden. */
const MIN_SPAN = 5;
const BOOK_OPEN = 8;
const SIGNS = { level: '▲', set: '◆', cup: '★', crown: '♛' } as const;

const topOf = (measure: Measure, points: readonly WeekPoint[]): number => {
  const most = Math.max(...points.map(({ value }) => value));
  return measure === 'average' ? Math.max(40, Math.ceil(most / 20) * 20) : Math.min(1, Math.max(0.4, Math.ceil(most * 5) / 5));
};

const curve = ({ marks }: Chronicle, measure: Measure, points: readonly WeekPoint[]): HTMLElement => {
  const [first, last] = [points[0], points[points.length - 1]];
  const shown = marks.flatMap((mark) => {
    const at = weeksBetween(mark.week, first.week);
    return at >= 0 && at <= last.at ? [{ mark, at }] : [];
  });
  const values = points.map(({ week, value }) => `${t.week(week)}: ${t.value(measure, value)}`);
  return paperChart(
    {
      points: points.map(({ at, value, week }, i) => ({ at, value, text: [values[i], ...marks.filter((mark) => mark.week === week).map(t.mark)].join(' · ') })),
      top: topOf(measure, points),
      span: Math.max(last.at, MIN_SPAN),
      scale: (value) => (measure === 'average' ? String(value) : `${Math.round(value * 100)} %`),
      ends: [t.day(first.week), t.day(last.week)],
      marks: shown.map(({ mark, at }) => ({ at, sign: SIGNS[mark.kind] })),
      label: t.chart(measure, values),
      slider: t.curve
    },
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
export const chronicleView = (app: AppPort): (Node | null)[] => {
  const { save } = app;
  const { issues } = pressOf(save);
  const chronicle = chronicleOf(save);
  return [...(issues.length > 0 ? [h('button', { type: 'button', class: 'kiosk', onclick: () => void openPaper(app) }, picture('zeitung'), h('span', {}, paperText.archive(issues.length)))] : []), h('h2', {}, t.curve), history(chronicle), ...formCard(chronicle), h('h2', {}, t.book), book(chronicle)];
};
