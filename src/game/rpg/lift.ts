import { effectsOf, type DartEffects } from '../throw/dartEffects';
import { MAX_STAT, MIN_STAT, NERVE, SKILL_FOR, TIRED_MS, ownGear } from './gear';
import type { SaveV2 } from '../save/schema';
import { MAX_SKILL, skillLevels, rpgOf } from './player';
import { SKILL_IDS, STAT_IDS, type RpgState, type SkillId } from './state';

/** Was ein Wurf bei einer Stufe wirklich hergibt. */
export interface LiftEffects extends DartEffects {
  /** Schwanken, wenn dieser Dart das Leg beenden kann. */
  finishMm: number;
  tiredMs: number;
}

/** Vergleich nach einer gestiegenen Fertigkeit, alles andere bleibt gleich. */
export interface Lift {
  skill: SkillId;
  from: number;
  to: number;
  before: LiftEffects;
  now: LiftEffects;
  /** Dieselbe Hand ganz ohne und ganz mit dieser Fertigkeit, damit ein kleiner Schritt einzuordnen ist. */
  least: LiftEffects;
  most: LiftEffects;
}

/** Wirkung der eigenen Hand, wenn nur diese Fertigkeit auf `level` stünde. */
export const effectsAt = (save: SaveV2, skill: SkillId, level: number): LiftEffects => {
  const gear = ownGear(save);
  const shift = level - skillLevels(rpgOf(save))[skill];
  const stats = { ...gear.stats };
  for (const id of STAT_IDS) if (SKILL_FOR[id] === skill) stats[id] = Math.min(MAX_STAT, Math.max(MIN_STAT, stats[id] + shift));
  const effects = effectsOf(stats, save.owner.assist);
  const nerve = skill === 'nerven' ? level : gear.nerve;
  const stamina = skill === 'ausdauer' ? level : gear.stamina;
  return { ...effects, finishMm: effects.swayMm * (1 - NERVE * nerve), tiredMs: TIRED_MS + 400 * stamina };
};

export const liftOf = (save: SaveV2, skill: SkillId, from: number): Lift => {
  const to = skillLevels(rpgOf(save))[skill];
  const at = (level: number): LiftEffects => effectsAt(save, skill, level);
  return { skill, from, to, before: at(from), now: at(to), least: at(0), most: at(MAX_SKILL) };
};

// --- Aufnäher --------------------------------------------------------------

/** Ab diesen Stufen gibt es einen Aufnäher in Bronze, Silber und Gold. */
export const PATCH_AT = [2, 4, 6] as const;
/** 0 = noch keiner, 1 bis 3 = Bronze, Silber, Gold. */
export const patchRank = (level: number): number => PATCH_AT.filter((at) => level >= at).length;
/** Sterne über dem Zeichen auf dem Shirt: einer je Fertigkeit mit Aufnäher. */
export const shirtStars = (rpg: RpgState): number => {
  const levels = skillLevels(rpg);
  return SKILL_IDS.filter((id) => patchRank(levels[id]) > 0).length;
};
