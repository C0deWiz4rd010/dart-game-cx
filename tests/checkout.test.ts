import { describe, expect, it } from 'vitest';
import { ALL_FIELDS, fieldById } from '../src/game/rules/board';
import { bestRoute, canFinish, isFinishDart, setupTarget } from '../src/game/rules/checkout';
import { applyDart, beginVisit, type OutRule } from '../src/game/rules/x01';

const OUTS: OutRule[] = ['single', 'double'];
const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const route = (rest: number, darts = 3, out: OutRule = 'double'): string | undefined => bestRoute(rest, darts, out)?.darts.join(' ');

const throwField = (visit: ReturnType<typeof beginVisit>, id: string, out: OutRule) => {
  const field = fieldById(id);
  return applyDart({ start: 501, out }, visit, { fieldId: id, points: field.score, isDouble: field.isDouble, bounced: false });
};

/** Unabhängige Gegenprobe: alle Darts wirklich nach den Regeln werfen. */
const bruteForce = (out: OutRule, darts: number): Set<number> => {
  const reachable = new Set<number>();
  const sums = (left: number): Set<number> => {
    if (left === 0) return new Set([0]);
    const shorter = sums(left - 1);
    return new Set([...shorter, ...[...shorter].flatMap((s) => ALL_FIELDS.map((f) => s + f.score))]);
  };
  const lead = sums(darts - 1);
  for (const last of ALL_FIELDS) {
    if (out === 'double' && !last.isDouble) continue;
    for (const sum of lead) reachable.add(sum + last.score);
  }
  return reachable;
};

describe('Finish-Wege', () => {
  it('kennt genau die Reste ohne Finish mit drei Darts', () => {
    const missing = (out: OutRule, to: number) => range(1, to).filter((rest) => !canFinish(rest, 3, out));
    expect(missing('double', 170)).toEqual([1, 159, 162, 163, 165, 166, 168, 169]);
    expect(missing('single', 180)).toEqual([163, 166, 169, 172, 173, 175, 176, 178, 179]);
    expect(range(171, 501).some((rest) => canFinish(rest, 3, 'double'))).toBe(false);
    expect(range(181, 501).some((rest) => canFinish(rest, 3, 'single'))).toBe(false);
  });

  it('stimmt für 1, 2 und 3 Darts mit der Gegenprobe überein', () => {
    for (const out of OUTS) {
      for (const darts of [1, 2, 3]) {
        const reachable = bruteForce(out, darts);
        expect(range(1, 185).filter((rest) => canFinish(rest, darts, out))).toEqual(range(1, 185).filter((rest) => reachable.has(rest)));
      }
    }
  });

  it('beendet jeden Weg nach den Regeln genau mit dem letzten Dart und mit möglichst wenigen Darts', () => {
    for (const out of OUTS) {
      for (const darts of [1, 2, 3]) {
        for (const rest of range(1, 180)) {
          const ids = bestRoute(rest, darts, out)?.darts;
          if (!ids) continue;
          expect(ids).toHaveLength([1, 2, 3].find((n) => canFinish(rest, n, out)) ?? 0);
          let visit = beginVisit(rest);
          ids.forEach((id, i) => {
            const step = throwField(visit, id, out);
            expect(step.verdict.kind, `${out} ${rest}: ${ids.join(' ')}`).toBe(i === ids.length - 1 ? 'checkout' : 'scored');
            visit = step.visit;
          });
        }
      }
    }
  });

  it('wählt beim Doppel-Out übliche Wege', () => {
    const expected: Record<number, string> = {
      170: 'T20 T20 D25', 167: 'T20 T19 D25', 164: 'T20 T18 D25', 161: 'T20 T17 D25', 160: 'T20 T20 D20',
      157: 'T20 T19 D20', 141: 'T20 T19 D12', 136: 'T20 T20 D8', 130: 'T20 T18 D8', 121: 'T20 S25 D18', 120: 'T20 S20 D20', 100: 'T20 D20', 97: 'T19 D20',
      90: 'T18 D18', 82: 'T14 D20', 81: 'T19 D12', 76: 'T20 D8', 60: 'S20 D20', 50: 'D25', 40: 'D20', 32: 'D16', 3: 'S1 D1', 2: 'D1'
    };
    for (const [rest, text] of Object.entries(expected)) expect(route(Number(rest)), rest).toBe(text);
  });

  it('achtet auf das Einfachfeld neben dem Triple', () => {
    // Nach S20 blieben 109, das geht mit zwei Darts nicht. Nach S19 bleiben 110.
    expect(route(129)).toMatch(/^T19 /);
    // Mit zwei Darts lässt S16 noch das Bull übrig.
    expect(route(66, 2)).toBe('T16 D9');
    for (const rest of [121, 122, 123, 124, 125, 126, 127, 128, 129, 130]) {
      const first = bestRoute(rest, 3, 'double')!.darts[0];
      expect(canFinish(rest - Number(first.slice(1)), 2, 'double'), `${rest} ${first}`).toBe(true);
    }
  });

  it('nutzt beim Einfach-Out das große Feld zum Schluss', () => {
    const texts = [1, 20, 25, 40, 60, 61, 80, 180].map((rest) => route(rest, 3, 'single'));
    expect(texts).toEqual(['S1', 'S20', 'S25', 'D20', 'T20', 'T20 S1', 'T20 S20', 'T20 T20 T20']);
  });

  it('kennt 21 und 43 Reste, die ein Dart beendet', () => {
    expect(range(1, 180).filter((rest) => isFinishDart(rest, 'double'))).toHaveLength(21);
    expect(range(1, 180).filter((rest) => isFinishDart(rest, 'single'))).toHaveLength(43);
  });

  it('gibt ohne Darts oder ohne Rest keinen Weg zurück', () => {
    for (const out of OUTS) {
      expect(bestRoute(40, 0, out)).toBeNull();
      expect(bestRoute(0, 3, out)).toBeNull();
      expect(bestRoute(-4, 3, out)).toBeNull();
    }
  });

  it('stellt mit einem Einfachfeld ein Finish und lässt nie Rest 1 beim Doppel-Out', () => {
    expect(setupTarget(60, 'double')).toBe('S20');
    expect(setupTarget(52, 'double')).toBe('S20');
    expect(setupTarget(3, 'double')).toBe('S1');
    expect(setupTarget(2, 'double')).toBeNull();
    expect(setupTarget(170, 'double')).toBeNull();
    // S1 ließe hier 60 stehen, also nur T20.
    expect(setupTarget(61, 'single')).toBeNull();
    for (const out of OUTS) {
      for (const rest of range(3, 60)) {
        const step = throwField(beginVisit(rest), setupTarget(rest, out)!, out);
        expect(step.verdict.kind).toBe('scored');
        expect(isFinishDart(step.visit.rest, out)).toBe(true);
      }
    }
  });
});
