import { h } from '../dom';
import { svg } from '../radar';

const W = 320;
const H = 146;
const PAD = { left: 36, right: 14, top: 26, bottom: 22 };

export interface PaperPoint {
  /** Stelle auf der Zeitachse. */
  at: number;
  value: number;
  /** Steht unter der Kurve, sobald der Punkt gewählt ist. */
  text: string;
  hollow?: boolean;
}

export interface PaperChart {
  points: readonly PaperPoint[];
  top: number;
  /** Länge der Achse, sonst bis zum letzten Punkt. */
  span?: number;
  scale: (value: number) => string;
  ends?: readonly [string, string];
  marks?: readonly { at: number; sign: string }[];
  /** Zum Vorlesen, der Regler heißt anders als das Bild. */
  label: string;
  slider: string;
}

/** Kurve auf dem Papierstreifen eines Schreibers. Tippen, Maus und Pfeiltasten wählen einen Punkt, sein Text steht darunter. */
export const paperChart = ({ points, top, span, scale, ends, marks = [], label, slider: name }: PaperChart, ...below: (Node | false | null)[]): HTMLElement => {
  const last = points[points.length - 1];
  const wide = Math.max(span ?? last.at, 1);
  const x = (at: number): number => PAD.left + (at / wide) * (W - PAD.left - PAD.right);
  const y = (value: number): number => H - PAD.bottom - (value / top) * (H - PAD.top - PAD.bottom);
  const picture = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'trend__chart', role: 'img', 'aria-label': label });
  for (const value of [0, top / 2, top]) picture.append(svg('line', { x1: PAD.left, x2: W - PAD.right, y1: y(value), y2: y(value), class: 'trend__grid' }), svg('text', { x: PAD.left - 6, y: y(value) + 3.5, 'text-anchor': 'end', class: 'trend__label' }, scale(value)));
  if (ends) {
    picture.append(svg('text', { x: x(0), y: H - 6, class: 'trend__label' }, ends[0]));
    // Liegen beide Tage zu dicht beieinander, überdeckten sie sich.
    if (x(last.at) - x(0) > 100) picture.append(svg('text', { x: x(last.at), y: H - 6, 'text-anchor': 'end', class: 'trend__label' }, ends[1]));
  }
  marks.forEach(({ at, sign }, i) => {
    // Mehrere in einer Woche stehen nebeneinander.
    const beside = marks.slice(0, i).filter((other) => other.at === at).length;
    picture.append(svg('line', { x1: x(at), x2: x(at), y1: PAD.top - 6, y2: H - PAD.bottom, class: 'trend__mark' }), svg('text', { x: x(at) + beside * 11, y: PAD.top - 10, 'text-anchor': 'middle', class: 'trend__sign' }, sign));
  });
  const way = points.map(({ at, value }) => `${x(at).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
  picture.append(
    svg('polygon', { points: `${x(points[0].at).toFixed(1)},${y(0)} ${way} ${x(last.at).toFixed(1)},${y(0)}`, class: 'trend__area' }),
    svg('polyline', { points: way, class: 'trend__line' })
  );
  const hair = svg('line', { y1: PAD.top - 6, y2: H - PAD.bottom, class: 'trend__hair' });
  const dots = points.map(({ at, value, hollow }) => svg('circle', { cx: x(at).toFixed(1), cy: y(value).toFixed(1), r: 4, class: hollow ? 'trend__dot trend__dot--hollow' : 'trend__dot' }));
  picture.append(hair, ...dots);

  const text = h('p', { class: 'trend__text', 'aria-live': 'polite' });
  const show = (i: number): void => {
    text.textContent = points[i].text;
    dots.forEach((dot, k) => dot.setAttribute('r', k === i ? '6.5' : '4'));
    for (const end of ['x1', 'x2']) hair.setAttribute(end, x(points[i].at).toFixed(1));
    slider.value = String(i);
    slider.setAttribute('aria-valuetext', points[i].text);
  };
  const slider = h('input', { type: 'range', class: 'sr-only trend__slider', min: 0, max: points.length - 1, value: points.length - 1, 'aria-label': name, oninput: () => show(Number(slider.value)) });
  const pick = (event: Event): void => {
    const box = picture.getBoundingClientRect();
    const at = (((event as MouseEvent).clientX - box.left) / box.width) * W;
    const far = (point: PaperPoint): number => Math.abs(x(point.at) - at);
    show(points.reduce((best, point, i) => (far(point) < far(points[best]) ? i : best), 0));
  };
  picture.addEventListener('click', pick);
  picture.addEventListener('pointermove', (event) => {
    if ((event as PointerEvent).pointerType === 'mouse') pick(event);
  });
  show(points.length - 1);
  return h('figure', { class: 'trend paper' }, slider, picture, text, ...below);
};
