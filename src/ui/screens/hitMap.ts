import { NUMBERS, QUOTE_FROM, allFields, doubleAdvice, emptyFields, masteryOf, quoteOf, ranksOf, type FieldStats } from '../../game/career/fieldStats';
import { boardOf, type BoardId, type Field } from '../../game/rules/board';
import { wedge } from '../boardPicture';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import { svg } from '../radar';
import { fieldsText as t } from '../texts/fields';
import { face } from './face';
import { namesText } from '../texts/names';

/** Von „nie“ bis „ständig“: ein Farbton, der nur heller wird. So hilft er auch ohne Farbensehen. */
export const HEAT = ['#17211d', '#4a3718', '#7d571c', '#b07a20', '#e0a02a', '#ffd873'] as const;

type View = keyof typeof t.views;
interface Look {
  view: View;
  board: BoardId;
  number: number;
  onBoard: boolean;
}

const TAU = 2 * Math.PI;

/** Fläche eines Felds, damit das schmale Triple neben dem großen Einfachfeld eine Chance hat. */
const areaOf = (id: string, board: BoardId): number => {
  const { mm } = boardOf({ board });
  const ring = (inner: number, outer: number): number => ((outer ** 2 - inner ** 2) * TAU) / 40;
  if (id === 'D25') return (mm.bull ** 2 * TAU) / 2;
  if (id === 'S25') return ((mm.outerBull ** 2 - mm.bull ** 2) * TAU) / 2;
  if (id.startsWith('T')) return ring(mm.tripleInner, mm.tripleOuter);
  if (id.startsWith('D')) return ring(mm.doubleInner, mm.doubleOuter);
  return ring(mm.outerBull, mm.tripleInner) + ring(mm.tripleOuter, mm.doubleInner);
};

/** Stufe 0 bis 5 je Feld. Jedes getroffene Feld glüht wenigstens ein bisschen. */
export const heatOf = ({ hits }: FieldStats, board: BoardId): ((id: string) => number) => {
  const density = (id: string): number => (hits[id] ?? 0) / areaOf(id, board);
  const top = Math.max(...Object.keys(hits).map(density), 0);
  return (id) => (top > 0 && hits[id] ? Math.max(1, Math.round(Math.sqrt(density(id) / top) * (HEAT.length - 1))) : 0);
};

/** Quoten über 45 % sind für Menschen sehr gut, heller wird es nicht. */
const quoteHeat = (share: number): number => Math.min(1 + Math.floor((share / 0.45) * (HEAT.length - 2)), HEAT.length - 1);

const drawing = (stats: FieldStats, ranks: readonly number[], { view, board, number }: Look): SVGElement => {
  const { mm } = boardOf({ board });
  const size = mm.doubleOuter + 34;
  const total = Object.values(stats.hits).reduce((sum, n) => sum + n, 0);
  const picture = svg('svg', { viewBox: `${-size} ${-size} ${2 * size} ${2 * size}`, class: 'map__board', role: 'img', 'aria-label': t.map(total) });
  const heat = heatOf(stats, board);
  const put = (n: number, shape: SVGElement, level: number, dark = false): void => {
    shape.setAttribute('data-n', String(n));
    shape.setAttribute('fill', HEAT[level]);
    shape.setAttribute('class', dark ? 'map__field map__field--dark' : 'map__field');
    picture.append(shape);
  };
  const label = (n: number, r: number, text: string, name: string): void => {
    const a = (NUMBERS.indexOf(n) * Math.PI) / 10;
    picture.append(svg('text', { x: (Math.sin(a) * r).toFixed(1), y: (-Math.cos(a) * r).toFixed(1), 'data-n': n, class: name }, text));
  };
  NUMBERS.slice(0, 20).forEach((n, i) => {
    if (view === 'doubles') {
      const { aimed, share } = quoteOf(stats, n);
      const enough = aimed >= QUOTE_FROM;
      put(n, svg('path', { d: wedge(i, 72, mm.doubleOuter) }), enough ? quoteHeat(share) : 0);
      label(n, 126, enough ? `${Math.round(share * 100)}` : aimed > 0 ? '…' : '', enough && quoteHeat(share) > 2 ? 'map__quote map__quote--ink' : 'map__quote');
      return;
    }
    for (const [ring, from, to] of [['S', mm.outerBull, mm.tripleInner], ['T', mm.tripleInner, mm.tripleOuter], ['S', mm.tripleOuter, mm.doubleInner], ['D', mm.doubleInner, mm.doubleOuter]] as const) put(n, svg('path', { d: wedge(i, from, to) }), heat(`${ring}${n}`));
  });
  if (view === 'doubles') {
    const { aimed, share } = quoteOf(stats, 25);
    const enough = aimed >= QUOTE_FROM;
    put(25, svg('circle', { r: 50 }), enough ? quoteHeat(share) : 0);
    picture.append(svg('text', { x: 0, y: 0, 'data-n': 25, class: enough && quoteHeat(share) > 2 ? 'map__quote map__quote--ink' : 'map__quote' }, enough ? String(Math.round(share * 100)) : aimed > 0 ? '…' : ''));
  } else {
    put(25, svg('circle', { r: mm.outerBull }), heat('S25'));
    put(25, svg('circle', { r: mm.bull }), heat('D25'));
  }
  NUMBERS.slice(0, 20).forEach((n, i) => label(n, mm.doubleOuter + 17, String(n), `map__number map__number--${ranks[i]}`));
  const outer = mm.doubleOuter;
  const at = NUMBERS.indexOf(number);
  picture.append(number === 25 ? svg('circle', { r: view === 'doubles' ? 50 : mm.outerBull, class: 'map__chosen' }) : svg('path', { d: wedge(at, view === 'doubles' ? 72 : mm.outerBull, outer), class: 'map__chosen' }));
  return picture;
};

const about = (stats: FieldStats, all: FieldStats, number: number): HTMLElement => {
  const { hits } = stats;
  const mastery = masteryOf(all, number);
  const n = (ring: string): number => hits[`${ring}${number}`] ?? 0;
  return h(
    'div',
    { class: 'map__about', 'aria-live': 'polite' },
    h('strong', {}, t.number(number), h('span', { class: `metal metal--${mastery.rank}` }, t.rank(mastery.rank))),
    h('p', {}, number === 25 ? t.bulls(n('S'), n('D')) : t.hits(n('S'), n('T'), n('D'))),
    h('p', {}, t.aimed(quoteOf(stats, number))),
    h('p', { class: 'note' }, t.next(mastery))
  );
};

const radios = <T extends string>(name: string, legend: string, entries: Readonly<Record<T, string>>, value: T, pick: (id: T) => void): HTMLElement =>
  h(
    'fieldset',
    { class: 'tabs' },
    h('legend', { class: 'sr-only' }, legend),
    ...(Object.keys(entries) as T[]).map((id) => h('label', {}, h('input', { type: 'radio', name, value: id, checked: id === value, onchange: () => pick(id) }), h('span', {}, entries[id])))
  );

const look: Look = { view: 'hits', board: 'steel', number: 20, onBoard: false };

/** Trefferkarte mit Doppelquoten und den Stufen des Scheibenmeisters. Gemalt wird auf Wunsch auch die echte Scheibe. */
export const hitMap = (app: AppPort): HTMLElement => {
  const book = app.save.fields ?? {};
  const all = allFields(book);
  const ranks = ranksOf(all);
  look.onBoard = false;
  if (!book[look.board]) look.board = book.soft && !book.steel ? 'soft' : 'steel';
  const box = h('div', { class: 'map stack' });
  const stats = (): FieldStats => book[look.board] ?? emptyFields();
  const paint = (): void => {
    if (!look.onBoard) return app.paintBoard();
    const heat = heatOf(stats(), 'steel');
    const now = stats();
    app.paintBoard(({ id, ring }: Field) => {
      if (ring === 'miss') return null;
      if (look.view === 'hits') return HEAT[heat(id)];
      const quote = quoteOf(now, Number(id.slice(1)));
      return HEAT[id.startsWith('D') && quote.aimed >= QUOTE_FROM ? quoteHeat(quote.share) : 0];
    });
  };
  const redraw = (focus?: string): void => {
    const advice = look.view === 'doubles' ? doubleAdvice(stats()) : null;
    const choose = (number: number): void => {
      look.number = number;
      redraw('nummer');
    };
    const board = drawing(stats(), ranks, look);
    board.addEventListener('click', ({ target }) => {
      const n = Number((target as Element).getAttribute('data-n'));
      if (n) choose(n);
    });
    box.replaceChildren(
      radios('karte', t.title, t.views, look.view, (view) => {
        look.view = view;
        redraw('karte');
      }),
      ...(book.steel && book.soft
        ? [radios('scheibe', t.title, t.boards, look.board, (id) => {
            look.board = id;
            if (id === 'soft') look.onBoard = false;
            redraw('scheibe');
          })]
        : []),
      board,
      // Für Tastatur und Vorlesen: dieselbe Auswahl mit den Pfeiltasten.
      h('fieldset', { class: 'sr-only' }, h('legend', {}, t.pick), ...NUMBERS.map((n) => h('label', {}, h('input', { type: 'radio', name: 'nummer', value: String(n), checked: n === look.number, onchange: () => choose(n) }), t.number(n)))),
      about(stats(), all, look.number),
      h('p', { class: 'note' }, look.view === 'hits' ? t.heat : t.quotes(QUOTE_FROM)),
      ...(advice ? [h('div', { class: 'coach-says' }, face('lotte', namesText.lotte), h('p', {}, t.advice(advice)))] : []),
      ...(look.board === 'steel'
        ? [button(look.onBoard ? t.hide : t.show, () => {
            look.onBoard = !look.onBoard;
            redraw();
            box.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
          }, 'ghost')]
        : [])
    );
    paint();
    if (focus) box.querySelector<HTMLInputElement>(`input[name="${focus}"]:checked`)?.focus({ preventScroll: true });
  };
  redraw();
  const gold = ranks.filter((rank) => rank === 3).length;
  return h('div', { class: 'stack' }, h('h2', {}, t.title), box, h('p', { class: 'note' }, h('strong', {}, `${t.master}: `), t.masterText(gold, NUMBERS.length)));
};
