import type { ArcadeModeId, ModeEngine, NightModeId } from '../modeEngine';
import { bombMode } from './bombMode';
import { bossMode } from './bossMode';
import { cutthroatMode } from './cricketMode';
import { highScoreMode } from './highScoreMode';
import { jackpotMode } from './jackpotMode';
import { killerMode } from './killerMode';
import { ladderMode } from './ladderMode';
import { luckyMode } from './luckyMode';
import { memoryMode } from './memoryMode';
import { runnerMode } from './runnerMode';
import { shanghaiMode } from './shanghaiMode';
import { splitMode } from './splitMode';
import { territoryMode } from './territoryMode';
import { ticTacMode } from './ticTacMode';
import { biteMode } from './night/biteMode';
import { echoMode } from './night/echoMode';
import { fuseMode } from './night/fuseMode';
import { spinMode } from './night/spinMode';

export const ARCADE_ENGINES: Record<ArcadeModeId, ModeEngine> = {
  cutthroat: cutthroatMode,
  shanghai: shanghaiMode,
  split: splitMode,
  killer: killerMode,
  highscore: highScoreMode,
  runner: runnerMode,
  memory: memoryMode,
  territory: territoryMode,
  tictac: ticTacMode,
  bomb: bombMode,
  jackpot: jackpotMode,
  lucky: luckyMode,
  ladder: ladderMode,
  boss: bossMode,
  echo: echoMode,
  fuse: fuseMode,
  bite: biteMode,
  spin: spinMode
};

/** Die Spiele der NACHTSCHICHT, in der Reihenfolge auf ihrer Karte. */
export const NIGHT_MODE_IDS: readonly NightModeId[] = ['echo', 'fuse', 'bite', 'spin'];
export const isNightMode = (mode: string): mode is NightModeId => (NIGHT_MODE_IDS as readonly string[]).includes(mode);

/** Die Spiele des STRIKE-O-MAT. */
export const ARCADE_MODE_IDS = (Object.keys(ARCADE_ENGINES) as ArcadeModeId[]).filter((id) => !isNightMode(id));
export const isArcadeMode = (mode: string): mode is ArcadeModeId => mode in ARCADE_ENGINES;

/** `duel` braucht mindestens zwei, `team` spielt nur mit Menschen zusammen. */
export const ARCADE_NEEDS: Partial<Record<ArcadeModeId | 'cricket', 'duel' | 'team'>> = {
  cricket: 'duel', cutthroat: 'duel', killer: 'duel', territory: 'duel', tictac: 'duel', bomb: 'team', boss: 'duel', bite: 'duel'
};
