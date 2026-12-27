import type { ModeId } from '../../game/flow/modeEngine';
import type { OutRule } from '../../game/rules/x01';
import { h } from '../dom';
import { picture } from '../picture';
import { svg } from '../radar';
import { MODE_PICTURES } from '../screens/guide';

/** Das Schild zwischen den Punktetafeln: was gespielt wird und wie weit man ist. */
export interface PlaqueModel {
  mode: ModeId;
  /** Automat statt Kneipenscheibe, dann leuchtet das Schild. */
  soft: boolean;
  /** Groß in der Mitte, zum Beispiel `501`. */
  name: string;
  /** Kleine Zeile darunter, leer ohne. */
  tag: string;
  /** Schlussregel bei X01, sie leuchtet auf einer kleinen Scheibe. */
  out: OutRule | null;
  /** Gewonnene Legs beider Seiten. */
  legs: { won: readonly number[]; toWin: number } | null;
  /** Runde von allen Runden. */
  round: { at: number; of: number } | null;
  /** Dasselbe in Worten. Es steht dort, wo weder Legs noch Runden als Lichter passen, und wird immer vorgelesen. */
  info: string;
}

/** So viele Lichter passen nebeneinander. */
const MOST_LEGS = 5;
const MOST_ROUNDS = 12;
/** Längere Wörter brauchen auf dem Handy kleinere Schrift. */
const LONG_WORD = 9;

/** Kleine Scheibe, auf der leuchtet, womit das Leg enden darf. */
const dial = (out: OutRule): SVGElement => {
  const ring = (r: number, width: number, lit: boolean): SVGElement => svg('circle', { r, 'stroke-width': width, class: lit ? 'dial__ring dial__ring--lit' : 'dial__ring' });
  const spokes = Array.from({ length: 10 }, (_, i) => svg('line', { x1: 0, x2: 0, y1: -17, y2: 17, transform: `rotate(${9 + i * 18})`, class: 'dial__wire' }));
  const face = svg('svg', { viewBox: '-20 -20 40 40', class: 'dial', 'aria-hidden': 'true' });
  face.append(svg('circle', { r: 19.2, class: 'dial__rim' }), svg('circle', { r: 16, class: out === 'single' ? 'dial__face dial__face--lit' : 'dial__face' }), ...spokes, ring(16, 3, true), ring(9.5, 2.6, out !== 'double'), svg('circle', { r: 3, class: 'dial__bull' }));
  return face;
};

const lamps = (count: number, isOn: (i: number) => boolean, isNow: (i: number) => boolean = () => false): HTMLElement[] =>
  Array.from({ length: count }, (_, i) => h('i', { class: isOn(i) ? 'is-on' : isNow(i) ? 'is-now' : undefined }));

export class Plaque {
  readonly root = h('div', { class: 'bar__middle plaque' });
  private key = '';

  render(model: PlaqueModel): void {
    const key = JSON.stringify(model);
    if (key === this.key) return;
    this.key = key;
    const { mode, soft, name, tag, out, legs, round, info } = model;
    const asLegs = legs !== null && legs.won.length === 2 && legs.toWin <= MOST_LEGS ? legs : null;
    const asRounds = round !== null && round.of <= MOST_ROUNDS ? round : null;
    this.root.dataset.mode = mode;
    this.root.classList.toggle('plaque--long', name.split(/[\s-]/).some((word) => word.length > LONG_WORD));
    this.root.classList.toggle('plaque--many', (asLegs?.toWin ?? 0) > 3);
    this.root.classList.toggle('plaque--neon', soft);
    this.root.replaceChildren(
      ...[
        h('span', { class: 'plaque__sign', 'aria-hidden': 'true' }, out ? dial(out) : picture(MODE_PICTURES[mode])),
        h('span', { class: 'plaque__text' }, h('strong', { class: 'plaque__name' }, name), tag !== '' && h('span', { class: 'plaque__tag' }, tag)),
        asLegs &&
          h('span', { class: 'plaque__legs', 'aria-hidden': 'true' },
            h('span', {}, ...lamps(asLegs.toWin, (i) => i >= asLegs.toWin - asLegs.won[0])),
            h('em', {}, 'Legs'),
            h('span', { class: 'plaque__theirs' }, ...lamps(asLegs.toWin, (i) => i < asLegs.won[1]))),
        asRounds && h('span', { class: 'plaque__rounds', 'aria-hidden': 'true' }, ...lamps(asRounds.of, (i) => i < asRounds.at - 1, (i) => i === asRounds.at - 1)),
        h('span', { class: asLegs ? 'plaque__info plaque__info--told' : 'plaque__info' }, info)
      ].filter((node): node is HTMLElement => node instanceof HTMLElement)
    );
  }
}
