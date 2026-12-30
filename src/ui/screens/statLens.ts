import type { StatId } from '../../game/rpg/state';
import type { AssistId } from '../../game/throw/assist';
import { effectsOf, idleStats, type DartEffects } from '../../game/throw/dartEffects';
import type { DartStats } from '../../game/throw/dartStats';
import { swayAt } from '../../game/throw/sway';
import { TRIPLE_Y, tripleView } from '../boardPicture';
import { h } from '../dom';
import { svg } from '../radar';
import { rpgText } from '../texts/rpg';

const t = rpgText.lens;
const REACH = 13;

/** Spur des Zielpunkts über drei Sekunden, immer dieselbe, damit nur die Größe wechselt. */
const PHASES = { x1: 0.4, x2: 2.1, y1: 1.7, y2: 0.3 };
const trace = (mm: number): string =>
  Array.from({ length: 61 }, (_, i) => {
    const { x, y } = swayAt(700 + i * 50, mm, PHASES);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');

const frame = (...parts: SVGElement[]): SVGElement => {
  const picture = svg('svg', { viewBox: '-30 -20 60 40', class: 'lens__small', 'aria-hidden': 'true' });
  picture.append(...parts);
  return picture;
};

const sway = (now: DartEffects, before: DartEffects): SVGElement => swayPicture(now.swayMm, before.swayMm);

/** Zeitachse um den Ringschluss, das grüne Feld verzeiht alles. */
const time = (now: DartEffects, before: DartEffects): SVGElement => {
  const px = (ms: number): number => Math.min((ms * 26) / 62, 28);
  return frame(
    svg('rect', { x: -29, y: -7, width: 58, height: 14, rx: 7, class: 'lens__track' }),
    svg('rect', { x: -px(now.windowMs), y: -7, width: 2 * px(now.windowMs), height: 14, rx: 4, class: 'lens__zone' }),
    svg('rect', { x: -px(before.windowMs), y: -10, width: 2 * px(before.windowMs), height: 20, rx: 4, class: 'lens__before' }),
    svg('line', { x1: 0, x2: 0, y1: -13, y2: 13, class: 'lens__mark' })
  );
};

/** Flugbahnen: Wie weit ein zu später Dart unter dem Ziel landet. */
const speed = (now: DartEffects, before: DartEffects): SVGElement => {
  const drop = (mm: number): number => Math.min(mm * 1.1, 24);
  const path = (mm: number): string => `M-28 -4Q0 -16 26 ${(-12 + mm).toFixed(1)}`;
  return frame(
    svg('line', { x1: 26, x2: 26, y1: -17, y2: 17, class: 'lens__track' }),
    svg('path', { d: path(0), class: 'lens__ideal' }),
    svg('path', { d: path(drop(before.slipMm)), class: 'lens__before' }),
    svg('path', { d: path(drop(now.slipMm)), class: 'lens__now' })
  );
};

/** Einzelne Bilder für eine Eigenart: vorher gestrichelt, nachher hell. */
export const swayPicture = (now: number, before: number): SVGElement => frame(svg('path', { d: trace(now), class: 'lens__now' }), svg('path', { d: trace(before), class: 'lens__before' }));
export const spreadPicture = (now: number, before: number): SVGElement => frame(svg('circle', { r: (now * 1.6).toFixed(1), class: 'lens__now' }), svg('circle', { r: (before * 1.6).toFixed(1), class: 'lens__before' }), svg('circle', { r: 1, class: 'lens__mark' }));
export const windowPicture = (now: DartEffects, before: DartEffects): SVGElement => time(now, before);

export interface LensContent {
  now: DartStats;
  before: DartStats;
  /** Womit verglichen wird, zum Beispiel „ohne Ausbau“. */
  versus: string;
  assist: AssistId;
}

/** Macht die vier Werte sichtbar: Kreise auf der Triple 20 und drei kleine Bilder, dazu echte Maße. */
export const statLens = ({ now, before, versus, assist }: LensContent): HTMLElement => {
  const [a, b] = [effectsOf(now, assist), effectsOf(before, assist)];
  const idle = idleStats(assist);
  const same = (Object.keys(a) as (keyof DartEffects)[]).every((key) => Math.abs(a[key] - b[key]) < 0.05);
  const big = tripleView(REACH, { class: 'lens__picture', 'aria-hidden': 'true' });
  const circle = (mm: number, name: string): SVGElement => svg('circle', { cy: TRIPLE_Y, r: mm.toFixed(2), class: name });
  big.append(circle(a.spreadMm, 'group__now'), ...(same ? [] : [circle(b.spreadMm, 'group__before')]), svg('circle', { cy: TRIPLE_Y, r: 0.5, class: 'group__mean' }));
  const cell = (id: StatId, picture: SVGElement, text: string): HTMLElement => {
    const off = idle.includes(id);
    return h('li', { class: off ? 'lens__cell lens__cell--idle' : 'lens__cell' }, picture, h('strong', {}, rpgText.stats[id]), h('small', {}, off ? t.idle : text));
  };
  return h(
    'figure',
    { class: 'lens' },
    big,
    h('figcaption', {}, h('strong', {}, rpgText.stats.precision), h('span', {}, t.spread(a.spreadMm, b.spreadMm)), h('small', {}, t.explain), !same && h('small', { class: 'lens__key' }, versus)),
    h('ul', {}, cell('stability', sway(a, b), t.sway(a.swayMm, b.swayMm)), cell('forgiveness', time(a, b), t.window(a.windowMs, b.windowMs)), cell('speed', speed(a, b), t.slip(a.slipMm, b.slipMm)))
  );
};
