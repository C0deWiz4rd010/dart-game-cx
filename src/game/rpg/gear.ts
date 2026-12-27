import { dartSetById, type DartSet } from '../darts/catalogue';
import { printLook, type FlightPrint } from '../darts/print';
import type { Field } from '../rules/board';
import type { ProfileId, SaveV2 } from '../save/schema';
import type { DartStats } from '../throw/dartStats';
import { PART_SHIFT, partsOf, type Parts } from './parts';
import { playerLevel, rpgOf, skillLevels, styleOf } from './player';
import { FINISH_LEVEL, MASTER_LEVEL, MAX_POLISH_PER_STAT, TRAIT_LEVEL, TRAIT_UP_LEVEL, polishPoints, setLevel } from './setLevel';
import { STYLE_IDS, type StyleId } from './style';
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
  /** Bühnenerfahrung, 0 bis 1. Fehlt in älteren Ständen. */
  cool?: number;
  /** Ab Set-Stufe 9 wirkt die Eigenart stärker. */
  traitUp?: true;
  /** Spielstil, ab Spielerstufe 5. */
  style?: StyleId;
}

/** Diese Fertigkeiten heben je einen Wert. Nerven und Ausdauer wirken nur im passenden Augenblick. */
export const SKILL_FOR: Record<StatId, SkillId> = { precision: 'auge', stability: 'ruhe', speed: 'arm', forgiveness: 'timing' };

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

export const totals = (sources: Record<StatId, StatSource>): Record<StatId, number> => ({ precision: sources.precision.total, stability: sources.stability.total, speed: sources.speed.total, forgiveness: sources.forgiveness.total });

/** Probewurf mit einem Set oder Teil, das einem vielleicht noch nicht gehört. */
export const trialGear = (save: SaveV2, setId: string, parts: Parts): Gear =>
  ownGear({ ...save, owner: { ...save.owner, dart: { ...save.owner.dart, barrelId: setId } }, rpg: withGear(save, setId, { parts }) });

/** Bühnenerfahrung: Spielerstufe, gewonnene Turniere und Treffer, als es heiß wurde. */
export const coolOf = (save: Pick<SaveV2, 'rpg' | 'stats' | 'career'>): number => {
  const rpg = rpgOf(save);
  const part = (have: number, goal: number): number => Math.min(have / goal, 1);
  return Math.round(100 * (0.5 * part(playerLevel(rpg).level - 1, 24) + 0.3 * part(save.career.cupsWon + 2 * (save.career.crownsWon ?? 0), 3) + 0.2 * part(rpg.iced ?? 0, 10))) / 100;
};

/** Ausrüstung des Besitzers für ein Match. */
export const ownGear = (save: SaveV2): Gear => {
  const style = styleOf(rpgOf(save));
  const set = dartSetById(save.owner.dart.barrelId);
  const sources = statSources(save, set);
  const { level } = setLevel(save.setStats?.[set.id]);
  const skills = skillLevels(rpgOf(save));
  return {
    set: set.id,
    stats: { ...set.stats, ...Object.fromEntries(STAT_IDS.map((id) => [id, sources[id].total])) },
    nerve: skills.nerven,
    stamina: skills.ausdauer,
    ...(coolOf(save) > 0 && { cool: coolOf(save) }),
    trait: level >= TRAIT_LEVEL ? gearFor(save, set.id).trait : null,
    ...(level >= TRAIT_UP_LEVEL && { traitUp: true as const }),
    ...(style && { style })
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
    (raw.cool === undefined || within(raw.cool, 0, 1)) &&
    (raw.trait === null || TRAIT_IDS.includes(raw.trait as TraitId)) &&
    (raw.traitUp === undefined || raw.traitUp === true) &&
    (raw.style === undefined || STYLE_IDS.includes(raw.style as StyleId))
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
  /** Der vorige eigene Dart hat dasselbe Doppel verfehlt. */
  again: boolean;
  /** Eigene Aufnahme in diesem Leg, ab 1. */
  visit: number;
}

/** So wirkt eine Eigenart: vor Set-Stufe 9 und danach. */
type Step = readonly [plain: number, better: number];
export const TRAIT_EFFECT = {
  zweiterAtem: { sway: [0.82, 0.72] },
  magnetisch: { bounce: [0.6, 0.5] },
  fruehstarter: { window: [1.2, 1.35] },
  schlussakt: { sway: [0.91, 0.89] },
  bullenauge: { residual: [0.9, 0.84], sway: [0.9, 0.84] },
  doppelnase: { residual: [0.92, 0.87], sway: [0.8, 0.7] },
  dauerlaeufer: { tiredMs: [1500, 2500], sway: [0.93, 0.9] },
  /** Münzen für jedes gegen eine Figur gewonnene Leg. */
  gluecksbringer: { coins: [3, 5] }
} as const satisfies Record<TraitId, Partial<Record<'sway' | 'residual' | 'window' | 'bounce' | 'tiredMs' | 'coins', Step>>>;

/** Ab dieser Aufnahme hat der Dauerläufer den längeren Atem. */
export const LONG_LEG = 6;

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

/** Was die Eigenart an genau diesem Dart ändert. `null`, solange sie nicht greift. */
export const traitAt = ({ trait, traitUp }: Pick<Gear, 'trait' | 'traitUp'>, { dart, missed, aimed, again, visit }: Moment): Partial<Tweak> | null => {
  const step = traitUp ? 1 : 0;
  const e = TRAIT_EFFECT;
  switch (trait) {
    case 'zweiterAtem':
      return missed ? { sway: e.zweiterAtem.sway[step] } : null;
    case 'fruehstarter':
      return dart === 0 ? { window: e.fruehstarter.window[step] } : null;
    case 'schlussakt':
      return dart === 2 ? { sway: e.schlussakt.sway[step] } : null;
    case 'bullenauge':
      return aimed?.segment === 25 ? { residual: e.bullenauge.residual[step], sway: e.bullenauge.sway[step] } : null;
    case 'doppelnase':
      return aimed?.ring === 'double' ? { residual: e.doppelnase.residual[step], ...(again && { sway: e.doppelnase.sway[step] }) } : null;
    case 'dauerlaeufer':
      return visit >= LONG_LEG ? { sway: e.dauerlaeufer.sway[step] } : null;
    default:
      return null;
  }
};

export const tweakOf = (gear: Pick<Gear, 'nerve' | 'stamina' | 'trait' | 'traitUp'>, moment: Moment): Tweak => {
  const { nerve, stamina, trait, traitUp } = gear;
  const step = traitUp ? 1 : 0;
  const { sway = 1, residual = 1, window = 1 } = traitAt(gear, moment) ?? {};
  return {
    sway: sway * (moment.finishing ? 1 - NERVE * nerve : 1),
    residual,
    window,
    // Diese beiden gelten immer. Ob sie etwas gerettet haben, zeigt sich erst am Draht oder nach langem Halten.
    bounce: trait === 'magnetisch' ? TRAIT_EFFECT.magnetisch.bounce[step] : 1,
    tiredMs: TIRED_MS + 400 * stamina + (trait === 'dauerlaeufer' ? TRAIT_EFFECT.dauerlaeufer.tiredMs[step] : 0)
  };
};

/** So viel ruhiger macht jede Stufe Nerven den Dart, der das Leg beenden kann. */
export const NERVE = 0.015;

// --- Aussehen --------------------------------------------------------------

/** Veredelung, Leuchtspur und Gravur eines Sets. */
export interface SetLook {
  finish: FinishId | null;
  /** Meisterschliff: Name auf dem Barrel und eine Leuchtspur im Flug. */
  engraved: string | null;
  /** Selbst gestalteter Flight. */
  print?: FlightPrint;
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
  const { print } = gear;
  return { ...withParts(set, gear.parts), ...((finish || engraved || print) && { look: { finish, engraved, ...(print && { print }) } }) };
};

/** Gleiches Aussehen, gleicher Schlüssel. */
export const lookKey = ({ id, tip, shaft, flight, look }: DressedSet): string => [id, tip.shape, shaft.shape, shaft.lengthMm, flight.shape, look?.finish ?? '', look?.engraved ?? '', look?.print ? printLook(look.print) : ''].join('|');

/** Ob ein Set noch so aussieht, wie es gebaut wurde. */
export const isStock = (set: DressedSet): boolean => lookKey(set) === lookKey(dartSetById(set.id));

/** Ausrüstung mit einem anderen Set, sonst wie beim Beginn des Matches. */
export const gearWith = (save: SaveV2, profile: ProfileId, setId: string, isFair: boolean): Gear =>
  profile === 'owner' && !isFair ? ownGear({ ...save, owner: { ...save.owner, dart: { ...save.owner.dart, barrelId: setId } } }) : plainGear(setId);
