import { boardOf, type BoardId, type PointMm } from '../game/rules/board';
import { h } from './dom';
import { svg } from './radar';
import { rpgDe } from './texts/rpg.de';

const wedge = (i: number, from: number, to: number): string => {
  const at = (r: number, side: number): string => {
    const a = ((i + side) * Math.PI) / 10;
    return `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  };
  return `M${at(from, -0.5)}L${at(to, -0.5)}A${to} ${to} 0 0 1 ${at(to, 0.5)}L${at(from, 0.5)}A${from} ${from} 0 0 0 ${at(from, -0.5)}Z`;
};

/** Kleine Scheibe mit allen Treffern und ihrer Mitte. */
export const hitPicture = (hits: readonly PointMm[], board?: BoardId): HTMLElement => {
  const { mm } = boardOf({ board });
  const edge = mm.doubleOuter;
  const size = edge + 12;
  const picture = svg('svg', { viewBox: `${-size} ${-size} ${2 * size} ${2 * size}`, class: 'hits', role: 'img', 'aria-label': rpgDe.bench.hits(hits.length) });
  for (let i = 0; i < 20; i += 1) {
    const dark = i % 2 === 0;
    picture.append(svg('path', { d: wedge(i, mm.outerBull, mm.doubleOuter), class: dark ? 'hits__dark' : 'hits__light' }));
    for (const [from, to] of [[mm.tripleInner, mm.tripleOuter], [mm.doubleInner, mm.doubleOuter]]) picture.append(svg('path', { d: wedge(i, from, to), class: dark ? 'hits__red' : 'hits__green' }));
  }
  picture.append(svg('circle', { r: mm.outerBull, class: 'hits__green' }), svg('circle', { r: mm.bull, class: 'hits__red' }));
  // Weiter draußen klebt der Punkt am Rand.
  const shown = hits.map(({ x, y }) => {
    const k = Math.min(1, (size - 6) / Math.max(1, Math.hypot(x, y)));
    return { x: x * k, y: -y * k };
  });
  for (const { x, y } of shown) picture.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 6, class: 'hits__dot' }));
  const [cx, cy] = (['x', 'y'] as const).map((axis) => hits.reduce((sum, hit) => sum + hit[axis], 0) / Math.max(1, hits.length));
  const spread = Math.sqrt(hits.reduce((sum, { x, y }) => sum + (x - cx) ** 2 + (y - cy) ** 2, 0) / Math.max(1, hits.length));
  return h('figure', { class: 'hits-box' }, picture, hits.length > 1 && h('figcaption', { class: 'note' }, rpgDe.bench.spread(Math.round(spread))));
};
