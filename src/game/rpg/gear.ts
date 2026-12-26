import { dartSetById, type DartSet } from '../darts/catalogue';
import type { Field } from '../rules/board';
import type { SaveV2 } from '../save/schema';
import type { DartStats } from '../throw/dartStats';
import { PART_SHIFT, partsOf, type Parts } from './parts';
import { rpgOf, skillLevels } from './player';
import { FINISH_LEVEL, MASTER_LEVEL, MAX_POLISH_PER_STAT, TRAIT_LEVEL, polishPoints, setLevel } from './setLevel';
import { STAT_IDS, TRAIT_IDS, emptyGear, type FinishId, type RpgState, type SetGear, type SkillId, type StatId, type TraitId } from './state';

export const MIN_STAT = 40;
export const MAX_STAT = 90;

/** Alles, was in einem Match zählt. Es steht beim Beginn fest und liegt beim Platz, Fortsetzen ändert also nichts. */
export interface Gear {
  set: string;
  stats: DartStats;
  /** Werte aus dem Training, 0 bis 6. */
  nerve: number;
  stamina: number;
  trait: TraitId | null;
}

/** Diese Fertigkeiten heben je einen Wert. Nerven und Ausdauer wirken nur im passenden Augenblick. */
const SKILL_FOR: Record<StatId, SkillId> = { precision: 'auge', stability: 'ruhe', speed: 'arm', forgiveness: 'timing' };

export interface StatSource {
  set: number;
  polish: number;
  parts: number;
  training: number;
  total: number;
}

/** Gültige Schliffpunkte: nicht mehr, als die Stufe hergibt, und höchstens zwei je Wert. */
export const validPolish = (polish: readonly StatId[], level: number): StatId[] =>
  polish.filter((id, i) => polish.slice(0, i).filter((other) => other === id).length < MAX_POLISH_PER_STAT).slice(0, polishPoints(level));

export const gearFor = (save: Pick<SaveV2, 'rpg' | 'stats'>, setId: string): SetGear => rpgOf(save).sets[setId] ?? emptyGear();

/** Schliffpunkte dieses Sets, die noch niemand vergeben hat. */
export const freePolish = (save: Pick<SaveV2, 'rpg' | 'stats' | 'setStats'>, setId: string): number => {
  const { level } = setLevel(save.setStats?.[setId]);
  return polishPoints(level) - validPolish(gearFor(save, setId).polish, level).length;
};

/** Ändert den Ausbau eines Sets. */
export const withGear = (save: Pick<SaveV2, 'rpg' | 'stats'>, setId: string, patch: Partial<SetGear>): RpgState => {
  const rpg = rpgOf(save);
  return { ...rpg, sets: { ...rpg.sets, [setId]: { ...gearFor(save, setId), ...patch } } };
};

/** Woraus sich jeder Wert zusammensetzt. `parts` und `polish` erlauben der Werkbank einen Blick voraus. */
export const statSources = (save: Pick<SaveV2, 'rpg' | 'stats' | 'setStats'>, set: DartSet, gear: SetGear = gearFor(save, set.id)): Record<StatId, StatSource> => {
  const { level } = setLevel(save.setStats?.[set.id]);
  const polish = validPolish(gear.polish, level);
  const parts = partsOf(gear.parts);
  const skills = skillLevels(rpgOf(save));
  return Object.fromEntries(
    STAT_IDS.map((id): [StatId, StatSource] => {
      const source = {
        set: set.stats[id],
        polish: polish.filter((entry) => entry === id).length,
        parts: PART_SHIFT * (parts.filter(({ up }) => up === id).length - parts.filter(({ down }) => down === id).length),
        training: skills[SKILL_FOR[id]]
      };
      return [id, { ...source, total: Math.min(MAX_STAT, Math.max(MIN_STAT, source.set + source.polish + source.parts + source.training)) }];
    })
  ) as Record<StatId, StatSource>;
};

/** Ausrüstung des Besitzers für ein Match. */
export const ownGear = (save: SaveV2): Gear => {
  const set = dartSetById(save.owner.dart.barrelId);
  const sources = statSources(save, set);
  const { level } = setLevel(save.setStats?.[set.id]);
  const skills = skillLevels(rpgOf(save));
  return {
    set: set.id,
    stats: { ...set.stats, ...Object.fromEntries(STAT_IDS.map((id) => [id, sources[id].total])) },
    nerve: skills.nerven,
    stamina: skills.ausdauer,
    trait: level >= TRAIT_LEVEL ? gearFor(save, set.id).trait : null
  };
};

/** Dasselbe Set ohne jeden Bonus, für „Gleiche Bedingungen“ und Gäste. */
export const plainGear = (setId: string): Gear => {
  const { id, stats } = dartSetById(setId);
  return { set: id, stats, nerve: 0, stamina: 0, trait: null };
};

/** Prüft, was aus einem gespeicherten Match kommt. */
export const isGear = (value: unknown): value is Gear => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof Gear, unknown>>;
  const stats = (typeof raw.stats === 'object' && raw.stats !== null ? raw.stats : {}) as Partial<Record<keyof DartStats, unknown>>;
  const within = (n: unknown, min: number, max: number): boolean => typeof n === 'number' && n >= min && n <= max;
  return (
    typeof raw.set === 'string' &&
    STAT_IDS.every((id) => within(stats[id], MIN_STAT, MAX_STAT)) &&
    within(stats.weightG, 10, 40) &&
    within(raw.nerve, 0, 6) &&
    within(raw.stamina, 0, 6) &&
    (raw.trait === null || TRAIT_IDS.includes(raw.trait as TraitId))
  );
};

// --- Wirkung im Augenblick -------------------------------------------------

export interface Moment {
  /** Dart in der Aufnahme, 0 bis 2. */
  dart: number;
  /** Der vorige Dart dieser Aufnahme ging daneben. */
  missed: boolean;
  /** Worauf gerade gezielt wird. */
  aimed: Field | null;
  /** Dieser Dart kann das Leg beenden. */
  finishing: boolean;
}

/** Faktoren auf den Wurf. 1 lässt alles, wie es ist. */
export interface Tweak {
  sway: number;
  residual: number;
  window: number;
  bounce: number;
  /** Ab dann wird der Arm müde. */
  tiredMs: number;
}

export const TIRED_MS = 4000;
export const NO_TWEAK: Tweak = { sway: 1, residual: 1, window: 1, bounce: 1, tiredMs: TIRED_MS };

export const tweakOf = ({ nerve, stamina, trait }: Pick<Gear, 'nerve' | 'stamina' | 'trait'>, { dart, missed, aimed, finishing }: Moment): Tweak => {
  const tweak = { ...NO_TWEAK, tiredMs: TIRED_MS + 400 * stamina };
  if (finishing) tweak.sway *= 1 - 0.03 * nerve;
  if (trait === 'zweiterAtem' && missed) tweak.sway *= 0.85;
  if (trait === 'magnetisch') tweak.bounce = 0.4;
  if (trait === 'fruehstarter' && dart === 0) tweak.window *= 1.15;
  if (trait === 'schlussakt' && dart === 2) tweak.sway *= 0.9;
  if (trait === 'bullenauge' && aimed?.segment === 25) tweak.residual *= 0.92;
  if (trait === 'doppelnase' && aimed?.ring === 'double') tweak.residual *= 0.94;
  if (trait === 'dauerlaeufer') tweak.tiredMs += 1000;
  return tweak;
};

/** Der Glücksbringer bringt für jedes gewonnene Leg Münzen. */
export const LUCKY_COINS = 3;

// --- Aussehen --------------------------------------------------------------

/** Veredelung, Leuchtspur und Gravur eines Sets. */
export interface SetLook {
  finish: FinishId | null;
  /** Meisterschliff: Name auf dem Barrel und eine Leuchtspur im Flug. */
  engraved: string | null;
}

export type DressedSet = DartSet & { look?: SetLook };

export const withParts = (set: DartSet, parts: Parts): DartSet =>
  partsOf(parts).reduce<DartSet>(
    (now, { look }) => ({
      ...now,
      ...(look.tip && { tip: { ...now.tip, shape: look.tip } }),
      ...(look.shaft && { shaft: { ...now.shaft, ...look.shaft } }),
      ...(look.flight && { flight: { ...now.flight, shape: look.flight } })
    }),
    set
  );

/** So sieht das Set des Besitzers aus, mit Teilen, Veredelung und Gravur. */
export const dressedSet = (save: Pick<SaveV2, 'rpg' | 'stats' | 'setStats' | 'owner'>, setId: string, gear: SetGear = gearFor(save, dartSetById(setId).id)): DressedSet => {
  const set = dartSetById(setId);
  const { level } = setLevel(save.setStats?.[set.id]);
  const finish = level >= FINISH_LEVEL ? gear.finish : null;
  const engraved = level >= MASTER_LEVEL ? save.owner.name : null;
  return { ...withParts(set, gear.parts), ...((finish || engraved) && { look: { finish, engraved } }) };
};

/** Gleiches Aussehen, gleicher Schlüssel. */
export const lookKey = ({ id, tip, shaft, flight, look }: DressedSet): string => [id, tip.shape, shaft.shape, shaft.lengthMm, flight.shape, look?.finish ?? '', look?.engraved ?? ''].join('|');
