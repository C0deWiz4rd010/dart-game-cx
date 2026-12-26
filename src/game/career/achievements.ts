import type { SaveV2 } from '../save/schema';
import { tierReached } from './ladder';
import { LEAGUE_FINAL, leagueWins } from './league';

export interface Achievement {
  id: string;
  test(save: SaveV2): boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'erstesLeg', test: ({ stats }) => stats.legsWon >= 1 },
  { id: 'hunderter', test: ({ stats }) => stats.highestVisit >= 100 },
  { id: 'erste180', test: ({ stats }) => stats.count180 >= 1 },
  { id: 'hohesFinish', test: ({ stats }) => stats.highestCheckout >= 100 },
  { id: 'tausendDarts', test: ({ stats }) => stats.darts >= 1000 },
  { id: 'fuenfzigLegs', test: ({ stats }) => stats.legsWon >= 50 },
  { id: 'stammgast', test: ({ career }) => tierReached(career, 'verein') },
  { id: 'vereinsmeister', test: ({ career }) => tierReached(career, 'stadt') },
  { id: 'stadtmeister', test: ({ career }) => career.cupsWon >= 1 },
  { id: 'revanche', test: ({ career }) => Object.values(career.beaten).some((times) => times >= 2) },
  { id: 'steckerZiehen', test: ({ career }) => leagueWins(career, LEAGUE_FINAL) > 0 }
];

/** Neu erreichte Erfolge. */
export const newAchievements = (save: SaveV2): string[] =>
  ACHIEVEMENTS.filter(({ id, test }) => !(id in save.achievements) && test(save)).map(({ id }) => id);
