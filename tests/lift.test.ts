import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { avatarSpec, DEFAULT_AVATAR } from '../src/game/characters/avatar';
import { MAX_SKILL, SKILL_LEVELS } from '../src/game/rpg/player';
import { effectsAt, liftOf, patchRank, shirtStars } from '../src/game/rpg/lift';
import { SKILL_IDS, emptyRpg, type SkillId } from '../src/game/rpg/state';
import { defaultSave, type SaveV2 } from '../src/game/save/schema';
import { swayAt, swayTrail } from '../src/game/throw/sway';

const withSkill = (skill: SkillId, level: number): SaveV2 => {
  const save = defaultSave();
  const rpg = emptyRpg(0);
  return { ...save, rpg: { ...rpg, skills: { ...rpg.skills, [skill]: SKILL_LEVELS[level] } } };
};

describe('Vergleich nach einer Stufe', () => {
  it('zeigt bei jeder Fertigkeit eine echte Verbesserung', () => {
    const value = { auge: 'spreadMm', ruhe: 'swayMm', arm: 'slipMm', timing: 'windowMs', nerven: 'finishMm', ausdauer: 'tiredMs' } as const;
    for (const skill of SKILL_IDS) {
      const { before, now, from, to, least, most } = liftOf(withSkill(skill, 3), skill, 2);
      expect([from, to]).toEqual([2, 3]);
      const more = skill === 'timing' || skill === 'ausdauer' ? 1 : -1;
      const key = value[skill];
      expect((now[key] - before[key]) * more, skill).toBeGreaterThan(0);
      expect(Math.abs(most[key] - least[key]), skill).toBeGreaterThan(Math.abs(now[key] - before[key]) * 4);
      expect(now).toEqual(effectsAt(withSkill(skill, 5), skill, 3));
    }
  });

  it('die Spur ist genau das echte Schwanken', () => {
    const phases = { x1: 1, x2: 2, y1: 3, y2: 4 };
    const trail = swayTrail(2000, 14, phases);
    expect(trail[0]).toEqual(swayAt(2000, 14, phases));
    expect(trail[trail.length - 1]).toEqual(swayAt(1250, 14, phases));
    const reach = (mm: number): number => Math.max(...swayTrail(2000, mm, phases).map(({ x, y }) => Math.hypot(x, y)));
    expect(reach(12)).toBeLessThan(reach(15));
  });
});

describe('Aufnäher', () => {
  it('gibt es ab Stufe 2, 4 und 6', () => {
    expect(Array.from({ length: MAX_SKILL + 1 }, (_, level) => patchRank(level))).toEqual([0, 0, 1, 1, 2, 2, 3]);
    expect(existsSync('public/assets/ui/aufnaeher.webp')).toBe(true);
    expect(readFileSync('public/assets/ui/aufnaeher.webp').length).toBeLessThan(110 * 1024);
  });

  it('jede Fertigkeit mit Aufnäher ist ein Stern auf dem Shirt, ohne Zeichen gibt es keinen', () => {
    expect(shirtStars(emptyRpg(0))).toBe(0);
    expect(shirtStars(withSkill('ruhe', 2).rpg!)).toBe(1);
    expect(avatarSpec(DEFAULT_AVATAR, 'right', 2).id).not.toBe(avatarSpec(DEFAULT_AVATAR, 'right').id);
    expect(avatarSpec({ ...DEFAULT_AVATAR, logo: null }, 'right', 2)).toEqual(avatarSpec({ ...DEFAULT_AVATAR, logo: null }, 'right'));
  });
});
