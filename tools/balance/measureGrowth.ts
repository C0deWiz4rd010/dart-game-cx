import { dartSetById } from '../../src/game/darts/catalogue';
import { statSources } from '../../src/game/rpg/gear';
import { SET_LEVELS } from '../../src/game/rpg/setLevel';
import { SKILL_LEVELS } from '../../src/game/rpg/player';
import { SKILL_IDS, STAT_IDS, emptyGear, emptyRpg, type SetGear, type StatId } from '../../src/game/rpg/state';
import { emptySetStats } from '../../src/game/darts/setStats';
import { defaultSave } from '../../src/game/save/schema';
import type { DartStats } from '../../src/game/throw/dartStats';
import { PLAYERS, measureSet } from './measureSets';

/** Werte eines Sets nach einem Teil des Wegs: `share` 0 ist der Anfang, 1 das Ende. */
export const grown = (setId: string, share: number, polish: StatId[] = [], parts: Partial<SetGear['parts']> = {}): DartStats => {
  const set = dartSetById(setId);
  const save = defaultSave();
  const rpg = emptyRpg();
  for (const id of SKILL_IDS) rpg.skills[id] = SKILL_LEVELS[Math.round(share * (SKILL_LEVELS.length - 1))];
  save.rpg = rpg;
  save.setStats = { [set.id]: { ...emptySetStats(), darts: SET_LEVELS[Math.round(share * (SET_LEVELS.length - 1))] } };
  const gear = emptyGear();
  const sources = statSources(save, set, { ...gear, polish, parts: { ...gear.parts, ...parts } });
  return { ...set.stats, ...Object.fromEntries(STAT_IDS.map((id) => [id, sources[id].total])) };
};

/** Die stärkste erlaubte Verteilung: je zwei Punkte auf zwei Werte. */
export const POLISHES: StatId[][] = STAT_IDS.flatMap((a, i) => STAT_IDS.slice(i + 1).map((b) => [a, a, b, b]));

export const run = (legs: number, setId = 'stammgast'): void => {
  for (const player of PLAYERS) {
    const averages = [0, 0.5, 1].map((share) => measureSet(grown(setId, share, ['precision', 'precision', 'stability', 'stability']), player, 'normal', legs, 20261226));
    console.log(player.id.padEnd(10), averages.map((value) => value.toFixed(2)).join('  '), ` Ende +${(100 * (averages[2] / averages[0] - 1)).toFixed(1)} %`);
  }
};
