import { dartSetById } from '../../src/game/darts/catalogue';
import { statSources } from '../../src/game/rpg/gear';
import { SET_LEVELS } from '../../src/game/rpg/setLevel';
import { SKILL_LEVELS } from '../../src/game/rpg/player';
import { SKILL_IDS, STAT_IDS, emptyGear, emptyRpg, type SetGear, type StatId } from '../../src/game/rpg/state';
import { emptySetStats } from '../../src/game/darts/setStats';
import { defaultSave } from '../../src/game/save/schema';
import type { DartStats } from '../../src/game/throw/dartStats';
import { ASSIST_IDS, type AssistId } from '../../src/game/throw/assist';
import { TRAIT_IDS, type TraitId } from '../../src/game/rpg/state';
import { HUMANS, NO_BODY, PLAYERS, measureSet, type Body } from './measureSets';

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

/** Alle Fertigkeiten voll, dazu eine Eigenart. */
export const fullBody = (trait: TraitId | null): Body => ({ nerve: 6, stamina: 6, trait, traitUp: true });

/** Wirkung jeder Eigenart allein, in Prozent vom Schnitt, für jede Wurfhilfe und jeden Musterspieler. */
export const runTraits = (legs: number, setId = 'stammgast', assists: readonly AssistId[] = ASSIST_IDS): void => {
  const { stats } = dartSetById(setId);
  const columns = assists.flatMap((assist) => HUMANS.map((player) => ({ assist, player, plain: measureSet(stats, player, assist, legs, 20261227) })));
  const row = (label: string, cells: string[]): void => console.log(label.padEnd(14) + cells.map((cell) => cell.padStart(15)).join(''));
  row('', columns.map(({ assist, player }) => `${player.id}/${assist}`));
  row('Schnitt', columns.map(({ plain }) => plain.toFixed(1)));
  const bodies: [string, Body][] = [['nerven 6', { ...NO_BODY, nerve: 6 }], ...TRAIT_IDS.flatMap((trait): [string, Body][] => [[trait, { ...NO_BODY, trait }], ['  ab Stufe 9', { ...NO_BODY, trait, traitUp: true }]])];
  for (const [label, body] of bodies) row(label, columns.map(({ assist, player, plain }) => `${(100 * (measureSet(stats, player, assist, legs, 20261227, body) / plain - 1)).toFixed(2)} %`));
};

/** Bestes Ende mit allem zusammen: stärkster Schliff, volle Fertigkeiten, stärkste Eigenart. */
export const best = (player: (typeof HUMANS)[number], assist: AssistId, legs: number, seed: number, setId = 'stammgast'): { gain: number; polish: StatId[]; trait: TraitId } => {
  const polish = POLISHES.map((list) => ({ list, value: measureSet(grown(setId, 1, list), player, assist, legs, seed, fullBody(null)) })).reduce((a, b) => (b.value > a.value ? b : a)).list;
  const dart = grown(setId, 1, polish);
  const top = TRAIT_IDS.map((trait) => ({ trait, value: measureSet(dart, player, assist, legs, seed, fullBody(trait)) })).reduce((a, b) => (b.value > a.value ? b : a));
  // Noch einmal mit frischem Zufall. Sonst gewinnt bei der Auswahl, wer nur Glück hatte.
  const [a, b] = [measureSet(grown(setId, 0), player, assist, 3 * legs, seed + 1), measureSet(dart, player, assist, 3 * legs, seed + 1, fullBody(top.trait))];
  return { gain: b / a - 1, polish, trait: top.trait };
};

export const runBest = (legs: number, assists: readonly AssistId[] = ASSIST_IDS): void => {
  for (const assist of assists) for (const player of HUMANS) {
    const { gain, polish, trait } = best(player, assist, legs, 20261227);
    console.log(`${player.id}/${assist}`.padEnd(18), `+${(100 * gain).toFixed(1)} %`, polish.join(' '), trait);
  }
};

export const run = (legs: number, setId = 'stammgast'): void => {
  for (const player of PLAYERS) {
    const averages = [0, 0.5, 1].map((share) => measureSet(grown(setId, share, ['precision', 'precision', 'stability', 'stability']), player, 'normal', legs, 20261226));
    console.log(player.id.padEnd(10), averages.map((value) => value.toFixed(2)).join('  '), ` Ende +${(100 * (averages[2] / averages[0] - 1)).toFixed(1)} %`);
  }
};
