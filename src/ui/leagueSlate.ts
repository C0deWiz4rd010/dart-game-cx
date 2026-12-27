import { DAYS, isOver, tableOf, twistAt } from '../game/career/season';
import type { SeasonState } from '../game/save/schema';
import type { Honours } from '../game/three/BarTrophies';
import { PENNANT_COLOURS } from './pennant';
import { entrantName } from './screens/season';
import { seasonDe } from './texts/season.de';

/** Was die Liga in der Kneipe zeigt: Tabelle an der Tafel und je Meistertitel einen Wimpel. */
export const leagueSlate = (season: SeasonState | undefined): Pick<Honours, 'table' | 'pennants'> => ({
  table: season
    ? {
      title: seasonDe.divisions[season.division],
      note: isOver(season) ? seasonDe.twists[twistAt(season.no)][0] : seasonDe.dayOf(season.results.length, DAYS),
      rows: tableOf(season).map(({ id, points }) => ({ name: entrantName(id), points, own: id === 'player' }))
    }
    : null,
  pennants: (season?.titles ?? []).flatMap((n, division) => Array.from({ length: n }, () => PENNANT_COLOURS[division as 0 | 1 | 2]))
});
