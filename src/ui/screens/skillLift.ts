import { patchRank, type Lift, type LiftEffects } from '../../game/rpg/lift';
import type { SkillId } from '../../game/rpg/state';
import type { AssistId } from '../../game/throw/assist';
import { idleStats } from '../../game/throw/dartEffects';
import { swayAt } from '../../game/throw/sway';
import type { MotionSetting } from '../../game/save/schema';
import { prefersReducedMotion } from '../a11y/motion';
import { TRIPLE_Y, boardFields } from '../boardPicture';
import { h } from '../dom';
import { svg } from '../radar';
import { rpgText } from '../texts/rpg';
import { patch } from './patch';

const t = rpgText.lift;

/** Ein bewegtes Bild: das SVG und was es zu einem Zeitpunkt zeigt. */
interface Scene {
  el: SVGElement;
  draw(ms: number): void;
  /** Zeitpunkt für ein ruhiges Standbild. */
  still: number;
}

/** Beide Seiten bekommen dieselbe Hand: gleiche Wellen, gleiche Würfe, nur die Stufe ist anders. */
const PHASES = { x1: 0.4, x2: 2.1, y1: 1.7, y2: 0.3 };
const DARTS: readonly (readonly [number, number])[] = [[0.3, -0.7], [-1.1, 0.4], [0.9, 0.8], [-0.2, 1.3], [1.6, -0.2], [-0.6, -1.2], [0.1, 0.2], [-1.7, -0.3], [0.7, -1.5], [-0.8, 0.9], [1.2, 1.1], [0.4, 0.5]];
const TRAIL_MS = 900;

const boardAt = (y: number, reach: number): SVGElement => {
  const el = svg('svg', { viewBox: `${-reach} ${y - reach * 0.75} ${2 * reach} ${1.5 * reach}`, 'aria-hidden': 'true' });
  el.append(...boardFields('steel', [18, 19, 0, 1, 2]));
  return el;
};

/** Fadenkreuz mit Spur, wie im Match. `rush` rafft langes Halten. */
const swaying = (mm: number, tiredMs: number, lengthMs: number, rush = 1, y = TRIPLE_Y): Scene => {
  const el = boardAt(y, 34);
  const trail = svg('path', { class: 'lift__trail' });
  const ring = svg('circle', { r: 7, class: 'lift__ring' });
  const dot = svg('circle', { r: 1.8, class: 'lift__dot' });
  const area = svg('circle', { cy: y, r: mm.toFixed(2), class: 'lift__reach' });
  el.append(area, trail, ring, dot);
  return {
    el,
    still: lengthMs * 0.8,
    draw: (ms) => {
      const hold = (ms % lengthMs) * rush;
      const at = (back: number): { x: number; y: number } => swayAt(Math.max(hold - back, 0), mm, PHASES, tiredMs);
      const now = at(0);
      for (const mark of [ring, dot]) {
        mark.setAttribute('cx', now.x.toFixed(2));
        mark.setAttribute('cy', (y - now.y).toFixed(2));
      }
      trail.setAttribute('d', Array.from({ length: 28 }, (_, i) => at((i * TRAIL_MS * rush) / 27)).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${(y - p.y).toFixed(1)}`).join(''));
    }
  };
};

/** Zwölf Würfe auf die Triple 20, die Hand liegt dabei ganz still. */
const grouping = (spreadMm: number): Scene => {
  const el = boardAt(TRIPLE_Y, 22);
  const dots = DARTS.map(([x, y]) => svg('circle', { cx: ((x * spreadMm) / 1.5).toFixed(2), cy: (TRIPLE_Y + (y * spreadMm) / 1.5).toFixed(2), r: 0.8, class: 'lift__hit' }));
  el.append(svg('circle', { cy: TRIPLE_Y, r: spreadMm.toFixed(2), class: 'lift__reach' }), ...dots);
  return { el, still: 4000, draw: (ms) => dots.forEach((dot, i) => dot.setAttribute('opacity', (ms % 4600) / 260 > i ? '1' : '0')) };
};

/** Ein Dart, der 20 ms zu spät losgelassen wurde, in Zeitlupe von der Seite. */
const flying = ({ slipMm, flightMs }: LiftEffects): Scene => {
  const el = svg('svg', { viewBox: '-34 -24 68 48', class: 'lift__side', 'aria-hidden': 'true' });
  const drop = Math.min(slipMm * 0.9, 26);
  const path = (mm: number): string => `M-30 0Q0 -18 27 ${(-10 + mm).toFixed(1)}`;
  const dart = svg('g', {});
  dart.append(svg('path', { d: 'M0 0L-7 0', class: 'lift__barrel' }), svg('path', { d: 'M-7 0L-11 -2.4L-10 0L-11 2.4Z', class: 'lift__flight' }));
  el.append(svg('line', { x1: 27, x2: 27, y1: -21, y2: 21, class: 'lift__wall' }), svg('path', { d: path(0), class: 'lift__ideal' }), svg('path', { d: path(drop), class: 'lift__path' }), svg('path', { d: `M31 -10V${(-10 + drop).toFixed(1)}`, class: 'lift__gap' }), dart);
  const slow = flightMs * 6;
  return {
    el,
    still: slow * 0.7,
    draw: (ms) => {
      const s = Math.min((ms % (slow + 900)) / slow, 1);
      const end = -10 + drop;
      const x = (1 - s) ** 2 * -30 + s * s * 27;
      const y = 2 * s * (1 - s) * -18 + s * s * end;
      const angle = (Math.atan2(2 * (1 - s) * -18 + 2 * s * (end + 18), 2 * (1 - s) * 30 + 2 * s * 27) * 180) / Math.PI;
      dart.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
    }
  };
};

/** Zeitachse um den Ringschluss in Zeitlupe. Im grünen Feld ist jeder Moment richtig. */
const timed = ({ windowMs }: LiftEffects): Scene => {
  const el = svg('svg', { viewBox: '-34 -24 68 48', class: 'lift__side', 'aria-hidden': 'true' });
  const half = Math.min(windowMs * 0.42, 30);
  const mark = svg('line', { y1: -12, y2: 12, class: 'lift__needle' });
  el.append(svg('rect', { x: -31, y: -7, width: 62, height: 14, rx: 7, class: 'lift__track' }), svg('rect', { x: -half, y: -7, width: 2 * half, height: 14, rx: 4, class: 'lift__zone' }), mark);
  return {
    el,
    still: 1300,
    draw: (ms) => {
      const x = -30 + 60 * ((ms % 2600) / 2600);
      mark.setAttribute('x1', x.toFixed(1));
      mark.setAttribute('x2', x.toFixed(1));
      mark.classList.toggle('is-in', Math.abs(x) <= half);
    }
  };
};

const SCENES: Record<SkillId, (effects: LiftEffects) => Scene> = {
  auge: ({ spreadMm }) => grouping(spreadMm),
  ruhe: ({ swayMm, tiredMs }) => swaying(swayMm, tiredMs, 3800),
  arm: flying,
  timing: timed,
  nerven: ({ finishMm, tiredMs }) => swaying(finishMm, tiredMs, 3800, 1, -166),
  ausdauer: ({ swayMm, tiredMs }) => swaying(swayMm, tiredMs, 4500, 2)
};

/** Die eine Zahl, um die es bei dieser Fertigkeit geht. */
const VALUE: Record<SkillId, (effects: LiftEffects) => number> = {
  auge: (e) => e.spreadMm, ruhe: (e) => e.swayMm, arm: (e) => e.slipMm, timing: (e) => e.windowMs, nerven: (e) => e.finishMm, ausdauer: (e) => e.tiredMs / 1000
};

/** Dieselbe Zahl als Text mit Einheit. */
export const skillValue = (skill: SkillId, effects: LiftEffects): string => t.unit[skill](VALUE[skill](effects));

/** Links die alte Stufe, rechts die neue, dieselbe Hand. Darunter die echten Zahlen. */
export const skillLift = (lift: Lift, assist: AssistId, motion: MotionSetting): HTMLElement => {
  const { skill, from, to, before, now, least, most } = lift;
  const scenes = [before, now].map((effects) => SCENES[skill](effects));
  const name = rpgText.skills[skill][0];
  const value = VALUE[skill];
  const side = (i: number, effects: LiftEffects): HTMLElement =>
    h('div', { class: i ? 'lift__side-by is-now' : 'lift__side-by' }, h('strong', {}, `${name} ${i ? to : from}`), scenes[i].el, h('b', {}, t.unit[skill](value(effects))));
  const rank = patchRank(to);
  const idle = (skill === 'arm' || skill === 'timing') && idleStats(assist).length > 0;
  const el = h(
    'figure',
    { class: 'lift' },
    h('div', { class: 'lift__pair' }, side(0, before), side(1, now)),
    h('figcaption', {}, h('p', {}, idle ? rpgText.lens.idle : t.what[skill]), h('small', {}, t.whole(t.unit[skill](Math.abs(value(most) - value(least)))))),
    rank > patchRank(from) && h('div', { class: 'lift__patch' }, patch(skill, rank), h('p', {}, h('strong', {}, rpgText.patches.fresh), h('small', {}, rpgText.patches.name(name, rank)), h('small', {}, rpgText.patches.where)))
  );
  if (prefersReducedMotion(motion)) {
    scenes.forEach((scene) => scene.draw(scene.still));
    return el;
  }
  let start = 0;
  const step = (now_: number): void => {
    start ||= now_;
    scenes.forEach((scene) => scene.draw(now_ - start));
    if (el.isConnected || now_ - start < 500) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return el;
};
