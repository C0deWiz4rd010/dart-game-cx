import { SKILL_IDS, type SkillId } from '../../game/rpg/state';
import { h } from '../dom';
import { pictureUrl } from '../picture';
import { rpgText } from '../texts/rpg';

/** Gestickter Aufnäher aus `tools/blender/aufnaeher.py`, `rank` 1 bis 3. Ohne `rank` ein leerer Platz auf dem Stoff. */
export const patch = (skill: SkillId, rank: number, attrs: Record<string, string> = {}): HTMLElement => {
  const el = h('span', { class: rank > 0 ? 'patch' : 'patch patch--none', ...attrs, ...(rank > 0 ? { role: 'img', 'aria-label': rpgText.patches.name(rpgText.skills[skill][0], rank) } : { 'aria-hidden': 'true' }) });
  if (rank > 0) {
    el.style.backgroundImage = `url("${pictureUrl('aufnaeher')}")`;
    el.style.backgroundPosition = `${(rank - 1) * 50}% ${(SKILL_IDS.indexOf(skill) * 100) / (SKILL_IDS.length - 1)}%`;
  }
  return el;
};
