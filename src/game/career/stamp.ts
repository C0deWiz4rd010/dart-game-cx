import { storyLine, type MatchStory } from '../flow/matchStory';
import type { CareerBooking } from './career';
import type { Stamp } from './chronicle';
import { HIGH_FINISH } from './stats';

/** Das Größte an diesem Match. Nach dem Weiterspielen fehlt der Verlauf, dann zählen nur Pokal und Aufstieg. */
export const stampOf = (booking: Pick<CareerBooking, 'cupWon' | 'tierUp'> | null, story: MatchStory | null, own: number, won: boolean): Stamp | undefined => {
  if (booking?.cupWon) return 'cup';
  if (booking?.tierUp) return 'league';
  const visits = story?.legs.flatMap((leg) => leg.visits).filter(({ seat }) => seat === own) ?? [];
  if (visits.some(({ score }) => score === 180)) return 'max';
  if (visits.some(({ rest, score }) => rest === 0 && score >= HIGH_FINISH)) return 'finish';
  const line = won && story ? storyLine(story) : null;
  return line && ['legs', 'turn', 'late'].includes(line.kind) ? 'turn' : undefined;
};
