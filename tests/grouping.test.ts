import { describe, expect, it } from 'vitest';
import { findingOf, offTarget, parseGrouping, shapeOf, sizeOf, withOffset, type Grouping } from '../src/game/career/grouping';
import { createRng } from '../src/game/rules/rng';
import { careerDe } from '../src/ui/texts/career.de';

const throwMany = (n: number, make: (gauss: () => number) => { x: number; y: number }, day = '2026-12-27', from?: Grouping): Grouping => {
  const rng = createRng(7);
  let book = from;
  for (let i = 0; i < n; i += 1) book = withOffset(book, make(() => rng.gauss()), day);
  return book as Grouping;
};

describe('Wurfbild', () => {
  it('zählt Schwanken, Loslassen und Streuung zusammen', () => {
    expect(offTarget({ swayMm: { x: 9, y: 9 }, leftMm: { x: 1, y: 2 }, timingMm: -5, residualMm: { x: 3, y: 1 } })).toEqual({ x: 4, y: -2 });
    expect(offTarget({ swayMm: { x: 9, y: 9 }, timingMm: 0, residualMm: { x: 0, y: 0 } })).toEqual({ x: 9, y: 9 });
  });

  it('umfasst zwei von drei Darts, auch schräg gestreut', () => {
    const make = (gauss: () => number): { x: number; y: number } => {
      const [a, b] = [gauss() * 9, gauss() * 4];
      return { x: 2 + (a - b) * Math.SQRT1_2, y: -6 + (a + b) * Math.SQRT1_2 };
    };
    const shape = shapeOf(throwMany(3000, make).now)!;
    expect(shape.mean.x).toBeCloseTo(2, 0);
    expect(shape.mean.y).toBeCloseTo(-6, 0);
    expect(shape.angle).toBeCloseTo(45, -0.5);
    const rng = createRng(99);
    const turn = (shape.angle * Math.PI) / 180;
    let inside = 0;
    for (let i = 0; i < 6000; i += 1) {
      const p = make(() => rng.gauss());
      const [x, y] = [p.x - shape.mean.x, p.y - shape.mean.y];
      if (((x * Math.cos(turn) + y * Math.sin(turn)) / shape.axes[0]) ** 2 + ((y * Math.cos(turn) - x * Math.sin(turn)) / shape.axes[1]) ** 2 <= 1) inside += 1;
    }
    expect(inside / 6000).toBeGreaterThan(0.64);
    expect(inside / 6000).toBeLessThan(0.69);
  });

  it('beginnt jeden Monat neu und behält den letzten', () => {
    const old = throwMany(40, (gauss) => ({ x: gauss() * 9, y: gauss() * 9 }), '2026-11-30');
    const both = throwMany(200, (gauss) => ({ x: gauss() * 5, y: gauss() * 5 }), '2026-12-01', old);
    expect(both.before).toEqual(old.now);
    expect(both.now.n).toBe(200);
    expect(shapeOf(throwMany(29, () => ({ x: 0, y: 0 })).now)).toBeNull();
    const [now, before] = [shapeOf(both.now)!, shapeOf(both.before)!];
    expect(sizeOf(now)).toBeLessThan(sizeOf(before));
    expect(findingOf(now, before)?.key).toBe('tighter');
  });

  it('rät nur bei klarem Befund', () => {
    const at = (x: number, y: number, sx = 6, sy = 6, n = 300) => findingOf(shapeOf(throwMany(n, (gauss) => ({ x: x + gauss() * sx, y: y + gauss() * sy })).now)!, null);
    expect(at(0, 0)).toBeNull();
    expect(at(0, -7)?.key).toBe('low');
    expect(at(0, 7)?.key).toBe('high');
    expect(at(8, 2)?.key).toBe('right');
    expect(at(0, 0, 4, 10)).toEqual({ key: 'tall' });
    // Wenige weit gestreute Darts beweisen keinen Versatz.
    expect(at(0, -4, 20, 20, 30)).toBeNull();
    expect(careerDe.group.says(at(0, -7)!)).toMatch(/^Deine Darts landen im Schnitt \d mm zu tief/);
  });

  it('liest nur brauchbare Stände', () => {
    const book = throwMany(40, (gauss) => ({ x: gauss(), y: gauss() }));
    expect(parseGrouping(JSON.parse(JSON.stringify(book)))).toEqual(book);
    expect(parseGrouping({ now: { month: 'x', n: 3 } })).toBeUndefined();
    expect(parseGrouping(null)).toBeUndefined();
    expect(parseGrouping({ now: { ...book.now, xx: 'viel' }, before: 7 })).toEqual({ now: { ...book.now, xx: 0 }, before: null });
  });
});
