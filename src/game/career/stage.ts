import type { SeatConfig } from '../flow/matchFlow';
import { isTraining } from '../flow/matchSetup';
import type { MatchFormat, ModeId } from '../flow/modeEngine';
import { STAGE, type RoundId } from '../flow/pressure';
import type { CareerState, SaveV2 } from '../save/schema';
import { taleOf } from '../tale/tale';
import { venueOf, type CareerMatch } from './career';
import { roundsLeft } from './cup';
import { TO_WIN, feudOf } from './feud';
import { HOUSE_STAGE, hasRule } from './house';
import { DAYS, twistAt } from './season';

/** Nur wo gegeneinander auf Punkte oder Marken geworfen wird. An den Automaten geht es um Spaß. */
const SERIOUS: readonly ModeId[] = ['x01', 'cricket'];

const roundOf = (match: CareerMatch, career: CareerState): RoundId | undefined => {
  if (match.kind === 'cup') {
    const left = career.cup ? roundsLeft(career.cup) : undefined;
    return left === 0 ? 'final' : left === 1 ? 'semi' : undefined;
  }
  if (match.kind === 'feud') {
    const { duel } = feudOf(career);
    return duel && duel.won === TO_WIN - 1 && duel.lost === TO_WIN - 1 ? 'final' : undefined;
  }
  if (match.step) return match.step.round;
  const { season } = career;
  return match.kind === 'season' && season && twistAt(season.no) === 'finale' && season.results.length === DAYS - 1 ? 'final' : undefined;
};

/** Wie viel an diesem Match hängt. Freies Spiel in der Kneipe wiegt nichts, trotzdem kann ein Matchdart nervös machen. */
export const pressureFor = ({ career, settings }: Pick<SaveV2, 'career' | 'settings'>, match: CareerMatch | null, { mode, tent, house }: Pick<MatchFormat, 'mode' | 'tent' | 'house'>, seats: readonly SeatConfig[]): MatchFormat['pressure'] => {
  if (settings.pressure === false || seats.length < 2 || isTraining(mode) || !SERIOUS.includes(mode) || seats.some(({ trial, ghost }) => trial || ghost)) return undefined;
  if (!match) return { stage: tent ? STAGE.zelt : STAGE.kneipe };
  const venue = venueOf(match);
  const stage = venue !== 'kneipe' ? STAGE[venue] : match.kind === 'season' || match.kind === 'feud' || (match.kind === 'tale' && career.tier !== 'kneipe') || (match.kind === 'ladder' && career.tier !== 'kneipe') ? STAGE.verein : STAGE.kneipe;
  const round = roundOf(match, career);
  const twice = house && hasRule({ house }, 'puls', house.seat) ? { stage: Math.max(stage, HOUSE_STAGE), twice: house.seat } : null;
  // Gegen die eigene Ecke spielt man allein.
  const { corner } = taleOf(career);
  return { stage, ...(round && { round }), ...(corner && corner !== match.opponent.baseId && { corner }), ...twice };
};
