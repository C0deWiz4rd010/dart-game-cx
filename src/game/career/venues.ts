import type { SiteId, VenueId } from '../bar/sites';
import type { FigureId } from '../characters/figures';
import type { CareerState } from '../save/schema';
import type { CupKind } from './cup';
import { cupGuests } from './hall';
import { tierReached, type Opponent } from './ladder';

/** Orte mit Bühne: Dort jubelt ein Publikum, und nur das Turnier zählt. */
export const isStage = (site: VenueId): boolean => site === 'halle' || site === 'palast';

/** Welches Turnier auf dieser Bühne läuft. */
export const cupAt = (site: SiteId): CupKind => (site === 'palast' ? 'krone' : 'stadt');

/** In die Halle kommt man mit der Stadtmeisterschaft, in den Palast nur, wer sie schon gewonnen hat. An den Hafen nimmt einen erst der Verein mit. */
export const siteOpen = (career: CareerState, site: VenueId): boolean => (site === 'halle' ? tierReached(career, 'stadt') : site === 'palast' ? career.cupsWon > 0 : site === 'hafen' || site === 'zelt' ? tierReached(career, 'verein') || career.season !== undefined : true);

/** Wer auf einer Bühne steht. In Kneipe und Spielhalle gibt es stattdessen Stammgäste. */
export const stageGuests = (career: CareerState, site: SiteId): Opponent[] =>
  isStage(site) ? cupGuests(career, cupAt(site)) : [];

/** Unter welcher Figur jemand auf der Bühne steht. */
export const stageGuest = (career: CareerState, site: SiteId, id: FigureId): Opponent | undefined => stageGuests(career, site).find(({ baseId }) => baseId === id);
