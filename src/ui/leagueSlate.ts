import { DAYS, isOver, tableOf, twistAt } from '../game/career/season';
import type { CareerState } from '../game/save/schema';
import { feudOf } from '../game/career/feud';
import { boardLine } from './feudLines';
import type { Honours } from '../game/three/BarTrophies';
import { PENNANT_COLOURS } from './pennant';
import { entrantName } from './screens/season';
import { seasonText } from './texts/season';

/** Was die Liga in der Kneipe zeigt: Tabelle an der Tafel, je Meistertitel einen Wimpel und nach einer verlorenen Wette den Satz des Verlierers. */
export const leagueSlate = (career: CareerState, player: string): Pick<Honours, 'table' | 'pennants' | 'line'> => {
  const { season } = career;
  const { pawn } = feudOf(career);
  return {
  line: pawn?.kind === 'tafel' ? boardLine(pawn, player) : null,
  table: season
    ? {
      title: seasonText.divisions[season.division],
      note: isOver(season) ? seasonText.twists[twistAt(season.no)][0] : seasonText.dayOf(season.results.length, DAYS),
      rows: tableOf(season).map(({ id, points }) => ({ name: entrantName(id), points, own: id === 'player' }))
    }
    : null,
  pennants: (season?.titles ?? []).flatMap((n, division) => Array.from({ length: n }, () => PENNANT_COLOURS[division as 0 | 1 | 2]))
  };
};
