import { h } from '../dom';
import { pictureUrl } from '../picture';
import { svg } from '../radar';
import type { Bar, Gauge } from './statsView';

/** Vom linken bis zum rechten Anschlag, unten bleibt Platz für die Zahl. */
const SWEEP = 240;
const TICKS = 20;

const angleOf = (share: number): number => (Math.min(Math.max(share, 0), 1) - 0.5) * SWEEP;

/** Rundes Messinginstrument. Der Zeiger schwingt sich beim Öffnen ein, die genaue Zahl steht als Text darunter. */
const gauge = ({ label, value, top, text, note, unit }: Gauge, big: boolean): HTMLElement => {
  const face = svg('svg', { viewBox: '-100 -100 200 200', class: 'gauge__face', 'aria-hidden': 'true' });
  const steps = big ? 5 : 2;
  for (let i = 0; i <= TICKS; i++) {
    const main = i % (TICKS / steps) === 0;
    face.append(svg('line', { x1: 0, x2: 0, y1: -78, y2: main ? -65 : -71, transform: `rotate(${angleOf(i / TICKS)})`, class: main ? 'gauge__tick gauge__tick--main' : 'gauge__tick' }));
  }
  for (let i = 0; i <= steps; i++) {
    const a = (angleOf(i / steps) * Math.PI) / 180;
    face.append(svg('text', { x: (Math.sin(a) * 51).toFixed(1), y: (-Math.cos(a) * 51).toFixed(1), class: 'gauge__number' }, String(Math.round((top * i) / steps))));
  }
  if (value !== null) {
    const needle = svg('g', { class: 'gauge__needle' }, '');
    needle.setAttribute('style', `--angle:${angleOf(value / top).toFixed(1)}deg`);
    needle.append(svg('path', { d: 'M-3.4 18 L-1.1 -70 L1.1 -70 L3.4 18Z' }));
    face.append(needle);
  }
  face.append(svg('circle', { r: 7.5, class: 'gauge__hub' }), svg('text', { x: 0, y: 62, class: 'gauge__unit' }, unit));
  return h(
    'div',
    { class: big ? 'gauge gauge--big' : 'gauge' },
    h('div', { class: 'gauge__case' }, h('img', { src: pictureUrl('instrument'), alt: '', width: 360, height: 360, draggable: false }), face),
    h('div', { class: 'gauge__plate' }, h('dt', {}, label), h('dd', {}, h('strong', {}, text), note !== undefined && h('small', {}, note)))
  );
};

/** Das erste Instrument steht groß in der Mitte. */
export const gauges = (list: readonly Gauge[]): HTMLElement => h('dl', { class: 'gauges' }, ...list.map((entry, i) => gauge(entry, i === 0)));

/** Zählwerk mit Ziffernrollen. Vorgelesen wird die ganze Zahl. */
export const counters = (list: readonly (readonly [string, string])[]): HTMLElement =>
  h('dl', { class: 'counters' }, ...list.map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, h('span', { class: 'sr-only' }, value), h('span', { class: 'drums', 'aria-hidden': 'true' }, ...[...value].map((sign) => h('i', { class: /\d/.test(sign) ? undefined : 'drums__gap' }, sign)))))));

/** Waagerechte Balken auf Papier. Der dunkle Teil ist der Anteil, die Zahl steht immer daneben. */
export const bars = (list: readonly Bar[], legend?: string): HTMLElement => {
  const top = Math.max(...list.map(({ value }) => value), 1e-9);
  return h(
    'figure',
    { class: 'bars paper' },
    legend !== undefined && h('figcaption', { class: 'note' }, legend),
    h('dl', {}, ...list.map(({ label, value, part, text }) => h('div', {}, h('dt', {}, label), h('dd', {}, h('span', { class: 'bars__track', 'aria-hidden': 'true', style: `--all:${((value / top) * 100).toFixed(1)}%;--part:${(((part ?? value) / Math.max(value, 1e-9)) * 100).toFixed(1)}%` }), h('span', {}, text)))))
  );
};
