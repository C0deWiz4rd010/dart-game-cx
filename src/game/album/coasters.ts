import { PETS_FOR_GIFT } from '../bar/cat';
import type { EveningId } from '../bar/evenings';
import { pubOf } from '../bar/pub';
import type { SiteId } from '../bar/sites';
import type { SaveV2 } from '../save/schema';
import { toThird } from '../arcade/records';
import { thrown } from '../darts/setStats';

/** Woher ein Bierdeckel kommt: versteckt an einem Ort, von einem Gast nach dem ersten Sieg oder als Lohn. */
export type CoasterSource = { kind: 'versteckt'; site: SiteId } | { kind: 'gast'; who: string } | { kind: 'lohn'; progress(save: SaveV2): readonly [have: number, goal: number] };

export interface Coaster {
  id: string;
  source: CoasterSource;
}

export interface CoasterRow {
  id: string;
  coasters: readonly Coaster[];
  /** Lohn für die volle Reihe: eine Freischaltung oder ihr Preis in Münzen, wenn man sie schon hat. */
  prize: { unlock: string | null; coins: number };
}

export interface CoasterState {
  /** Kennung und Kalendertag. */
  found: Record<string, string>;
  /** Reihen, deren Lohn schon ausgezahlt ist. */
  paid: string[];
}

const hidden = (id: string, site: SiteId): Coaster => ({ id, source: { kind: 'versteckt', site } });
const guest = (who: string): Coaster => ({ id: `gast-${who}`, source: { kind: 'gast', who } });
const earned = (id: string, progress: (save: SaveV2) => readonly [number, number]): Coaster => ({ id, source: { kind: 'lohn', progress } });
/** Einen besonderen Abend in der Kneipe miterlebt. */
const night = (id: EveningId): Coaster => earned(`abend-${id}`, (save) => [pubOf(save).nights.includes(id) ? 1 : 0, 1]);
const played = ({ stats }: SaveV2, mode: string): number => stats.perMode[mode]?.played ?? 0;

export const COASTER_ROWS: readonly CoasterRow[] = [
  { id: 'stammtisch', prize: { unlock: null, coins: 300 }, coasters: ['heinz', 'mia', 'kalle', 'bruno', 'selma', 'rex', 'lotte', 'dartomat'].map(guest) },
  {
    id: 'kneipe', prize: { unlock: 'deko:aquarium', coins: 400 },
    coasters: [
      hidden('theke', 'kneipe'), hidden('koffer', 'kneipe'), hidden('musikbox', 'kneipe'), hidden('spiegel', 'kneipe'), hidden('fass', 'kneipe'),
      earned('erstesBier', ({ stats }) => [stats.legsWon, 5]), earned('tagwerk', (save) => [played(save, 'x01'), 25]), earned('treffpunkt', ({ stats }) => [stats.legsWon, 25])
    ]
  },
  {
    id: 'halle', prize: { unlock: 'set:federleicht', coins: 360 },
    coasters: [
      hidden('buehne', 'halle'), hidden('pult', 'halle'), hidden('tribuene', 'halle'), hidden('vorhang', 'halle'), hidden('ausgang', 'halle'),
      earned('eintritt', ({ career }) => [career.cup !== null || career.cupsWon > 0 ? 1 : 0, 1]), earned('finale', ({ career }) => [career.cupsWon, 1]), earned('doppelsieg', ({ career }) => [career.cupsWon, 2])
    ]
  },
  {
    id: 'spielhalle', prize: { unlock: 'deko:discokugel', coins: 320 },
    coasters: [
      hidden('flipper', 'spielhalle'), hidden('greifer', 'spielhalle'), hidden('rennsitz', 'spielhalle'), hidden('wechsler', 'spielhalle'), hidden('hockey', 'spielhalle'),
      earned('zehner', (save) => [played(save, 'countup'), 3]), earned('bombenstimmung', (save) => [played(save, 'bomb'), 3]), earned('glueckspilz', (save) => [played(save, 'lucky'), 3])
    ]
  },
  {
    id: 'wurfkunst', prize: { unlock: 'set:bergkristall', coins: 320 },
    coasters: [
      earned('sechzig', ({ stats }) => [stats.highestVisit, 60]), earned('hundertvierzig', ({ stats }) => [stats.highestVisit, 140]), earned('ersterCheck', ({ stats }) => [stats.checkouts, 1]), earned('fuenfzigChecks', ({ stats }) => [stats.checkouts, 50]),
      earned('fuenfhundert', (save) => [thrown(save, 'darts'), 500]), earned('fuenftausend', (save) => [thrown(save, 'darts'), 5000]), earned('klang', (save) => [thrown(save, 'bounces'), 10]), earned('fuenf180', ({ stats }) => [stats.count180, 5])
    ]
  },
  // Ab hier hinten angehängt: Das Sammelbild zählt der Reihe nach.
  { id: 'geraete', prize: { unlock: null, coins: 200 }, coasters: (['weltraum', 'keksklau', 'faust', 'block', 'flipper', 'rennen', 'hockey', 'ping'] as const).map((id) => earned(`platz-${id}`, (save) => toThird(save, id))) },
  {
    id: 'abende', prize: { unlock: null, coins: 200 },
    coasters: [
      earned('kater', (save) => [pubOf(save).pets, PETS_FOR_GIFT]), night('strom'), night('geburtstag'), night('fernsehen'), earned('quiz', (save) => [pubOf(save).quiz, 3]), earned('scheibe', (save) => [pubOf(save).breaths, 3]),
      hidden('anker', 'hafen'), hidden('moewe', 'hafen')
    ]
  }
];

export const COASTERS: readonly Coaster[] = COASTER_ROWS.flatMap(({ coasters }) => coasters);
export const coasterById = (id: string): Coaster | null => COASTERS.find((entry) => entry.id === id) ?? null;

type CoasterSave = Pick<SaveV2, 'coasters'>;
export const coastersOf = ({ coasters }: CoasterSave): CoasterState => coasters ?? { found: {}, paid: [] };
export const hasCoaster = (save: CoasterSave, id: string): boolean => id in coastersOf(save).found;
export const coasterShare = (save: CoasterSave): number => COASTERS.filter(({ id }) => hasCoaster(save, id)).length / COASTERS.length;

/** Was dort noch versteckt liegt. */
export const hiddenAt = (save: CoasterSave, site: SiteId): string[] =>
  COASTERS.filter(({ id, source }) => source.kind === 'versteckt' && source.site === site && !hasCoaster(save, id)).map(({ id }) => id);

export const parseCoasters = (value: unknown): CoasterState => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const found: CoasterState['found'] = {};
  for (const [id, day] of Object.entries((typeof raw.found === 'object' && raw.found !== null ? raw.found : {}) as Record<string, unknown>)) if (coasterById(id) && typeof day === 'string') found[id] = day.slice(0, 10);
  const paid = Array.isArray(raw.paid) ? COASTER_ROWS.map(({ id }) => id).filter((id) => (raw.paid as unknown[]).includes(id)) : [];
  return { found, paid };
};
