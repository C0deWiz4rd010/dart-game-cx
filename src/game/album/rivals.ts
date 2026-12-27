import { ARCADE_RIVALS, GUEST_RIVALS, RIVALS, TOUR_RIVALS, rivalById, type RivalSpec, type RivalTraits } from '../ai/roster';
import { CUP_GUESTS, TOUR, isOpponent, opponentAt, wornFactor, type Opponent } from '../career/ladder';
import { MACHINE, LEAGUE, leagueWins } from '../career/league';
import type { CareerMatch } from '../career/career';
import { x01Format } from '../flow/matchSetup';
import type { MatchFormat } from '../flow/modeEngine';
import type { SaveV2 } from '../save/schema';
import { emptyRecord, type AlbumState, type RivalRecord } from './state';

/** Alle Karten in der Reihenfolge des Albums. */
export const CARD_IDS: readonly string[] = [...RIVALS.map(({ id }) => id), ...CUP_GUESTS, ...TOUR, ...ARCADE_RIVALS.map(({ id }) => id)];

type AlbumSave = Pick<SaveV2, 'album' | 'career'>;

/** Vor dem ersten Eintrag folgt die Bilanz aus Karriere und Liga, damit alte Spielstände nicht bei null beginnen. */
const seeded = ({ career }: Pick<SaveV2, 'career'>): AlbumState => {
  const rivals: AlbumState['rivals'] = {};
  for (const id of CARD_IDS) {
    const league = LEAGUE.filter(({ rivalId }) => rivalId === id).reduce((sum, step) => sum + leagueWins(career, step.id), 0);
    const won = (career.beaten[id] ?? 0) + league;
    const met = Math.max((career.met[id] ?? 0) + league, won);
    if (met > 0) rivals[id] = { ...emptyRecord(), met, won, lost: met - won, stages: [won, 0, 0] };
  }
  return { rivals };
};
export const albumOf = (save: AlbumSave): AlbumState => save.album ?? seeded(save);
export const recordOf = (save: AlbumSave, id: string): RivalRecord => albumOf(save).rivals[id] ?? emptyRecord();

/** Wen man frei fordern kann, nach Stärke: die Stammgäste und jeden Gast, den man schon einmal getroffen hat. */
export const knownRivals = (save: AlbumSave): RivalSpec[] => [...RIVALS, ...[...GUEST_RIVALS, ...TOUR_RIVALS].filter(({ id }) => recordOf(save, id).met > 0)].sort((a, b) => a.strength - b.strength);

const withRecord = (album: AlbumState, id: string, change: (old: RivalRecord) => RivalRecord): AlbumState =>
  CARD_IDS.includes(id) ? { ...album, rivals: { ...album.rivals, [id]: change(album.rivals[id] ?? emptyRecord()) } } : album;

/** Niederlagen in Folge. Ältere Stände kennen sie nur, wenn es noch keinen Sieg gab. */
const slumpOf = ({ slump, won, lost }: RivalRecord): number => slump ?? (won === 0 ? lost : 0);

/** Nach einem zu Ende gespielten Match. `won` ist `null`, wenn niemand gewonnen hat. */
export const withMeeting = (album: AlbumState, id: string, won: boolean | null, stage: Stage = 1, isRematch = false): AlbumState =>
  withRecord(won === null || !CARD_IDS.includes(id) ? album : { ...album, last: { id, won } }, id, (old) => ({
    ...old,
    ...(won === false && { slump: slumpOf(old) + 1 }),
    ...(won && slumpOf(old) > 0 && { slump: 0, comeback: Math.max(old.comeback ?? 0, slumpOf(old)) }),
    ...(won && isRematch && stage === 1 && { rematches: (old.rematches ?? 0) + 1 }),
    met: old.met + 1, won: old.won + (won ? 1 : 0), lost: old.lost + (won === false ? 1 : 0),
    stages: old.stages.map((n, i) => n + (won && i === stage - 1 ? 1 : 0)) as RivalRecord['stages']
  }));

/** Liefert dasselbe Album, wenn die Aufnahme keine Bestmarke ist. */
export const withVisit = (album: AlbumState, id: string, points: number, by: 'high' | 'own'): AlbumState =>
  points <= (album.rivals[id]?.[by] ?? 0) ? album : withRecord(album, id, (old) => ({ ...old, [by]: Math.min(points, 180) }));

// --- Wissen ------------------------------------------------------------------

/** 0 unbekannt, 1 getroffen, 2 besiegt, 3 dreimal besiegt. */
export const knowledge = ({ met, won }: RivalRecord): 0 | 1 | 2 | 3 => (won >= 3 ? 3 : won > 0 ? 2 : met > 0 ? 1 : 0);

export type Quirk = 'launisch' | 'verlaesslich' | 'doppelangst' | 'abgebrueht' | 'stur' | 'gemuetlich' | 'eilig' | 'unauffaellig';

/** Eigenheiten in Worten, gelesen aus denselben Zahlen, nach denen die Figur wirft. */
export const quirksOf = (id: string): Quirk[] => {
  const { moodSwing, doublePressure, clutch, scoringAim, tempo }: RivalTraits = rivalById(cardOpponent(id).baseId).traits;
  const found: (Quirk | false)[] = [
    moodSwing >= 0.2 && 'launisch', moodSwing <= 0.05 && 'verlaesslich', doublePressure > 0 && 'doppelangst', clutch > 0 && 'abgebrueht',
    scoringAim === 'T20' && 'stur', tempo === 'slow' && 'gemuetlich', tempo === 'fast' && 'eilig'
  ];
  const quirks = found.filter((quirk): quirk is Quirk => quirk !== false);
  return quirks.length > 0 ? quirks : ['unauffaellig'];
};

// --- Stufen und Revanche -----------------------------------------------------

export type Stage = 1 | 2 | 3;
export const STAGES: readonly Stage[] = [1, 2, 3];
/** So viel stärker tritt die Figur an. Es steht auf der Karte, niemand wird heimlich besser. */
export const STAGE_OFFSET: Record<Stage, number> = { 1: 0, 2: 8, 3: 16 };

/** Höchste besiegte Stufe, danach richtet sich der Kartenrand: Bronze, Silber, Gold. */
export const rimOf = ({ stages }: RivalRecord): 0 | Stage => (stages[2] > 0 ? 3 : stages[1] > 0 ? 2 : stages[0] > 0 ? 1 : 0);

export const isStageOpen = ({ met, stages }: RivalRecord, stage: Stage): boolean => (stage === 1 ? met > 0 : stages[stage - 2] > 0);

/** Die Figur zur Karte. Mit jeder Stufe trägt sie andere Farben. */
export const cardOpponent = (id: string, stage: Stage = 1): Opponent => {
  const offset = STAGE_OFFSET[stage];
  if (isOpponent(id)) return { ...opponentAt(id, stage - 1), strength: opponentAt(id, 0).strength + offset, growth: offset };
  const { name, strength, dart } = rivalById(id);
  return { id, name, baseId: id, strength: strength + offset, growth: offset, palette: {}, dart, portrait: id };
};

const FORMATS: Record<Stage, MatchFormat> = { 1: x01Format(301, 'single', 2), 2: x01Format(301, 'double', 2), 3: x01Format(501, 'double', 2) };
const PREFIX = 'karte:';
export const isCardId = (matchId: string): boolean => matchId.startsWith(PREFIX);

/** Auf der ersten Stufe zählt die Karte auch andere Siege, hier nur die von der Karte aus. */
const rematchWins = (record: RivalRecord, stage: Stage): number => (stage === 1 ? (record.rematches ?? 0) : record.stages[stage - 1]);

/** Revanche von der Karte. Die Zahl der Revanche-Siege gehört zur Kennung, so zahlt ein Sieg auch mit zwei Tabs nur einmal und andere Siege stören eine offene Revanche nicht. */
export const cardMatch = (save: AlbumSave, id: string, stage: Stage): CareerMatch | null => {
  const record = recordOf(save, id);
  if (!CARD_IDS.includes(id) || !isStageOpen(record, stage)) return null;
  const arcade = !isOpponent(id);
  return { id: `${PREFIX}${id}:${stage}:${rematchWins(record, stage)}`, kind: 'card', opponent: cardOpponent(id, stage), format: { ...FORMATS[stage], ...(arcade && { board: 'soft' as const }) } };
};

/** Findet die Revanche zu einer `matchId` wieder. `null`, wenn sie schon entschieden ist. */
export const cardById = (save: AlbumSave, matchId: string): (CareerMatch & { stage: Stage }) | null => {
  if (!isCardId(matchId)) return null;
  const [, id, stage] = matchId.split(':');
  const wanted = STAGES.find((n) => String(n) === stage);
  const match = wanted && cardMatch(save, id, wanted);
  return match && match.id === matchId ? { ...match, stage: wanted } : null;
};

/** Der erste Sieg auf jeder Stufe zahlt doppelt, oft wiederholte zahlen weniger. */
export const cardFactor = (record: RivalRecord, stage: Stage): number => (record.stages[stage - 1] === 0 ? 2 : wornFactor(rematchWins(record, stage)));

/** Anteil an allem, was es über die Figuren zu erfahren und zu gewinnen gibt. */
export const rivalShare = (save: AlbumSave): number =>
  CARD_IDS.reduce((sum, id) => sum + knowledge(recordOf(save, id)) + rimOf(recordOf(save, id)), 0) / (6 * CARD_IDS.length);

/** Wo man eine Figur trifft, die man noch nicht kennt. */
export const whereToMeet = (id: string): 'kneipe' | 'verein' | 'turnier' | 'auswaerts' | 'krone' | 'spielhalle' | 'liga' | 'hafen' | 'zelt' =>
  id === MACHINE ? 'liga' : id === 'lotte' ? 'spielhalle' : id === 'kron' || id === 'buchhalter' ? 'krone' : id === 'enno' || id === 'pia' ? 'hafen' : id === 'willi' || id === 'violetta' ? 'zelt' : TOUR.includes(id) ? 'auswaerts' : CUP_GUESTS.includes(id) || id === 'rex' ? 'turnier' : ['bruno', 'selma'].includes(id) ? 'verein' : 'kneipe';

export interface CardNews {
  id: string;
  /** Zum ersten Mal getroffen. */
  fresh: boolean;
  /** Neuer Kartenrand, 0 ohne Aufstieg. */
  rim: 0 | Stage;
}

/** Was sich auf der Karte geändert hat, `null` ohne Neuigkeit. */
export const cardNews = (id: string, before: RivalRecord, after: RivalRecord): CardNews | null => {
  const fresh = before.met === 0 && after.met > 0;
  const rim = rimOf(after) > rimOf(before) ? rimOf(after) : 0;
  return fresh || rim > 0 ? { id, fresh, rim } : null;
};
