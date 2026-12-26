import { ARCADE_RIVALS, RIVALS, type RivalSpec } from '../../src/game/ai/roster';
import { SIGMA_TABLE } from '../../src/game/ai/skill';
import { SOFT, STEEL, type BoardId, type BoardSpec } from '../../src/game/rules/board';
import { measureAverage } from './simulateLegs';

const SEED = 20261224;

/** Mehr Streuung senkt den Schnitt, deshalb genügt Halbieren. Feste Startwerte halten die Kurve ruhig. */
const solve = (rival: RivalSpec, legs: number, board: BoardSpec): RivalSpec => {
  let low = 3;
  let high = 80;
  while (high - low > 0.05) {
    const sigmaMm = (low + high) / 2;
    if (measureAverage({ rival: { ...rival, sigmaMm, softSigmaMm: sigmaMm }, strengthOffset: 0, board }, legs, SEED) > rival.strength) low = sigmaMm;
    else high = sigmaMm;
  }
  const sigmaMm = Math.round((low + high) * 5) / 10;
  return { ...rival, sigmaMm, softSigmaMm: sigmaMm };
};

/** `part` teilt die Arbeit auf mehrere Läufe auf, z. B. `0/2` und `1/2`. Statt dessen geht auch die Kennung eines Gegners. */
export const run = (legs: number, boardId: BoardId = 'steel', part = '0/1'): void => {
  const board = boardId === 'soft' ? SOFT : STEEL;
  const only = part.includes('/') ? null : part;
  const [own, parts] = only ? [0, 1] : part.split('/').map(Number);
  let index = 0;
  const report = (rival: RivalSpec, label: string): void => {
    if (only && rival.id !== only) return;
    index += 1;
    if (index % parts !== own) return;
    const solved = solve(rival, legs, board);
    const check = measureAverage({ rival: solved, strengthOffset: 0, board }, legs, SEED + 1);
    console.log(`${label.padEnd(12)} Ziel ${rival.strength}  sigmaMm ${solved.sigmaMm.toFixed(1)}  Gegenprobe ${check.toFixed(2)}`);
  };
  for (const { average } of SIGMA_TABLE) {
    const traits = { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'normal' } as const;
    report({ id: 'neutral', name: '', strength: average, sigmaMm: 0, softSigmaMm: 0, dart: '', traits }, 'Tabelle');
  }
  for (const rival of [...RIVALS, ...ARCADE_RIVALS]) report(rival, rival.id);
};
