import { MAX_SKILL, skillProgress } from '../game/rpg/player';
import { PATCH_AT } from '../game/rpg/lift';
import { SKILL_IDS, type RpgState, type SkillId } from '../game/rpg/state';
import { svg } from './radar';
import { rpgText } from './texts/rpg';

const R = 78;
/** Ganz innen bleibt ein kleiner Rest, sonst wäre Stufe 0 nicht zu sehen. */
const reach = (level: number): number => (0.1 + (0.9 * Math.min(level, MAX_SKILL)) / MAX_SKILL) * R;
const angleOf = (i: number): number => (i * Math.PI * 2) / SKILL_IDS.length;
const at = (i: number, r: number): [number, number] => [Math.sin(angleOf(i)) * r, -Math.cos(angleOf(i)) * r];
const shape = (levels: readonly number[]): string => levels.map((level, i) => at(i, reach(level)).map((v) => v.toFixed(1)).join(',')).join(' ');

/** Stufe samt dem Stück, das bis zur nächsten schon geübt ist. */
export const practised = (rpg: RpgState, id: SkillId): number => {
  const { level, xp, from, to } = skillProgress(rpg, id);
  return to === null ? level : level + (xp - from) / (to - from);
};

/** Sechs Fertigkeiten als Netz. Die drei kräftigen Ringe sind die Aufnäher in Bronze, Silber und Gold. */
export const skillWeb = (rpg: RpgState): SVGElement => {
  const levels = SKILL_IDS.map((id) => skillProgress(rpg, id).level);
  const names = SKILL_IDS.map((id) => rpgText.skills[id][0]);
  const chart = svg('svg', { viewBox: '-150 -108 300 216', class: 'radar web', role: 'img', 'aria-label': names.map((name, i) => `${name} ${levels[i]}`).join(', ') });
  for (let level = MAX_SKILL; level > 0; level -= 1) {
    const rank = (PATCH_AT as readonly number[]).indexOf(level) + 1;
    chart.append(svg('polygon', { points: shape(SKILL_IDS.map(() => level)), class: `radar__ring${rank > 0 ? ` web__ring web__ring--${rank}` : ''}` }));
  }
  SKILL_IDS.forEach((_, i) => {
    const [x2, y2] = at(i, R);
    chart.append(svg('line', { x1: 0, y1: 0, x2, y2, class: 'radar__ring' }));
  });
  chart.append(svg('polygon', { points: shape(SKILL_IDS.map((id) => practised(rpg, id))), class: 'radar__before' }), svg('polygon', { points: shape(levels), class: 'radar__now' }));
  SKILL_IDS.forEach((_, i) => {
    const [cx, cy] = at(i, reach(levels[i]));
    const [x, y] = at(i, R + 11);
    chart.append(svg('circle', { cx, cy, r: 3.4, class: 'radar__dot' }));
    chart.append(svg('text', { x, y: y + (Math.abs(x) < 1 ? Math.sign(y) * 5 : 0) + 4.5, 'text-anchor': Math.abs(x) < 1 ? 'middle' : x > 0 ? 'start' : 'end', class: 'radar__label' }, `${names[i]} ${levels[i]}`));
  });
  return chart;
};
