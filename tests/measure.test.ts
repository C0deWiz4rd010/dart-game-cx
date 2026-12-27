import { describe, expect, it } from 'vitest';
import { summarise, throwLines } from '../src/ui/debug/measure';

describe('Messung am Gerät', () => {
  it('fasst Bildzeiten zusammen, auch ohne Bilder', () => {
    expect(summarise([])).toEqual({ frames: 0, median: 0, p95: 0, worst: 0, slow: 0 });
    const times = [...Array(95).fill(16), ...Array(5).fill(40)];
    expect(summarise(times)).toEqual({ frames: 100, median: 16, p95: 40, worst: 40, slow: 0.05 });
  });

  it('nennt Loslassen, Schwanken und Abbrüche je Eingabeart', () => {
    const wurf = (rawMs: number) => ({ kind: 'touch' as const, breakdown: { swayMm: { x: 10, y: 0 }, leftMm: { x: 4, y: 0 }, timingMm: 0, residualMm: { x: 0, y: 0 }, timing: { rawMs, errorMs: rawMs, effectiveMs: 0, excessMs: 0, ringIndex: 0 } } });
    const lines = throwLines([wurf(-20), wurf(10), wurf(40)], { early: 2, cancel: 1 });
    expect(lines).toEqual(['touch: 3 Würfe, Loslassen Mitte 10 ms, Streuung 24 ms, Schwanken 10.0 mm, davon übrig 4.0 mm', 'Zeiten -20 10 40', 'Abgebrochen: 2 zu kurz, 1 weggezogen']);
  });
});
