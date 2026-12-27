import type { SiteId } from '../bar/sites';
import type { FigureId } from '../characters/figures';
import type { CareerState } from '../save/schema';
import { hallGuests } from './hall';
import { opponentOf, tierReached, type Opponent } from './ladder';

/** Orte mit Bühne: Dort jubelt ein Publikum, und nur das Turnier zählt. */
export const isStage = (site: SiteId): boolean => site === 'halle' || site === 'palast';

/** In die Halle kommt man mit der Stadtmeisterschaft, in den Palast nur, wer sie schon gewonnen hat. */
export const siteOpen = (career: CareerState, site: SiteId): boolean => (site === 'halle' ? tierReached(career, 'stadt') : site === 'palast' ? career.cupsWon > 0 : true);

/** Wer im Palast ein und aus geht, auch wenn dort gerade nicht gespielt wird. */
const PALACE_LOCALS = ['kron', 'violetta', 'buchhalter'] as const;

/** Wer auf einer Bühne steht. In Kneipe und Spielhalle gibt es stattdessen Stammgäste. */
export const stageGuests = (career: CareerState, site: SiteId): Opponent[] =>
  site === 'halle' ? hallGuests(career) : site === 'palast' ? PALACE_LOCALS.map((id) => opponentOf(career, id)) : [];

/** Unter welcher Figur jemand auf der Bühne steht. */
export const stageGuest = (career: CareerState, site: SiteId, id: FigureId): Opponent | undefined => stageGuests(career, site).find(({ baseId }) => baseId === id);
