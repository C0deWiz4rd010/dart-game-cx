import { playerLevel } from './player';
import type { RpgState } from './state';

export const LEVELS_PER_TALENT = 3;

export const BRANCHES = ['kneipe', 'buehne', 'automat'] as const;
export type BranchId = (typeof BRANCHES)[number];

/** Zehn Paare, je zwei Seiten eines Bierdeckels. Sie ändern Lohn, Komfort und Stimmung, nie die Hand. */
export const PAIRS = [
  { branch: 'kneipe', sides: ['auftragsbuch', 'umtausch'] },
  { branch: 'kneipe', sides: ['rabatt', 'spendierhosen'] },
  { branch: 'kneipe', sides: ['tagwerk', 'nachschlag'] },
  { branch: 'kneipe', sides: ['anschreiben', 'lauf'] },
  { branch: 'buehne', sides: ['heimspiel', 'auswaertsspiel'] },
  { branch: 'buehne', sides: ['konfetti', 'zeitlupe'] },
  { branch: 'buehne', sides: ['rampensau', 'turnierkasse'] },
  { branch: 'buehne', sides: ['trinkgeld', 'revanche'] },
  { branch: 'automat', sides: ['langeLeitung', 'nachgluehen'] },
  { branch: 'automat', sides: ['zweiteChance', 'bonusrunde'] }
] as const;
export type TalentPair = (typeof PAIRS)[number];
export type TalentId = TalentPair['sides'][number];

export const TALENT_IDS: readonly TalentId[] = PAIRS.flatMap(({ sides }) => [...sides]);

export const hasTalent = (rpg: RpgState, id: TalentId): boolean => rpg.talents.includes(id);

const pairOf = (id: TalentId): TalentPair => PAIRS.find(({ sides }) => (sides as readonly string[]).includes(id)) as TalentPair;
/** Die andere Seite desselben Deckels. */
export const flipSide = (id: TalentId): TalentId => pairOf(id).sides.find((side) => side !== id) as TalentId;
/** Gelernte Seiten eines Paares. Aus der Zeit der Leitern können es beide sein. */
export const learnedOf = (rpg: RpgState, { sides }: TalentPair): TalentId[] => sides.filter((id) => hasTalent(rpg, id));

export const talentPoints = (rpg: RpgState): number => Math.floor(playerLevel(rpg).level / LEVELS_PER_TALENT);
/** Jedes Paar kostet einen Punkt, auch wenn man von früher beide Seiten hat. */
export const freePoints = (rpg: RpgState): number => Math.max(0, talentPoints(rpg) - PAIRS.filter((pair) => learnedOf(rpg, pair).length > 0).length);

export const canLearn = (rpg: RpgState, id: TalentId): boolean => freePoints(rpg) > 0 && learnedOf(rpg, pairOf(id)).length === 0;
export const learn = (rpg: RpgState, id: TalentId): RpgState => (canLearn(rpg, id) ? { ...rpg, talents: [...rpg.talents, id] } : rpg);

/** Umlernen dreht den Deckel um. Bezahlt wird es mit einer Lokalrunde. */
export const canRelearn = (rpg: RpgState, id: TalentId): boolean => !hasTalent(rpg, id) && hasTalent(rpg, flipSide(id));
export const relearn = (rpg: RpgState, id: TalentId): RpgState => (canRelearn(rpg, id) ? { ...rpg, talents: rpg.talents.map((old) => (old === flipSide(id) ? id : old)) } : rpg);

/** Preis nach Rabatt. */
export const priceFor = (rpg: RpgState, price: number): number => Math.round(price * (1 - (hasTalent(rpg, 'rabatt') ? 0.1 : 0) - (hasTalent(rpg, 'anschreiben') ? 0.1 : 0)));
