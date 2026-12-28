import { ARCADE_MODE_IDS, NIGHT_MODE_IDS } from '../flow/modes/arcadeModes';
import { NUMBERS, allFields, ranksOf } from '../career/fieldStats';
import { leagueWins } from '../career/league';
import { TIERS, tierReached } from '../career/ladder';
import { DART_SETS } from '../darts/catalogue';
import type { SetStats } from '../darts/setStats';
import { MAX_SKILL, rpgOf, skillLevels } from '../rpg/player';
import { MAX_SET_LEVEL, setLevel } from '../rpg/setLevel';
import type { SaveV2 } from '../save/schema';
import { PLUSH } from '../arcade/plush';
import { crowns } from '../arcade/records';
import { canKinds, CANS } from '../arcade/vending';
import { CHAPTERS } from '../tale/chapters';
import { taleOf } from '../tale/tale';
import { COASTER_ROWS, coastersOf } from './coasters';
import { CARD_IDS, albumOf, knowledge, recordOf, rimOf } from './rivals';
import { isCollected } from './sets';
import type { RivalRecord } from './state';

export type Metal = 'bronze' | 'silber' | 'gold' | 'platin';
export const METALS: readonly Metal[] = ['bronze', 'silber', 'gold', 'platin'];
export type MedalGroup = 'wurf' | 'karriere' | 'automat' | 'training' | 'sammeln' | 'geheim';
export const MEDAL_GROUPS: readonly MedalGroup[] = ['wurf', 'karriere', 'automat', 'training', 'sammeln', 'geheim'];

export interface Medal {
  id: string;
  group: MedalGroup;
  metal: Metal;
  /** Relief aus `tools/blender/orden.py`. */
  motif: string;
  /** Wie weit man ist und wie weit man muss. */
  progress(save: SaveV2): readonly [have: number, goal: number];
}

const sets = ({ setStats }: SaveV2): SetStats[] => Object.values(setStats ?? {});
const sumOf = (save: SaveV2, read: (stats: SetStats) => number): number => sets(save).reduce((sum, stats) => sum + read(stats), 0);
const most = (save: SaveV2, read: (stats: SetStats) => number): number => sets(save).reduce((best, stats) => Math.max(best, read(stats)), 0);
const cards = (save: SaveV2, test: (record: RivalRecord) => boolean): number => CARD_IDS.filter((id) => test(recordOf(save, id))).length;
const collected = (save: SaveV2): number => DART_SETS.filter(({ id }) => isCollected(save, id)).length;
const beatenOf = (save: SaveV2, ids: readonly string[]): number => ids.filter((id) => recordOf(save, id).won > 0).length;
const skills = (save: SaveV2): number[] => Object.values(skillLevels(rpgOf(save)));
const arcadeWins = ({ stats }: SaveV2): number[] => ARCADE_MODE_IDS.map((mode) => stats.perMode[mode]?.won ?? 0);
const fullRows = (save: SaveV2): number => COASTER_ROWS.filter(({ coasters }) => coasters.every(({ id }) => id in coastersOf(save).found)).length;

const medal = (id: string, group: MedalGroup, metal: Metal, motif: string, progress: Medal['progress']): Medal => ({ id, group, metal, motif, progress });

/** Alle Orden in der Reihenfolge der Wand. Die elf Erfolge von früher behalten Kennung und Datum. */
export const MEDALS: readonly Medal[] = [
  medal('hunderter', 'wurf', 'bronze', '100', ({ stats }) => [stats.highestVisit, 100]),
  medal('erste180', 'wurf', 'silber', '180', ({ stats }) => [stats.count180, 1]),
  medal('zehn180', 'wurf', 'gold', 'x10', ({ stats }) => [stats.count180, 10]),
  medal('hohesFinish', 'wurf', 'silber', 'flagge', ({ stats }) => [stats.highestCheckout, 100]),
  medal('meisterfinish', 'wurf', 'gold', '150', ({ stats }) => [stats.highestCheckout, 150]),
  medal('bullenauge', 'wurf', 'silber', 'bull', (save) => [sumOf(save, ({ bull }) => bull), 100]),
  medal('doppelring', 'wurf', 'bronze', 'ringe', (save) => [sumOf(save, ({ doublesHit }) => doublesHit), 50]),
  medal('tausendDarts', 'wurf', 'bronze', 'pfeil', ({ stats }) => [stats.darts, 1000]),
  medal('zehntausend', 'wurf', 'platin', 'pfeile', (save) => [sumOf(save, ({ darts }) => darts), 10_000]),

  medal('erstesLeg', 'karriere', 'bronze', 'stern', ({ stats }) => [stats.legsWon, 1]),
  medal('revanche', 'karriere', 'bronze', 'kreuz', (save) => [Math.max(...CARD_IDS.map((id) => recordOf(save, id).won)), 2]),
  medal('stammgast', 'karriere', 'bronze', 'krug', (save) => [tierReached(save.career, 'verein') ? TIERS.kneipe.rivals.length : beatenOf(save, TIERS.kneipe.rivals), TIERS.kneipe.rivals.length]),
  medal('fuenfzigLegs', 'karriere', 'silber', '50', ({ stats }) => [stats.legsWon, 50]),
  medal('vereinsmeister', 'karriere', 'silber', 'wimpel', (save) => [tierReached(save.career, 'stadt') ? TIERS.verein.rivals.length : beatenOf(save, TIERS.verein.rivals), TIERS.verein.rivals.length]),
  medal('stadtmeister', 'karriere', 'gold', 'pokal', ({ career }) => [career.cupsWon, 1]),
  medal('titelverteidiger', 'karriere', 'platin', 'krone', ({ career }) => [career.cupsWon, 3]),

  medal('ersteMuenze', 'automat', 'bronze', 'muenze', (save) => [arcadeWins(save).reduce((sum, won) => sum + won, 0), 1]),
  medal('vielspieler', 'automat', 'silber', 'wuerfel', (save) => [arcadeWins(save).filter((won) => won > 0).length, 6]),
  medal('steckerZiehen', 'automat', 'gold', 'stecker', ({ career }) => [leagueWins(career, 'automat1'), 1]),
  medal('systemabsturz', 'automat', 'platin', 'blitz', ({ career }) => [leagueWins(career, 'automat3'), 1]),

  medal('dreiSterne', 'training', 'bronze', 'dreistern', (save) => [Math.max(...Object.values(rpgOf(save).stars)), 3]),
  medal('fleiss', 'training', 'silber', 'hantel', (save) => [skills(save).reduce((sum, level) => sum + level, 0), 12]),
  medal('alleSterne', 'training', 'gold', 'stoppuhr', (save) => [Object.values(rpgOf(save).stars).reduce((sum, stars) => sum + stars, 0), 18]),
  medal('meisterschliff', 'training', 'gold', 'diamant', (save) => [Math.max(0, ...sets(save).map((stats) => setLevel(stats).level)), MAX_SET_LEVEL]),
  medal('ausgelernt', 'training', 'platin', 'lorbeer', (save) => [skills(save).reduce((sum, level) => sum + level, 0), 6 * MAX_SKILL]),

  medal('zwoelfSets', 'sammeln', 'bronze', 'karten', (save) => [collected(save), 12]),
  medal('bekannt', 'sammeln', 'silber', 'blase', (save) => [cards(save, (record) => knowledge(record) > 0), 10]),
  medal('deckelreihe', 'sammeln', 'silber', 'deckel', (save) => [fullRows(save), 1]),
  medal('goldrand', 'sammeln', 'gold', 'karte', (save) => [cards(save, (record) => rimOf(record) === 3), 1]),
  medal('alleDeckel', 'sammeln', 'gold', 'turm', (save) => [fullRows(save), COASTER_ROWS.length]),
  medal('alleSets', 'sammeln', 'platin', 'buch', (save) => [collected(save), DART_SETS.length]),
  medal('alleGold', 'sammeln', 'platin', 'sonne', (save) => [cards(save, (record) => rimOf(record) === 3), CARD_IDS.length]),

  medal('pechvogel', 'geheim', 'bronze', 'zickzack', (save) => [sumOf(save, ({ bounces }) => bounces), 50]),
  medal('hochgepokert', 'geheim', 'bronze', 'bombe', ({ stats }) => [stats.busts, 50]),
  medal('sparfuchs', 'geheim', 'silber', 'schloss', ({ wallet }) => [wallet.coins, 2000]),
  medal('treu', 'geheim', 'silber', 'herz', (save) => [most(save, ({ darts }) => darts), 5000]),
  medal('stehauf', 'geheim', 'gold', 'aufwaerts', (save) => [Math.max(0, ...Object.values(albumOf(save).rivals).map(({ comeback = 0 }) => comeback)), 5]),

  // Hinten angehängt, damit das Sammelbild der übrigen gleich bleibt.
  medal('scheibenmeister', 'wurf', 'platin', 'scheibe', ({ fields }) => [ranksOf(allFields(fields)).filter((rank) => rank === 3).length, NUMBERS.length]),
  medal('eiskalt', 'karriere', 'gold', 'flocke', (save) => [rpgOf(save).iced ?? 0, 10]),
  medal('kronenmeister', 'karriere', 'platin', 'palast', ({ career }) => [career.crownsWon ?? 0, 1]),
  medal('platzhirsch', 'automat', 'gold', 'knueppel', (save) => [crowns(save), 3]),
  medal('plueschzoo', 'sammeln', 'silber', 'baer', ({ arcade }) => [PLUSH.filter(({ id }) => arcade?.plush?.[id]).length, PLUSH.length]),
  medal('dosenpfand', 'sammeln', 'bronze', 'dose', ({ arcade }) => [canKinds(arcade?.cans), CANS.length]),
  medal('nachteule', 'automat', 'silber', 'fledermaus', ({ stats }) => [NIGHT_MODE_IDS.filter((mode) => (stats.perMode[mode]?.won ?? 0) > 0).length, NIGHT_MODE_IDS.length]),
  medal('pfeilretter', 'karriere', 'gold', 'glas', ({ career }) => [taleOf(career).done.length, CHAPTERS.length])
];

export const medalById = (id: string): Medal | null => MEDALS.find((entry) => entry.id === id) ?? null;
export const hasMedal = ({ achievements }: Pick<SaveV2, 'achievements'>, id: string): boolean => id in achievements;
export const medalShare = (save: Pick<SaveV2, 'achievements'>): number => MEDALS.filter(({ id }) => hasMedal(save, id)).length / MEDALS.length;

/** Verdient, aber noch nicht verliehen. */
export const newMedals = (save: SaveV2): string[] =>
  MEDALS.filter(({ id, progress }) => {
    const [have, goal] = progress(save);
    return have >= goal && !hasMedal(save, id);
  }).map(({ id }) => id);

// --- Tragen ------------------------------------------------------------------

export const MAX_PINS = 3;

/** Was neben dem Namen steht. */
export interface Honour {
  pins: string[];
  /** Orden, der den Titel verleiht. */
  title: string | null;
}

export const honourOf = (save: Pick<SaveV2, 'honour' | 'achievements'>): Honour => {
  const { pins = [], title = null } = save.honour ?? {};
  return { pins: pins.filter((id) => hasMedal(save, id)).slice(0, MAX_PINS), title: title !== null && hasMedal(save, title) ? title : null };
};

/** Steckt einen Orden an oder nimmt ihn ab. Der vierte verdrängt den ältesten. */
export const withPin = ({ pins, title }: Honour, id: string): Honour => ({ title, pins: pins.includes(id) ? pins.filter((pin) => pin !== id) : [...pins, id].slice(-MAX_PINS) });

export const parseHonour = (value: unknown): Honour => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const pins = Array.isArray(raw.pins) ? raw.pins.filter((id): id is string => typeof id === 'string' && medalById(id) !== null) : [];
  return { pins: [...new Set(pins)].slice(0, MAX_PINS), title: typeof raw.title === 'string' && medalById(raw.title) ? raw.title : null };
};
