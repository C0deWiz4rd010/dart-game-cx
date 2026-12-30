import { boardOf, type BoardId, type PointMm } from '../game/rules/board';
import { boardFields } from './boardPicture';
import { h } from './dom';
import { svg } from './radar';
import { rpgText } from './texts/rpg';

/** Ein eigener Treffer. `offMm` ist der Abstand zum gemeinten Punkt. */
export type Hit = PointMm & { offMm?: number };

/** Kleine Scheibe mit allen Treffern. Darunter steht, wie weit sie im Schnitt neben dem Ziel lagen. */
export const hitPicture = (hits: readonly Hit[], board?: BoardId): HTMLElement => {
  const size = boardOf({ board }).mm.doubleOuter + 12;
  const picture = svg('svg', { viewBox: `${-size} ${-size} ${2 * size} ${2 * size}`, class: 'hits', role: 'img', 'aria-label': rpgText.bench.hits(hits.length) });
  picture.append(...boardFields(board));
  // Weiter draußen klebt der Punkt am Rand.
  const shown = hits.map(({ x, y }) => {
    const k = Math.min(1, (size - 6) / Math.max(1, Math.hypot(x, y)));
    return { x: x * k, y: -y * k };
  });
  for (const { x, y } of shown) picture.append(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 6, class: 'hits__dot' }));
  const off = hits.flatMap(({ offMm }) => (offMm === undefined ? [] : [offMm]));
  return h('figure', { class: 'hits-box' }, picture, off.length > 1 && h('figcaption', { class: 'note' }, rpgText.bench.off(Math.round(off.reduce((sum, mm) => sum + mm, 0) / off.length))));
};
