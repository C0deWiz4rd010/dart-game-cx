import { describe, expect, it } from 'vitest';
import { RIVALS, rivalById } from '../src/game/ai/roster';
import { MAX_VISITS, measureAverage, playVisit, type Seat } from '../tools/balance/simulateLegs';

// Andere Startwerte als in tools/balance/solveSigma.ts, sonst prüfte der Test nur die Lösung an sich selbst.
const SEED = 77;

describe('Stärke der Gegner', () => {
  it.each(RIVALS.map((rival) => [rival.name, rival] as const))('%s spielt 501 mit Doppel-Out auf ±2 genau', (_, rival) => {
    const average = measureAverage({ rival, strengthOffset: 0 }, 3000, SEED);
    expect(Math.abs(average - rival.strength), `Schnitt ${average.toFixed(2)}`).toBeLessThan(2);
  });

  it('Rex hält seine Stärke gegen schwache wie gegen starke Gegner', () => {
    for (const pace of [28, 45, 57, 75]) {
      const average = measureAverage({ rival: rivalById('rex'), strengthOffset: 0 }, 1500, SEED, pace);
      expect(Math.abs(average - 75), `gegen ${pace}: ${average.toFixed(2)}`).toBeLessThan(2);
    }
  });

  it('die Verschiebung trifft die neue Stärke', () => {
    for (const rival of RIVALS) {
      for (const strengthOffset of [15, 30]) {
        const average = measureAverage({ rival, strengthOffset }, 1000, SEED);
        expect(Math.abs(average - rival.strength - strengthOffset), `${rival.id} +${strengthOffset}: ${average.toFixed(2)}`).toBeLessThan(4);
      }
    }
  });

  it('1.000 KI-Matches über 501 enden alle, und der Stärkere gewinnt meist', () => {
    const wins = new Map<string, number>();
    for (let match = 0; match < 1000; match += 1) {
      const a = RIVALS[match % RIVALS.length];
      const b = RIVALS[(match + 1 + (Math.floor(match / RIVALS.length) % (RIVALS.length - 1))) % RIVALS.length];
      const seats: Seat[] = [a, b].map((rival) => ({ rival, strengthOffset: 0 }));
      const cfg = { start: 501, out: match % 4 === 0 ? 'single' : 'double' } as const;
      const legs = [0, 0];
      for (let leg = 0; Math.max(...legs) < 2; leg += 1) {
        const rests = [cfg.start, cfg.start] as number[];
        let seat = (leg % 2) as 0 | 1;
        let visit = 0;
        for (let won = false; !won; visit += 1) {
          expect(visit, `Match ${match}, Leg ${leg}`).toBeLessThan(2 * MAX_VISITS);
          const result = playVisit(cfg, rests[seat], rests[1 - seat], seats[seat], { matchSeed: match, leg, visit, seat });
          rests[seat] = result.rest;
          won = result.won;
          if (won) legs[seat] += 1;
          seat = (1 - seat) as 0 | 1;
        }
      }
      const winner = legs[0] > legs[1] ? a : b;
      wins.set(winner.id, (wins.get(winner.id) ?? 0) + 1);
    }
    expect(wins.get('rex')).toBeGreaterThan(250);
    expect(wins.get('heinz') ?? 0).toBeLessThan(150);
  });

  it('Rex wird unter Druck besser, Bruno auf Doppel schlechter', () => {
    const calm = (id: string): Seat => {
      const rival = rivalById(id);
      return { rival: { ...rival, traits: { ...rival.traits, clutch: 0, doublePressure: 0 } }, strengthOffset: 0 };
    };
    expect(measureAverage({ rival: rivalById('rex'), strengthOffset: 0 }, 1500, SEED, 90)).toBeGreaterThan(measureAverage(calm('rex'), 1500, SEED, 90) + 1);
    expect(measureAverage({ rival: rivalById('bruno'), strengthOffset: 0 }, 1500, SEED)).toBeLessThan(measureAverage(calm('bruno'), 1500, SEED) - 1);
  });
});
