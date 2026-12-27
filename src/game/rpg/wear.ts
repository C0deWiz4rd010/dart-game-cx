import { honourOf } from '../album/medals';
import { recordOf } from '../album/rivals';
import { BET_BAND_WINS, betsOf } from '../extras/bet';
import type { SaveV2 } from '../save/schema';
import { fameOf, glowFame } from './fame';
import { playerLevel, rpgOf, skillLevels } from './player';
import { GIFTS, ROAD, WEAR_KINDS, type BandId, type Reward, type Wear, type WearKind } from './road';
import { SKILL_IDS, type Handed } from './state';

type Holder = Pick<SaveV2, 'rpg' | 'stats' | 'album' | 'career' | 'bets'>;

/** Gibt es nur für gewonnene Wetten. */
export const BET_BAND: BandId = 'wette';

const levelOf = (kind: WearKind, id: string): number | null => [...ROAD].find(([, reward]) => reward.kind === kind && 'id' in reward && reward.id === id)?.[0] ?? null;

export const isOwned = (save: Holder, kind: WearKind, id: string): boolean => {
  if (id === BET_BAND) return betsOf(save).won >= BET_BAND_WINS;
  const gift = kind === 'band' ? GIFTS[id as BandId] : undefined;
  if (gift) return recordOf(save, gift.from).won >= gift.wins;
  const fame = kind === 'glow' ? glowFame(id) : null;
  if (fame !== null) return fameOf(save) >= fame;
  const level = levelOf(kind, id);
  return level !== null && playerLevel(rpgOf(save)).level >= level;
};
/** Wie man es bekommt: ab einer Stufe, mit genug Ruhm oder als Geschenk. */
export const unlockOf = (kind: WearKind, id: string): { level: number } | { fame: number } | { from: string; wins: number } | { bets: number } => {
  if (id === BET_BAND) return { bets: BET_BAND_WINS };
  const gift = kind === 'band' ? GIFTS[id as BandId] : undefined;
  if (gift) return gift;
  const fame = kind === 'glow' ? glowFame(id) : null;
  return fame !== null ? { fame } : { level: levelOf(kind, id) ?? 1 };
};

/** Was gerade gilt. Etwas, das einem nicht gehört, zählt nicht. */
export const wornOf = (save: Holder): Wear => {
  const { wear = {} } = rpgOf(save);
  return Object.fromEntries(WEAR_KINDS.flatMap((kind) => (wear[kind] !== undefined && isOwned(save, kind, wear[kind]) ? [[kind, wear[kind]]] : [])));
};

/** Dieselbe Figur mit Armband und angesteckten Orden. */
export const adorned = <T extends object>(spec: T, save: SaveV2): T & { band?: BandId; medals: readonly string[] } => ({ ...spec, band: wornOf(save).band, medals: honourOf(save).pins });

export const withWear = (save: SaveV2, kind: WearKind, id: string | null): SaveV2 => {
  const rpg = rpgOf(save);
  const { [kind]: _, ...rest } = rpg.wear ?? {};
  return { ...save, rpg: { ...rpg, wear: id !== null && isOwned(save, kind, id) ? { ...rest, [kind]: id } : rest } };
};

// --- Aufstieg ----------------------------------------------------------------

const FORM_LEGS = 10;
/** Schnitt der letzten Legs aus X01, `null` ohne eines. */
export const formAverage = ({ tuningLog }: Pick<SaveV2, 'tuningLog'>): number | null => {
  const legs = tuningLog.slice(-FORM_LEGS).filter(({ darts }) => darts > 0);
  const darts = legs.reduce((sum, leg) => sum + leg.darts, 0);
  return darts > 0 ? Math.round((30 * legs.reduce((sum, leg) => sum + leg.points, 0)) / darts) / 10 : null;
};

const standOf = (save: SaveV2): Handed => {
  const rpg = rpgOf(save);
  const skills = skillLevels(rpg);
  return { level: playerLevel(rpg).level, skills: SKILL_IDS.map((id) => skills[id]), average: formAverage(save) };
};

/** Ein Aufstieg, der noch nicht gefeiert ist. Mehrere Stufen auf einmal werden zusammen überreicht. */
export interface Rise {
  from: number;
  to: number;
  rewards: [level: number, reward: Reward][];
  before: Handed | null;
  after: Handed;
}

export const riseOf = (save: SaveV2): Rise | null => {
  const { handed } = rpgOf(save);
  const after = standOf(save);
  const from = handed?.level ?? 1;
  if (after.level <= from) return null;
  return { from, to: after.level, rewards: [...ROAD].filter(([level]) => level > from && level <= after.level).sort(([a], [b]) => a - b), before: handed ?? null, after };
};

/** Überreicht: Der Stand wird gemerkt, und was in einen leeren Platz passt, ist gleich angelegt. */
export const withHanded = (save: SaveV2, { rewards, after }: Rise): SaveV2 => {
  // Ein zweiter Tab kann inzwischen weiter sein und hat dann schon gefeiert.
  if ((rpgOf(save).handed?.level ?? 0) >= after.level) return save;
  const worn = rewards.reduce<SaveV2>((next, [, reward]) => ('id' in reward && !rpgOf(save).wear?.[reward.kind] ? withWear(next, reward.kind, reward.id) : next), save);
  return { ...worn, rpg: { ...rpgOf(worn), handed: after } };
};
