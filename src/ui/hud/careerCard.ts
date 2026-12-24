import type { CareerBooking } from '../../game/career/career';
import { opponentOf } from '../../game/career/ladder';
import { dartSetById } from '../../game/darts/catalogue';
import { careerDe } from '../texts/career.de';

/** Was das Match gebracht hat, als Zeilen der Ergebniskarte. `feats` sind die Münzen für 180er und hohe Finishes. */
export const careerLines = (booking: CareerBooking | null, feats: number): string[] => {
  const extra = feats > 0 ? [careerDe.feats(feats)] : [];
  if (!booking) return extra;
  const { won, coins, cupWon, tierUp, unlocked, inCup, save } = booking;
  const { career } = save;
  const champion = career.cup?.results[career.cup.results.length - 1]?.winner;
  const defeat = inCup && career.cup?.status === 'lost' && champion ? careerDe.cup.lost(opponentOf(career, champion).name) : careerDe.lost;
  return [
    ...(won ? [] : [defeat]),
    ...(cupWon ? [careerDe.cup.won] : []),
    ...(tierUp ? [careerDe.tierUp(tierUp)] : []),
    ...unlocked.filter((id) => id.startsWith('set:')).map((id) => careerDe.newSet(dartSetById(id.slice(4)).name)),
    careerDe.earned(coins),
    ...extra
  ];
};
