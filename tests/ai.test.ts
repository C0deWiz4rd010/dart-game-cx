import { describe, expect, it } from 'vitest';
import { planDart, type PlanDartInput } from '../src/game/ai/planDart';
import { RIVALS, rivalById } from '../src/game/ai/roster';
import { SIGMA_TABLE, rivalSigma, sigmaForAverage } from '../src/game/ai/skill';
import { bestScoringAim, chooseTarget } from '../src/game/ai/target';
import { aimPoint, fieldAt } from '../src/game/rules/board';
import { createRng } from '../src/game/rules/rng';
import { applyDart, beginVisit, type OutRule } from '../src/game/rules/x01';

const OUTS: OutRule[] = ['single', 'double'];
const DARTS_LEFT = [1, 2, 3] as const;
const SIGMAS = [8, 13, 16.7, 19.4, 27.2, 38.4, 53];

const input = (id: string, change: Partial<PlanDartInput> = {}): PlanDartInput => ({
  rest: 501,
  dartsLeft: 3,
  out: 'double',
  stuck: [],
  opponentRest: 501,
  key: { matchSeed: 5, leg: 0, visit: 0, seat: 1, dart: 0 },
  rival: rivalById(id),
  strengthOffset: 0,
  ...change
});

describe('Können', () => {
  it('mehr Schnitt heißt weniger Streuung, auch zwischen den Stützstellen und an den Rändern', () => {
    let last = Infinity;
    for (let average = 20; average <= 105; average += 1) {
      expect(sigmaForAverage(average)).toBeLessThan(last);
      last = sigmaForAverage(average);
    }
    expect(sigmaForAverage(0)).toBe(SIGMA_TABLE[0].sigmaMm);
    expect(sigmaForAverage(200)).toBe(last);
  });

  it('ohne Verschiebung gilt genau die Streuung aus der Liste', () => {
    for (const rival of RIVALS) {
      expect(rivalSigma(rival, 0)).toBeCloseTo(rival.sigmaMm, 10);
      expect(rivalSigma(rival, 15)).toBeLessThan(rival.sigmaMm);
      expect(rivalSigma(rival, -5)).toBeGreaterThan(rival.sigmaMm);
    }
  });
});

describe('Zielwahl', () => {
  it('starke Spieler zielen auf T20 oder T19, schwache auf das große Feld weiter innen', () => {
    for (const sigma of [8, 12, 13]) expect(fieldAt(bestScoringAim(sigma)).id).toBe('T20');
    for (const sigma of [16.7, 20]) expect(fieldAt(bestScoringAim(sigma)).id).toBe('T19');
    for (const sigma of [38.4, 45, 53]) {
      const aim = bestScoringAim(sigma);
      expect(fieldAt(aim).ring).toBe('single');
      expect(Math.hypot(aim.x, aim.y)).toBeLessThan(96);
    }
  });

  it('der gewählte Punkt bringt nachgezählt mindestens so viel wie jede Feldmitte', () => {
    const mean = (aim: { x: number; y: number }, sigma: number): number => {
      const rng = createRng(3);
      let sum = 0;
      for (let i = 0; i < 20_000; i += 1) sum += fieldAt({ x: aim.x + rng.gauss() * sigma, y: aim.y + rng.gauss() * sigma }).score;
      return sum / 20_000;
    };
    for (const sigma of [8, 13, 20, 27, 38.4]) {
      const best = mean(bestScoringAim(sigma), sigma);
      for (const id of ['T20', 'T19', 'T18', 'T17', 'T7', 'S7', 'T16', 'D25']) {
        expect(best, `${sigma} mm gegen ${id}`).toBeGreaterThan(mean(aimPoint(id), sigma) - 0.15);
      }
    }
  });

  it('Kalle zielt beim Punktesammeln immer auf T20', () => {
    for (let rest = 62; rest <= 501; rest += 1) expect(planDart(input('kalle', { rest })).aim).toEqual(aimPoint('T20'));
  });

  it('zielt bei 32 auf D16 und bei 2 auf D1', () => {
    for (const sigma of SIGMAS) {
      for (const dartsLeft of DARTS_LEFT) {
        expect(chooseTarget({ rest: 32, dartsLeft, out: 'double' }, sigma, 'best').field.id).toBe('D16');
        expect(chooseTarget({ rest: 2, dartsLeft, out: 'double' }, sigma, 'best').field.id).toBe('D1');
      }
    }
  });

  it('nimmt das Bull bei 50 erst mit dem letzten Dart', () => {
    const at50 = (dartsLeft: 1 | 2 | 3) => chooseTarget({ rest: 50, dartsLeft, out: 'double' }, 13, 'best').field;
    expect(at50(1).id).toBe('D25');
    for (const dartsLeft of [2, 3] as const) expect(at50(dartsLeft).ring).toBe('single');
  });

  it('beendet beim Einfach-Out mit dem äußeren Bull und zielt bei 61 nie auf die 1', () => {
    for (const { sigmaMm } of RIVALS) {
      for (const dartsLeft of DARTS_LEFT) {
        expect(chooseTarget({ rest: 25, dartsLeft, out: 'single' }, sigmaMm, 'best').field.id).toBe('S25');
      }
      expect(chooseTarget({ rest: 61, dartsLeft: 1, out: 'single' }, sigmaMm, 'best').aim).toEqual(bestScoringAim(sigmaMm));
    }
  });

  it('stellt sich mit dem letzten Dart ab 62 einen geraden Rest', () => {
    for (const id of ['bruno', 'selma', 'rex']) {
      const { sigmaMm } = rivalById(id);
      const last = (rest: number): string => chooseTarget({ rest, dartsLeft: 1, out: 'double' }, sigmaMm, 'best').field.id;
      for (let rest = 62; rest <= 100; rest += 1) expect(last(rest)).toBe(rest % 2 === 0 ? 'T20' : 'T19');
    }
  });

  it('Dr. Frost und Rex spielen hohe Finishes nach Lehrbuch', () => {
    for (const id of ['selma', 'rex']) {
      const first = (rest: number, dartsLeft: 2 | 3): string => chooseTarget({ rest, dartsLeft, out: 'double' }, rivalById(id).sigmaMm, 'best').field.id;
      expect(first(170, 3)).toBe('T20');
      expect(first(110, 2)).toBe('T20');
    }
  });

  it('zielt nie auf ein Feld, das überwirft', () => {
    for (const out of OUTS) {
      for (const sigma of SIGMAS) {
        for (const scoringAim of ['best', 'T20'] as const) {
          for (const dartsLeft of DARTS_LEFT) {
            for (let rest = out === 'double' ? 2 : 1; rest <= 501; rest += 1) {
              const { aim, field } = chooseTarget({ rest, dartsLeft, out }, sigma, scoringAim);
              expect(fieldAt(aim)).toBe(field);
              const dart = { fieldId: field.id, points: field.score, isDouble: field.isDouble, bounced: false };
              const { verdict } = applyDart({ start: 501, out }, beginVisit(rest), dart);
              expect(verdict.kind, `${out} ${rest}, ${dartsLeft} Darts, ${sigma} mm: ${field.id}`).not.toBe('bust');
            }
          }
        }
      }
    }
  });
});

describe('Wurf der KI', () => {
  it('hängt nur von der Eingabe ab, nicht von der Reihenfolge der Aufrufe', () => {
    const inputs = RIVALS.flatMap(({ id }) =>
      [501, 121, 40].map((rest, visit) => input(id, { rest, key: { matchSeed: 9, leg: 1, visit, seat: 0, dart: 1 }, stuck: [aimPoint('T20')] }))
    );
    const forwards = inputs.map(planDart);
    const backwards = [...inputs].reverse().map(planDart).reverse();
    expect(backwards).toEqual(forwards);
    expect(new Set(forwards.map((t) => t.settled.point.x)).size).toBe(inputs.length);
  });

  it('hält Abstand zu steckenden Darts, prallt manchmal ab und fliegt glaubhaft lang', () => {
    const stuck = [aimPoint('T20')];
    let bounces = 0;
    for (let visit = 0; visit < 3000; visit += 1) {
      const rival = RIVALS[visit % RIVALS.length];
      const { settled, flightMs, breakdown } = planDart(input(rival.id, { stuck, key: { matchSeed: 1, leg: 0, visit, seat: 0, dart: 1 } }));
      if (settled.kind === 'bounce') bounces += 1;
      if (settled.kind === 'stuck') expect(Math.hypot(settled.point.x - stuck[0].x, settled.point.y - stuck[0].y)).toBeGreaterThanOrEqual(5);
      expect(flightMs).toBeGreaterThan(250);
      expect(flightMs).toBeLessThan(400);
      expect(breakdown).toBeNull();
    }
    expect(bounces).toBeGreaterThan(20);
    expect(bounces).toBeLessThan(300);
  });

  /** Abweichung vom Ziel, gemessen an der Streuung ohne Eigenheit. */
  const spreadRatio = (id: string, trait: 'moodSwing' | 'doublePressure' | 'clutch', change: Partial<PlanDartInput>): number => {
    const rival = rivalById(id);
    const plain = { ...rival, traits: { ...rival.traits, [trait]: 0 } };
    const miss = (who: typeof rival, visit: number): number => {
      const { aim, settled } = planDart(input(id, { ...change, rival: who, key: { matchSeed: 2, leg: 0, visit, seat: 0, dart: 0 } }));
      return Math.hypot(settled.point.x - aim.x, settled.point.y - aim.y);
    };
    let withTrait = 0;
    let without = 0;
    for (let visit = 0; visit < 500; visit += 1) {
      withTrait += miss(rival, visit);
      without += miss(plain, visit);
    }
    return withTrait / without;
  };

  it('Druck wirkt nur in der passenden Lage', () => {
    expect(spreadRatio('bruno', 'doublePressure', { rest: 40 })).toBeCloseTo(1.35, 1);
    expect(spreadRatio('bruno', 'doublePressure', { rest: 501 })).toBe(1);
    expect(spreadRatio('rex', 'clutch', { opponentRest: 40 })).toBeCloseTo(0.85, 1);
    // Ein mögliches, aber fernes Finish ist noch keine Drohung, sonst stünde Rex bei 170 vom ersten Dart an unter Druck.
    for (const opponentRest of [301, 170, 100]) expect(spreadRatio('rex', 'clutch', { opponentRest })).toBe(1);
    expect(spreadRatio('rex', 'clutch', { opponentRest: null })).toBe(1);
  });
});
