import { BOARD_MM, boardOf, type BoardId } from '../game/rules/board';
import { svg } from './radar';

/** Feld zwischen zwei Radien, `i` zählt ab der 20 im Uhrzeigersinn. */
export const wedge = (i: number, from: number, to: number): string => {
  const at = (r: number, side: number): string => {
    const a = ((i + side) * Math.PI) / 10;
    return `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  };
  return `M${at(from, -0.5)}L${at(to, -0.5)}A${to} ${to} 0 0 1 ${at(to, 0.5)}L${at(from, 0.5)}A${from} ${from} 0 0 0 ${at(from, -0.5)}Z`;
};

/** Felder der Scheibe in Millimetern, Mitte bei 0, y nach unten. `only` zeichnet nur diese Sektoren, gezählt ab der 20. */
export const boardFields = (board?: BoardId, only?: readonly number[]): SVGElement[] => {
  const { mm } = boardOf({ board });
  const parts: SVGElement[] = [];
  for (const i of only ?? Array.from({ length: 20 }, (_, n) => n)) {
    const dark = i % 2 === 0;
    parts.push(svg('path', { d: wedge(i, mm.outerBull, mm.doubleOuter), class: dark ? 'hits__dark' : 'hits__light' }));
    for (const [from, to] of [[mm.tripleInner, mm.tripleOuter], [mm.doubleInner, mm.doubleOuter]]) parts.push(svg('path', { d: wedge(i, from, to), class: dark ? 'hits__red' : 'hits__green' }));
  }
  if (!only) parts.push(svg('circle', { r: mm.outerBull, class: 'hits__green' }), svg('circle', { r: mm.bull, class: 'hits__red' }));
  return parts;
};

/** Mitte der Triple 20, in den Maßen des Bilds. */
export const TRIPLE_Y = -(BOARD_MM.tripleInner + BOARD_MM.tripleOuter) / 2;

/** Ausschnitt um die Triple 20, `reach` Millimeter in jede Richtung. */
export const tripleView = (reach: number, attrs: Record<string, string>): SVGElement => {
  const view = svg('svg', { viewBox: `${-reach} ${TRIPLE_Y - reach} ${2 * reach} ${2 * reach}`, ...attrs });
  view.append(...boardFields('steel', [18, 19, 0, 1, 2]));
  return view;
};
