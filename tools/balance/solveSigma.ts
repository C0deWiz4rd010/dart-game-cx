import { RIVALS, type RivalSpec } from '../../src/game/ai/roster';
import { SIGMA_TABLE } from '../../src/game/ai/skill';
import { measureAverage } from './simulateLegs';

const SEED = 20261224;

/** Mehr Streuung senkt den Schnitt, deshalb genügt Halbieren. Feste Startwerte halten die Kurve ruhig. */
const solve = (rival: RivalSpec, legs: number): RivalSpec => {
  let low = 3;
  let high = 80;
  while (high - low > 0.05) {
    const sigmaMm = (low + high) / 2;
    if (measureAverage({ rival: { ...rival, sigmaMm }, strengthOffset: 0 }, legs, SEED) > rival.strength) low = sigmaMm;
    else high = sigmaMm;
  }
  return { ...rival, sigmaMm: Math.round((low + high) * 5) / 10 };
};

export const run = (legs: number): void => {
  const report = (rival: RivalSpec, label: string): void => {
    const solved = solve(rival, legs);
    const check = measureAverage({ rival: solved, strengthOffset: 0 }, legs, SEED + 1);
    console.log(`${label.padEnd(12)} Ziel ${rival.strength}  sigmaMm ${solved.sigmaMm.toFixed(1)}  Gegenprobe ${check.toFixed(2)}`);
  };
  for (const { average } of SIGMA_TABLE) {
    const traits = { moodSwing: 0, doublePressure: 0, clutch: 0, scoringAim: 'best', tempo: 'normal' } as const;
    report({ id: 'neutral', name: '', strength: average, sigmaMm: 0, traits }, 'Tabelle');
  }
  for (const rival of RIVALS) report(rival, rival.id);
};
