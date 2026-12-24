import { describe, expect, it } from 'vitest';
import { threeDartAverage } from '../src/game/rules/average';
import { MISS_FIELD, fieldById } from '../src/game/rules/board';
import { applyDart, beginVisit, toScoredDart, visitScore, type OutRule, type ScoredDart } from '../src/game/rules/x01';
import type { Settled } from '../src/game/throw/settleLanding';

const settled = (id: string, kind: Settled['kind'] = 'stuck'): Settled => {
  const field = id === 'MISS' ? MISS_FIELD : fieldById(id);
  return { kind, field, score: kind === 'stuck' ? field.score : 0, point: { x: 0, y: 0 } };
};
const dart = (id: string): ScoredDart => toScoredDart(settled(id));

/** Wirft der Reihe nach und verlangt, dass die Aufnahme nicht vor dem letzten Dart endet. */
const play = (rest: number, out: OutRule, darts: readonly ScoredDart[]) => {
  const cfg = { start: 501, out };
  let step = applyDart(cfg, beginVisit(rest), darts[0]);
  for (const next of darts.slice(1)) {
    expect(step.visitOver).toBe(false);
    step = applyDart(cfg, step.visit, next);
  }
  return { ...step, score: visitScore(step.visit, step.verdict) };
};
const throwAt = (rest: number, out: OutRule, ...ids: string[]) => play(rest, out, ids.map(dart));

const OUTS: OutRule[] = ['single', 'double'];

describe('X01', () => {
  it('zieht Punkte ab und beendet die Aufnahme nach drei Darts', () => {
    for (const out of OUTS) {
      const two = throwAt(501, out, 'T20', 'S5');
      expect(two).toMatchObject({ verdict: { kind: 'scored' }, visitOver: false, score: 65 });
      const three = throwAt(501, out, 'T20', 'T20', 'T20');
      expect(three).toMatchObject({ verdict: { kind: 'scored' }, visitOver: true, score: 180 });
      expect(three.visit.rest).toBe(321);
    }
  });

  it('stellt beim Überwerfen mit Dart 1, 2 und 3 den Stand wieder her und beendet die Aufnahme', () => {
    for (const out of OUTS) {
      for (const ids of [['T20'], ['S20', 'T20'], ['S5', 'S5', 'T20']]) {
        const end = throwAt(50, out, ...ids);
        expect(end).toMatchObject({ verdict: { kind: 'bust', reason: 'over' }, visitOver: true, score: 0 });
        expect(end.visit).toMatchObject({ startRest: 50, rest: 50 });
        expect(end.visit.darts).toHaveLength(ids.length);
      }
    }
  });

  it('nennt beim Doppel-Out jeden Grund an jeder Stelle der Aufnahme', () => {
    for (const lead of [[], ['MISS'], ['MISS', 'MISS']]) {
      expect(throwAt(20, 'double', ...lead, 'S20').verdict).toEqual({ kind: 'bust', reason: 'noDouble' });
      expect(throwAt(20, 'double', ...lead, 'S19').verdict).toEqual({ kind: 'bust', reason: 'restOne' });
      expect(throwAt(20, 'single', ...lead, 'S20').verdict).toEqual({ kind: 'checkout' });
      expect(throwAt(20, 'single', ...lead, 'S19').verdict).toEqual({ kind: 'scored' });
    }
  });

  it('rechnet Rest 32 richtig', () => {
    expect(throwAt(32, 'double', 'D16')).toMatchObject({ verdict: { kind: 'checkout' }, visitOver: true, score: 32 });
    const single = throwAt(32, 'double', 'S16');
    expect(single).toMatchObject({ verdict: { kind: 'scored' }, visitOver: false });
    expect(single.visit.rest).toBe(16);
    expect(throwAt(32, 'double', 'T16').verdict).toEqual({ kind: 'bust', reason: 'over' });
  });

  it('beendet Rest 1 nur mit Einfach-Out', () => {
    expect(throwAt(1, 'single', 'S1').verdict).toEqual({ kind: 'checkout' });
    expect(throwAt(1, 'double', 'S1').verdict.kind).toBe('bust');
  });

  it('zählt das Bull als Doppel und das äußere Bull nicht', () => {
    expect(throwAt(50, 'double', 'D25').verdict).toEqual({ kind: 'checkout' });
    expect(throwAt(25, 'double', 'S25').verdict).toEqual({ kind: 'bust', reason: 'noDouble' });
    expect(throwAt(25, 'single', 'S25').verdict).toEqual({ kind: 'checkout' });
  });

  it('beendet 170 mit T20 T20 Bull', () => {
    expect(throwAt(170, 'double', 'T20', 'T20', 'D25')).toMatchObject({ verdict: { kind: 'checkout' }, visitOver: true, score: 170 });
  });

  it('zählt Abpraller und Fehlwürfe als geworfene Darts mit 0 Punkten', () => {
    const bounce = toScoredDart(settled('D20', 'bounce'));
    expect(bounce).toEqual({ fieldId: 'MISS', points: 0, isDouble: false, bounced: true });
    const off = toScoredDart(settled('MISS', 'off'));
    expect(off).toEqual({ fieldId: 'MISS', points: 0, isDouble: false, bounced: false });
    expect(dart('MISS')).toEqual(off);
    expect(dart('D20')).toEqual({ fieldId: 'D20', points: 40, isDouble: true, bounced: false });

    const end = play(40, 'double', [bounce, off, dart('D20')]);
    expect(end).toMatchObject({ verdict: { kind: 'checkout' }, visitOver: true, score: 40 });
    const nothing = play(40, 'double', [bounce, off, bounce]);
    expect(nothing).toMatchObject({ verdict: { kind: 'scored' }, visitOver: true, score: 0 });
    expect(nothing.visit.darts).toHaveLength(3);
  });

  it('verändert die übergebene Aufnahme nicht', () => {
    const visit = beginVisit(301);
    applyDart({ start: 301, out: 'double' }, visit, dart('T20'));
    expect(visit).toEqual({ startRest: 301, rest: 301, darts: [] });
  });
});

describe('Drei-Dart-Schnitt', () => {
  it('rechnet über alle Darts zusammen statt über die Legs', () => {
    expect(threeDartAverage([{ points: 501, dartsThrown: 9 }, { points: 100, dartsThrown: 30 }])).toBeCloseTo(1803 / 39, 9);
    expect(threeDartAverage([{ points: 180, dartsThrown: 3 }, { points: 0, dartsThrown: 3 }])).toBe(90);
    expect(threeDartAverage([])).toBe(0);
  });
});
