import { botBanks, planBotDart } from '../../src/game/ai/botPlanner';
import { LEAGUE, leagueConfig } from '../../src/game/career/league';
import { createMatch, skipToHuman, type FlowDeps, type MatchConfig } from '../../src/game/flow/matchFlow';
import { arcadeModeFormat, botSeat, engineFor, matchConfig } from '../../src/game/flow/matchSetup';
import type { ArcadeModeId } from '../../src/game/flow/modeEngine';
import { ARCADE_MODE_IDS, NIGHT_MODE_IDS } from '../../src/game/flow/modes/arcadeModes';
import { hashInts } from '../../src/game/rules/rng';
import { defaultSave } from '../../src/game/save/schema';

const SEED = 20261227;
/** Bruno mit Schnitt 50: weder Anfänger noch Profi. */
const thrower = (average: number) => botSeat('Werfer', 'bruno', average - 45);

const winnerOf = (cfg: MatchConfig): number | null => {
  const deps: FlowDeps = { engine: engineFor(cfg.format.mode), planBotDart, botBanks };
  return skipToHuman(createMatch(cfg, deps), deps).state.winner;
};

const share = (count: number, make: (i: number) => MatchConfig): number => {
  let won = 0;
  for (let i = 0; i < count; i += 1) won += winnerOf(make(i)) === 0 ? 1 : 0;
  return Math.round((100 * won) / count);
};

/** Siege des ersten Platzes unter gleich starken Werfern. Zu zweit sollen es 45 bis 55 % sein, zu dritt um 33. */
export const first = (count: number, only: readonly string[]): void => {
  const modes = [...ARCADE_MODE_IDS, ...NIGHT_MODE_IDS].filter((id): id is ArcadeModeId => id !== 'bomb' && id !== 'boss' && (only.length === 0 || only.includes(id)));
  for (const mode of modes) {
    const cells = [2, 3].map((n) => share(count, (i) => matchConfig(arcadeModeFormat(mode), Array.from({ length: n }, () => thrower(50)), hashInts(SEED, i, n))));
    console.log(`${mode.padEnd(12)} zu zweit ${String(cells[0]).padStart(3)} %   zu dritt ${String(cells[1]).padStart(3)} %`);
  }
};

/** Siegchancen in der Arcade-Liga für Werfer mit Schnitt 40, 50, 60 und 75. */
export const league = (count: number): void => {
  const { career } = defaultSave();
  for (const step of LEAGUE) {
    const cells = [40, 50, 60, 75].map((average) => share(count, (i) => leagueConfig(career, step, thrower(average), hashInts(SEED, i))));
    console.log(`${step.id.padEnd(10)} ${step.mode.padEnd(10)} ${cells.map((n) => `${n} %`.padStart(6)).join('')}`);
  }
};
