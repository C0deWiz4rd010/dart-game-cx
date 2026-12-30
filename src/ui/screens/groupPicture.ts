import { dateText } from '../../i18n/lang';
import { ENOUGH_DARTS, findingOf, shapeOf, sizeOf, type Grouping, type Shape } from '../../game/career/grouping';
import { TRIPLE_Y, tripleView } from '../boardPicture';
import { h } from '../dom';
import { svg } from '../radar';
import { careerText } from '../texts/career';
import { face } from './face';
import { namesText } from '../texts/names';

const t = careerText.group;

const ellipse = ({ mean, axes, angle }: Shape, name: string): SVGElement =>
  svg('ellipse', { rx: axes[0].toFixed(1), ry: axes[1].toFixed(1), transform: `translate(${mean.x.toFixed(1)} ${(TRIPLE_Y - mean.y).toFixed(1)}) rotate(${(-angle).toFixed(1)})`, class: name });

const drawing = (now: Shape, before: Shape | null): SVGElement => {
  const reach = Math.max(28, ...[now, before].flatMap((shape) => (shape ? [Math.hypot(shape.mean.x, shape.mean.y) + shape.axes[0] + 3] : [])));
  const view = tripleView(reach, { class: 'group__picture', role: 'img', 'aria-label': t.text(Math.round(sizeOf(now)), now.n) });
  const arm = reach * 0.94;
  view.append(
    svg('line', { x1: -arm, x2: arm, y1: TRIPLE_Y, y2: TRIPLE_Y, class: 'group__cross' }),
    svg('line', { x1: 0, x2: 0, y1: TRIPLE_Y - arm, y2: TRIPLE_Y + arm, class: 'group__cross' })
  );
  if (before) view.append(ellipse(before, 'group__before'));
  view.append(ellipse(now, 'group__now'), svg('circle', { cx: now.mean.x.toFixed(1), cy: (TRIPLE_Y - now.mean.y).toFixed(1), r: (reach / 30).toFixed(1), class: 'group__mean' }));
  return view;
};

/** Dein Wurfbild: wo zwei von drei Darts landen, wenn alle auf denselben Punkt gezielt wären. */
export const groupCard = (grouping: Grouping | undefined): Node[] => {
  if (!grouping) return [];
  const title = h('h2', {}, t.title);
  const fresh = shapeOf(grouping.now);
  // Am Monatsanfang bleibt das alte Bild stehen, bis das neue etwas sagt.
  const now = fresh ?? shapeOf(grouping.before);
  if (!now) return [title, h('p', { class: 'note' }, t.wait(ENOUGH_DARTS - grouping.now.n))];
  const before = fresh ? shapeOf(grouping.before) : null;
  const finding = findingOf(now, before);
  const month = (id: string): string => dateText(new Date(`${id}-15T12:00:00`), { month: 'long' });
  const key = (name: string, text: string): HTMLElement => h('li', { class: `group__key--${name}` }, text);
  return [
    title,
    h(
      'figure',
      { class: 'group' },
      drawing(now, before),
      h(
        'figcaption',
        {},
        h('strong', {}, t.size(Math.round(sizeOf(now)))),
        h('span', {}, t.explain),
        h('ul', {}, key('now', t.month(month(fresh || !grouping.before ? grouping.now.month : grouping.before.month), now.n)), before && grouping.before && key('before', t.month(month(grouping.before.month), before.n)))
      )
    ),
    ...(finding ? [h('div', { class: 'coach-says' }, face('lotte', namesText.lotte), h('p', {}, t.says(finding)))] : [])
  ];
};
