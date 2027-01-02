import { FIGURES, type FigureId } from '../characters/figures';
import type { TargetId } from '../bar/places';
import type { SiteId } from '../bar/sites';
import { HARBOUR_REGULARS, guestsOf } from '../bar/guests';
import { isFull, offerOf } from '../extras/errands';
import { recordOf } from '../album/rivals';
import type { SaveV2 } from '../save/schema';
import { hasSideBegun, isSide, isSideDone, SIDE_IDS, SIDES, sideNow, type SideId } from '../tale/sides';
import type { ChapterId } from '../tale/chapters';
import { flagsOf, taleNow, taleOf } from '../tale/tale';
import { cupAt, isStage } from './venues';
import { nextUp, openMatches, venueOf, type CareerMatch } from './career';
import { MACHINE, nextStep, type LeagueStep } from './league';

/** Was jemand im Raum gerade von einem will. */
export interface Call {
  /** Ein Match, das weiterführt. */
  match: CareerMatch | null;
  /** Der nächste Schritt der Arcade-Liga. */
  league: LeagueStep | null;
  /** Ein Auftrag: `n` ist der Fortschritt, `null` solange er nicht angenommen ist. */
  errand: { id: string; n: number | null; target: number } | null;
  /** Die Geschichte geht bei ihm weiter. */
  tale?: string;
  /** Seine eigene Geschichte geht weiter. Der Wert ist der Schritt. */
  side?: string;
}

type Known = Pick<SaveV2, 'career' | 'errands' | 'rpg' | 'stats' | 'tutorialVersion'>;

/** Wer noch nie richtig gespielt hat, bekommt zuerst das Tutorial angeboten. */
export const isNewcomer = ({ stats, tutorialVersion }: Pick<SaveV2, 'stats' | 'tutorialVersion'>): boolean => tutorialVersion < 2 && stats.darts < 60;

const matchFor = ({ career }: Known, site: SiteId, id: TargetId): CareerMatch | null => {
  const open = openMatches(career);
  if (isStage(site)) return open.find(({ cup, opponent }) => cup === cupAt(site) && opponent.baseId === id) ?? null;
  if (site === 'hafen') return open.find((match) => match.opponent.id === id && venueOf(match) === 'hafen') ?? null;
  // Wer am Hafen wartet, sitzt nicht zugleich in der Kneipe. Ins Festzelt geht man von dort gemeinsam los.
  const atHarbour = new Set(open.filter((match) => venueOf(match) === 'hafen').map(({ opponent }) => opponent.id as TargetId));
  return site === 'kneipe' ? (open.find(({ kind, opponent }) => opponent.id === id && !(kind === 'season' && atHarbour.has(id)) && (kind === 'season' || kind === 'feud' || (kind === 'ladder' && !career.beaten[id]))) ?? null) : null;
};

/** Szene oder Match in der Geschichte dieses Gastes. Was er bis dahin braucht, zeigt schon der Auftrag. */
export const sideStep = (save: Pick<SaveV2, 'career' | 'errands'>, site: SiteId, id: TargetId): string | null => {
  if (!isSide(id)) return null;
  const [first] = SIDES[id];
  const step = sideNow(save, id);
  return step && step.kind !== 'errand' && step.kind !== 'clue' && first.kind === 'scene' && first.at === site ? step.id : null;
};
/** Alle auf einmal winken lassen hieße, dass keiner auffällt: Neues meldet sich erst, wenn keine andere kleine Geschichte läuft. */
const isBusy = ({ career }: Pick<SaveV2, 'career'>, but: SideId): boolean => SIDE_IDS.some((id) => id !== but && hasSideBegun(career, id) && !isSideDone(career, id));

/** `null`, wenn dort nichts Neues wartet. */
export const callOf = (save: Known, site: SiteId, id: TargetId): Call | null => {
  const match = matchFor(save, site, id);
  const step = site === 'spielhalle' ? nextStep(save.career) : null;
  const league = step && id === (step.rivalId === MACHINE ? 'strikeomat' : step.rivalId) ? step : null;
  const offer = isStage(site) ? null : offerOf(save, id);
  // Neulingen bietet Kalle erst das Tutorial an, noch keinen Auftrag.
  const waits = id === 'kalle' && isNewcomer(save);
  const errand = offer && (offer.n !== null || (!isFull(save) && !waits)) ? { id: offer.errand.id, n: offer.n, target: offer.errand.target } : null;
  const now = waits ? null : taleNow(save.career);
  const isTeller = now !== null && !now.needs && (now.step.kind === 'clue' ? false : now.step.kind === 'scene' ? now.step.at === site && now.step.caller === id : site === 'kneipe' && (now.step.kind === 'jar' ? id === 'kalle' : now.step.site === site && now.step.rival === id));
  const own = isTeller || waits ? null : sideStep(save, site, id);
  const side = own && isSide(id) && (hasSideBegun(save.career, id) || !isBusy(save, id)) ? own : null;
  return match || league || errand || isTeller || side ? { match, league, errand, ...(isTeller && { tale: now.step.id }), ...(side && { side }) } : null;
};

/** Wer am nächsten Spieltag am Hafen wartet, `null` wenn es nicht dorthin geht. */
const awayNext = (career: SaveV2['career']): FigureId | null => {
  const next = nextUp(career);
  return next && venueOf(next) === 'hafen' && next.opponent.id in FIGURES ? (next.opponent.id as FigureId) : null;
};

/** Wer heute in der Hafenkneipe ist. Der nächste Gegner auswärts wartet dort immer. */
export const harbourGuests = ({ album, career, stats }: Pick<SaveV2, 'album' | 'career' | 'stats'>): FigureId[] => {
  const next = awayNext(career);
  const guests = guestsOf(stats.legsWon + stats.legsLost, next === 'enno' || next === 'kalle' ? null : next, album?.last?.id, HARBOUR_REGULARS);
  return next === 'kalle' ? [next, ...guests].slice(0, guests.length) : guests;
};

/** Wer sonst nur auf Turnieren zu sehen ist. */
const VISITORS: readonly FigureId[] = ['paul', 'ronny', 'gerda', 'uwe', 'jule', 'joerg', 'violetta', 'willi', 'pia', 'buchhalter', 'kron'];
/** So oft schaut einer herein, in gespielten Partien. */
const VISIT_EVERY = 3;

/** Wer in der Geschichte gerade wichtig ist, schaut öfter vorbei. */
const TELLERS: Partial<Record<ChapterId, FigureId>> = { heim: 'ronny' };

/** Alle paar Partien schaut jemand vorbei, den man vom Turnier kennt. Kron kommt nur, wenn man sich versöhnt hat. */
export const visitorOf = ({ album, career }: Pick<SaveV2, 'album' | 'career'>, day: number): FigureId | null => {
  if (day % VISIT_EVERY !== VISIT_EVERY - 1) return null;
  const teller = TELLERS[taleOf(career).chapter ?? 'runde'];
  if (teller) return teller;
  const known = VISITORS.filter((id) => (id === 'kron' ? flagsOf(career).has('versoehnt') : recordOf({ album, career }, id).met > 0));
  return known[Math.floor(day / VISIT_EVERY) % Math.max(known.length, 1)] ?? null;
};

/** Wer heute in der Kneipe sitzt, Kalle zuerst. Der nächste Gegner der Karriere und der letzte sind immer dabei, außer er wartet am Hafen. */
export const pubGuests = ({ album, career, stats }: Pick<SaveV2, 'album' | 'career' | 'stats'>): FigureId[] => {
  const away = awayNext(career);
  const next = away ? null : nextUp(career)?.opponent.id;
  const day = stats.legsWon + stats.legsLost;
  const guests = guestsOf(day, next && next in FIGURES ? (next as FigureId) : null, album?.last?.id).filter((id) => id !== away);
  const visitor = visitorOf({ album, career }, day);
  if (!visitor || visitor === away || guests.includes(visitor)) return guests;
  // Weit vorn, damit man den Besuch auch auf schwachen Geräten sieht.
  const seat = guests.findIndex((id, i) => i > 0 && id !== next && id !== album?.last?.id);
  return guests.map((id, i) => (i === seat ? visitor : id));
};

/** Für die Startseite: wer in der Kneipe ein Match will und wie viele Aufträge es dort noch gibt. `guests` sind alle, die man dort trifft. */
export const pubNews = (save: Known, guests: readonly FigureId[]): { match: CareerMatch | null; errands: number } => {
  const calls = guests.map((id) => callOf(save, 'kneipe', id));
  const free = calls.filter((call) => call?.errand?.n === null).length;
  const next = nextUp(save.career);
  return { match: next?.kind === 'ladder' ? next : null, errands: free };
};
