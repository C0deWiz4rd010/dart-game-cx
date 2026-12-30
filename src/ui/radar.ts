import { STAT_IDS, type StatId } from '../game/rpg/state';
import { rpgText } from './texts/rpg';

const SVG = 'http://www.w3.org/2000/svg';
const MIN = 40;
const MAX = 90;
const R = 74;
/** Oben, rechts, unten, links. */
const AXES: Record<StatId, readonly [number, number]> = { precision: [0, -1], stability: [1, 0], speed: [0, 1], forgiveness: [-1, 0] };

export type StatValues = Record<StatId, number>;

export const svg = (tag: string, attrs: Record<string, string | number>, text = ''): SVGElement => {
  const el = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  if (text) el.textContent = text;
  return el;
};

/** Ganz innen bleibt ein kleiner Rest, sonst fiele ein Wert von 40 auf den Mittelpunkt. */
const reach = (value: number): number => (0.12 + 0.88 * ((Math.min(MAX, Math.max(MIN, value)) - MIN) / (MAX - MIN))) * R;
const shape = (values: StatValues): string => STAT_IDS.map((id) => AXES[id].map((axis) => (axis * reach(values[id])).toFixed(1)).join(',')).join(' ');
const all = (value: number): StatValues => ({ precision: value, stability: value, speed: value, forgiveness: value });

/** Vier Werte als Netz: außen die Obergrenze, gestrichelt der Vergleich, gefüllt der jetzige Stand. Vorgelesen werden die Zahlen. */
export const radar = (now: StatValues, before?: StatValues): SVGElement => {
  const text = STAT_IDS.map((id) => `${rpgText.stats[id]} ${now[id]}${before && before[id] !== now[id] ? `, ${rpgText.bench.before} ${before[id]}` : ''}`).join('; ');
  // Lange Wörter wie „Forgiveness“ brauchen links und rechts mehr Platz.
  const half = Math.max(140, 90 + 6.9 * Math.max(...STAT_IDS.map((id) => (AXES[id][0] ? rpgText.stats[id].length : 0))));
  const chart = svg('svg', { viewBox: `${-half} -100 ${half * 2} 200`, class: 'radar', role: 'img', 'aria-label': `${rpgText.bench.radar}: ${text}` });
  for (const value of [50, 60, 70, 80]) chart.append(svg('polygon', { points: shape(all(value)), class: 'radar__ring' }));
  chart.append(svg('polygon', { points: shape(all(MAX)), class: 'radar__cap' }));
  for (const id of STAT_IDS) chart.append(svg('line', { x1: 0, y1: 0, x2: AXES[id][0] * R, y2: AXES[id][1] * R, class: 'radar__ring' }));
  if (before && STAT_IDS.some((id) => before[id] !== now[id])) chart.append(svg('polygon', { points: shape(before), class: 'radar__before' }));
  chart.append(svg('polygon', { points: shape(now), class: 'radar__now' }));
  for (const id of STAT_IDS) {
    const [x, y] = AXES[id];
    chart.append(svg('circle', { cx: x * reach(now[id]), cy: y * reach(now[id]), r: 3.4, class: 'radar__dot' }));
    chart.append(svg('text', { x: x * (R + 8), y: y * (R + 13) + 4, 'text-anchor': x === 0 ? 'middle' : x > 0 ? 'start' : 'end', class: 'radar__label' }, rpgText.stats[id]));
  }
  return chart;
};
