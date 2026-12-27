import { ASSISTS, type AssistId } from '../throw/assist';
import { causesOf, type ThrowBreakdown } from '../throw/resolveThrow';
import { MAX_SKILL, skillLevel } from './player';
import { SKILL_IDS, type Faults, type RpgState, type SkillId } from './state';

export interface Drill {
  /** Darts, die es gibt. `null` läuft gegen die Uhr. */
  darts: number | null;
  /** Höchste Punktzahl, `null` ohne Grenze. */
  most: number | null;
  /** Ab so vielen Punkten gibt es einen, zwei und drei Sterne. Nachgemessen mit `tools/balance/drills.mjs`. */
  stars: readonly [number, number, number];
}

export const DRILLS: Record<SkillId, Drill> = {
  auge: { darts: 9, most: 9, stars: [3, 6, 8] },
  ruhe: { darts: 6, most: 18, stars: [3, 7, 13] },
  arm: { darts: null, most: null, stars: [6, 12, 20] },
  timing: { darts: 9, most: 27, stars: [7, 14, 21] },
  nerven: { darts: 5, most: 20, stars: [2, 6, 11] },
  ausdauer: { darts: 30, most: 30, stars: [10, 18, 27] }
};

export const starsFor = (id: SkillId, score: number): number => DRILLS[id].stars.filter((least) => score >= least).length;

// --- Was Lotte empfiehlt -----------------------------------------------------

/** So viel bleibt von alten Würfen bei jedem neuen übrig. Etwa die letzten 60 zählen. */
const FADE = 0.983;
/** Unter so vielen gemerkten Würfen rät Lotte noch nichts aus den Fehlern. */
export const ENOUGH_THROWS = 12;

/** Merkt sich, was einen Wurf vom Ziel weggebracht hat. `finishing` ist ein vergebener Schlusswurf, `tired` langes Halten. */
export const withFault = (old: Faults | undefined, { swayMm, leftMm = swayMm, ...rest }: Pick<ThrowBreakdown, 'swayMm' | 'leftMm' | 'timingMm' | 'residualMm' | 'rushShare'>, { finishing = false, tired = false } = {}): Faults => {
  const faded = { throws: 0, spread: 0, sway: 0, timing: 0, finish: 0, tired: 0, ...old };
  for (const key of Object.keys(faded) as (keyof Faults)[]) faded[key] *= FADE;
  faded.throws += 1;
  const { spread, timing } = causesOf(rest);
  faded.spread += spread;
  faded.sway += Math.hypot(leftMm.x, leftMm.y);
  faded.timing += timing;
  if (finishing) faded.finish += 1;
  if (tired) faded.tired += 1;
  return faded;
};

/** Übliche Abweichung je Ursache in mm, gemessen an den Musterspielern aus tools/balance. Erst geteilt dadurch lassen sie sich vergleichen, Schwanken wäre sonst fast immer am größten. */
const USUAL_MM = { spread: 5, sway: 10, timing: 9 };

/** Grund für Lottes Rat, zum Nachschlagen im Text. */
export type Advice = { id: SkillId; why: keyof Faults | 'lowest' };

/** Übungen, die bei dieser Wurfhilfe nichts bringen. */
export const idleSkills = (assist: AssistId): SkillId[] => (ASSISTS[assist].timing === 0 ? ['arm', 'timing'] : []);

/** Die Übung, die gerade am meisten bringt. Ohne genug Würfe die am wenigsten geübte. `null`, wenn alles ausgereizt ist. */
export const advise = (rpg: RpgState, assist: AssistId = 'normal'): Advice | null => {
  const idle = idleSkills(assist);
  const open = (id: SkillId): boolean => skillLevel(rpg, id) < MAX_SKILL && !idle.includes(id);
  const left = SKILL_IDS.filter(open);
  if (left.length === 0) return null;
  const { faults } = rpg;
  if (faults && faults.throws >= ENOUGH_THROWS) {
    // Vergebene Schlusswürfe gibt es in jedem Leg. Erst wenn sie einen großen Teil ausmachen, sind sie das Problem.
    if (faults.finish >= faults.throws / 4 && open('nerven')) return { id: 'nerven', why: 'finish' };
    if (faults.tired >= faults.throws / 4 && open('ausdauer')) return { id: 'ausdauer', why: 'tired' };
    // Ein schnellerer Pfeil verzeiht Zeitfehler, deshalb wechseln sich Timing und Arm ab.
    const quick: SkillId = open('timing') && skillLevel(rpg, 'timing') <= skillLevel(rpg, 'arm') ? 'timing' : 'arm';
    const causes = ([['spread', 'auge'], ['sway', 'ruhe'], ['timing', quick]] as const).filter(([, id]) => open(id));
    if (causes.length > 0) {
      const [why, id] = causes.reduce((best, now) => (faults[now[0]] / USUAL_MM[now[0]] > faults[best[0]] / USUAL_MM[best[0]] ? now : best));
      return { id, why };
    }
  }
  return { id: left.reduce((best, id) => (rpg.skills[id] < rpg.skills[best] ? id : best)), why: 'lowest' };
};
