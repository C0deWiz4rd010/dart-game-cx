import type { SaveV2 } from '../save/schema';
import { progressIn, type LevelProgress } from './setLevel';
import { STYLE_LEVEL, type StyleId } from './style';
import { SKILL_IDS, emptyRpg, type RpgState, type SkillId } from './state';

export const MAX_LEVEL = 30;
/** Stufe 2 nach dem ersten Match, Stufe 30 nach rund 250. */
export const PLAYER_LEVELS: readonly number[] = Array.from({ length: MAX_LEVEL }, (_, i) => 20 * i * (i + 1));
export const LEVELS_PER_TALENT = 3;

export const XP = { match: 20, win: 25, daily: 40, star: 15, feat: 25 } as const;

/** Ohne eigenes Feld beginnt der Spieler nicht bei null: Würfe und Siege von früher zählen. */
export const rpgOf = ({ rpg, stats }: Pick<SaveV2, 'rpg' | 'stats'>): RpgState => rpg ?? emptyRpg(stats.darts + 15 * stats.legsWon);

export const playerLevel = (rpg: RpgState): LevelProgress => progressIn(PLAYER_LEVELS, rpg.xp);

/** Der Stil gilt erst ab seiner Stufe. */
export const styleOf = (rpg: RpgState): StyleId | null => (playerLevel(rpg).level >= STYLE_LEVEL ? (rpg.style ?? null) : null);

// --- Fertigkeiten ----------------------------------------------------------

export const MAX_SKILL = 6;
/** Übungspunkte je Wert. Eine Übung mit drei Sternen bringt drei. */
export const SKILL_LEVELS = [0, 2, 5, 10, 17, 26, 38] as const;

export const skillProgress = (rpg: RpgState, id: SkillId): LevelProgress => {
  const { level, ...rest } = progressIn(SKILL_LEVELS, rpg.skills[id]);
  return { ...rest, level: level - 1 };
};
export const skillLevel = (rpg: RpgState, id: SkillId): number => skillProgress(rpg, id).level;
export const skillLevels = (rpg: RpgState): Record<SkillId, number> => Object.fromEntries(SKILL_IDS.map((id) => [id, skillLevel(rpg, id)])) as Record<SkillId, number>;

/** So viele Übungen zählen am Tag voll, danach die Hälfte. */
export const FULL_PRACTICE = 5;

/** So viele Übungen zählen heute noch voll. Eine Lokalrunde kann welche dazugeben. */
export const fullDrillsLeft = ({ practice }: RpgState, day: string): number => (practice.day === day ? Math.max(0, FULL_PRACTICE + (practice.extra ?? 0) - practice.count) : FULL_PRACTICE);

export interface PracticeResult {
  rpg: RpgState;
  points: number;
  xp: number;
  /** Neuer Wert, falls er gestiegen ist. */
  raised: number | null;
}

export const practise = (rpg: RpgState, id: SkillId, stars: number, day: string): PracticeResult => {
  const today = rpg.practice.day === day ? rpg.practice : { day, count: 0 };
  const share = fullDrillsLeft(rpg, day) > 0 ? 1 : 0.5;
  const points = stars * share;
  const xp = Math.round(stars * XP.star * share);
  const next: RpgState = {
    ...rpg,
    xp: rpg.xp + xp,
    skills: { ...rpg.skills, [id]: rpg.skills[id] + points },
    stars: { ...rpg.stars, [id]: Math.max(rpg.stars[id], stars) },
    practice: { ...today, count: today.count + (stars > 0 ? 1 : 0) }
  };
  const level = skillLevel(next, id);
  return { rpg: next, points, xp, raised: level > skillLevel(rpg, id) ? level : null };
};

// --- Talente ---------------------------------------------------------------

export const BRANCHES = ['kneipe', 'buehne', 'automat'] as const;
export type BranchId = (typeof BRANCHES)[number];

/** Je Zweig vier Talente, der Reihe nach. Sie ändern Lohn und Komfort, nicht die Hand. */
export const TALENTS = {
  kneipe: ['rabatt', 'trinkgeld', 'tagwerk', 'anschreiben'],
  buehne: ['rampensau', 'konfetti', 'turnierkasse', 'heimspiel'],
  automat: ['bonusrunde', 'langeLeitung', 'nachgluehen', 'zweiteChance']
} as const satisfies Record<BranchId, readonly string[]>;
export type TalentId = (typeof TALENTS)[BranchId][number];

export const talentPoints = (rpg: RpgState): number => Math.floor(playerLevel(rpg).level / LEVELS_PER_TALENT);
export const freePoints = (rpg: RpgState): number => talentPoints(rpg) - rpg.talents.length;
export const hasTalent = (rpg: RpgState, id: TalentId): boolean => rpg.talents.includes(id);

const branchOf = (id: TalentId): readonly string[] => Object.values(TALENTS).find((list: readonly string[]) => list.includes(id)) ?? [];

/** Der Vorgänger im Zweig muss schon da sein. */
export const canLearn = (rpg: RpgState, id: TalentId): boolean => {
  const branch = branchOf(id);
  const at = branch.indexOf(id);
  return freePoints(rpg) > 0 && !hasTalent(rpg, id) && (at === 0 || rpg.talents.includes(branch[at - 1]));
};

export const learn = (rpg: RpgState, id: TalentId): RpgState => (canLearn(rpg, id) ? { ...rpg, talents: [...rpg.talents, id] } : rpg);

/** Preis nach Rabatt. */
export const priceFor = (rpg: RpgState, price: number): number => Math.round(price * (1 - (hasTalent(rpg, 'rabatt') ? 0.1 : 0) - (hasTalent(rpg, 'anschreiben') ? 0.1 : 0)));
