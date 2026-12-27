import { describe, expect, it } from 'vitest';
import { ALL_FIELDS, aimPoint, centreOf, fieldAt, wireDistance, type PointMm } from '../src/game/rules/board';
import { createRng, streamFor, type DartKey, type Rng } from '../src/game/rules/rng';
import { ASSISTS } from '../src/game/throw/assist';
import { BARREL_TYPES, STAT_BUDGET, throwParams, type DartStats } from '../src/game/throw/dartStats';
import { landingY, solveAngle } from '../src/game/throw/ballistics';
import { explainThrow, resolveThrow } from '../src/game/throw/resolveThrow';
import { settleLanding } from '../src/game/throw/settleLanding';
import { swayAt, swayPhases } from '../src/game/throw/sway';
import { BALANCED_ASSISTS, HUMANS } from '../tools/balance/measureSets';
import { Calibration, evaluateTiming, ringProgress } from '../src/game/throw/timing';
import { advise, withFault } from '../src/game/rpg/drills';
import { emptyRpg, type Faults } from '../src/game/rpg/state';

const STANDARD = BARREL_TYPES[0].stats;
const still: Rng = { next: () => 0.5, gauss: () => 0 };
const key = (dart: 0 | 1 | 2 = 0, visit = 1): DartKey => ({ matchSeed: 7, leg: 0, visit, seat: 0, dart });
const at = (aim: PointMm, holdMs: number, dart: DartStats = STANDARD, assist = ASSISTS.normal) =>
  resolveThrow({ aim, swayShown: { x: 0, y: 0 }, holdMs, calibrationMs: 0, dart, assist }, still);

describe('Zufall', () => {
  it('liefert je Schlüssel und Zweck eine eigene, wiederholbare Folge', () => {
    const take = (rng: Rng): number[] => [rng.next(), rng.gauss(), rng.next()];
    expect(take(streamFor(key(), 'skill'))).toEqual(take(streamFor(key(), 'skill')));
    const firsts = new Set<number>();
    for (let visit = 0; visit < 200; visit += 1) {
      for (const dart of [0, 1, 2] as const) firsts.add(streamFor(key(dart, visit), 'skill').next()).add(streamFor(key(dart, visit), 'sway').next());
    }
    expect(firsts.size).toBeGreaterThan(1195);
  });

  it('gauss hat Mittel 0 und Streuung 1', () => {
    const rng = createRng(3);
    const values = Array.from({ length: 40000 }, () => rng.gauss());
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    expect(mean).toBeCloseTo(0, 1);
    expect(Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length)).toBeCloseTo(1, 1);
  });
});

describe('Wurf', () => {
  it('trifft ohne Fehler jedes Feld, mit jedem Dart', () => {
    for (const speed of [40, 66, 90]) {
      for (const weightG of [18, 23, 28]) {
        for (const field of ALL_FIELDS) {
          const landing = at(centreOf(field), 1000, { ...STANDARD, speed, weightG });
          expect(settleLanding(landing.point, [], { bounce: true }, still).field.id).toBe(field.id);
        }
      }
    }
  });

  it('zu früh geht hoch, zu spät geht tief, und zwar gleichmäßig', () => {
    for (const y of [-170, 0, 170]) {
      let previous = Infinity;
      for (let e = -140; e <= 140; e += 10) {
        const { point } = at({ x: 0, y }, 1000 + e);
        expect(point.y).toBeLessThanOrEqual(previous + 1e-9);
        if (e < -20) expect(point.y).toBeGreaterThan(y);
        if (e > 20) expect(point.y).toBeLessThan(y);
        previous = point.y;
      }
    }
  });

  it('20 ms wirksamer Fehler machen knapp 9 mm aus', () => {
    const { windowMs } = throwParams(STANDARD);
    expect(at({ x: 0, y: 30 }, 1000 - windowMs - 20).breakdown.timingMm).toBeCloseTo(8.7, 0);
    expect(at({ x: 0, y: 30 }, 1000 + windowMs + 20).breakdown.timingMm).toBeCloseTo(-8.7, 0);
  });

  it('nennt die größte Ursache', () => {
    expect(explainThrow(at({ x: 0, y: 0 }, 1012).breakdown).key).toBe('perfect');
    expect(explainThrow(at({ x: 0, y: 0 }, 1040).breakdown)).toEqual({ key: 'timing', ms: 40, high: false });
    expect(explainThrow(at({ x: 0, y: 0 }, 950).breakdown)).toEqual({ key: 'timing', ms: 50, high: true });
    const breakdown = { ...at({ x: 0, y: 0 }, 1040).breakdown, leftMm: { x: 30, y: 4 } };
    expect(explainThrow(breakdown).key).toBe('sway');
  });

  it('rechnet nur das Schwanken an, das nach dem Gegenhalten übrig bleibt', () => {
    const throwFrom = (aim: PointMm, from?: PointMm) => resolveThrow({ aim, from, swayShown: { x: 15, y: 0 }, holdMs: 1000, calibrationMs: 0, dart: STANDARD, assist: ASSISTS.normal }, still).breakdown;
    expect(explainThrow(throwFrom({ x: -14, y: 60 }, { x: 0, y: 60 })).key).toBe('perfect');
    expect(explainThrow(throwFrom({ x: 0, y: 60 }, { x: 0, y: 60 })).key).toBe('sway');
    // Beim Halten neu gezielt: Mehr als das Schwanken selbst zählt nie.
    expect(throwFrom({ x: 80, y: 0 }, { x: 0, y: 0 }).leftMm).toEqual({ x: 15, y: 0 });
    expect(throwFrom({ x: 0, y: 0 }).leftMm).toEqual({ x: 15, y: 0 });
  });

  it('viel zu frühes Loslassen lohnt sich bei keiner Hilfe, auch nicht mit tieferem Ziel', () => {
    for (const assist of BALANCED_ASSISTS) {
      for (const player of HUMANS) {
        const spread = (mean: number): number => {
          const rng = createRng(5);
          const hits = Array.from({ length: 3000 }, () => resolveThrow({ aim: { x: 0, y: 0 }, swayShown: { x: 0, y: 0 }, holdMs: Math.max(400, mean + rng.gauss() * player.timingMs), calibrationMs: 0, dart: STANDARD, assist: ASSISTS[assist] }, rng).point);
          const middle = hits.reduce((sum, p) => sum + p.y, 0) / hits.length;
          return Math.sqrt(hits.reduce((sum, p) => sum + p.x ** 2 + (p.y - middle) ** 2, 0) / (2 * hits.length));
        };
        const ring = spread(1000);
        for (const mean of [450, 600, 700, 760, 820, 860, 900, 1120, 1200, 1300, 1450]) expect(spread(mean), `${assist} ${player.id} ${mean}`).toBeGreaterThan(ring * 0.96);
      }
    }
  });

  it('löst den Winkel so, dass die Parabel das Ziel trifft', () => {
    for (const speed of [5.1, 6.5, 8.5]) {
      for (const y of [-215, 0, 215]) expect(landingY(speed, solveAngle(speed, y) as number)).toBeCloseTo(y, 6);
    }
  });

  it('jeder Barrel-Typ verbraucht dasselbe Budget', () => {
    for (const { stats } of BARREL_TYPES) expect(stats.precision + stats.stability + stats.speed + stats.forgiveness).toBe(STAT_BUDGET);
  });
});

describe('Timing', () => {
  it('ordnet dem nächsten Ringschluss zu', () => {
    const result = (ms: number) => evaluateTiming(ms, 0, 10, ASSISTS.normal);
    expect(result(400)).toMatchObject({ rawMs: -600, ringIndex: 0, effectiveMs: -120 });
    expect(result(1599).ringIndex).toBe(0);
    expect(result(1601).ringIndex).toBe(1);
    expect(result(2200)).toMatchObject({ rawMs: 0, ringIndex: 1, effectiveMs: 0 });
    expect(ringProgress(1000)).toBe(1);
    expect(ringProgress(1001)).toBeLessThan(0.01);
    expect(ringProgress(2200)).toBe(1);
  });

  it('kalibriert mit dem Median und ignoriert Ausreißer', () => {
    const calibration = new Calibration([20, 25, 30, 400]);
    expect(calibration.offsetMs).toBe(0);
    calibration.add(22);
    calibration.add(28);
    calibration.add(-300);
    expect(calibration.offsetMs).toBe(25);
    expect(new Calibration(JSON.parse(JSON.stringify(calibration))).offsetMs).toBe(25);
    expect(new Calibration(Array(20).fill(120)).offsetMs).toBe(40);
  });

  it('bestraft nach dem Ausgleich niemanden, der genau bei Grün loslässt, und lernt schnell um', () => {
    for (const calibration of [-40, 40]) expect(evaluateTiming(1000, calibration, 10, ASSISTS.normal)).toMatchObject({ effectiveMs: 0, errorMs: 0 });
    expect(evaluateTiming(1050, 40, 10, ASSISTS.normal).errorMs).toBe(10);
    const calibration = new Calibration(Array(9).fill(35));
    for (let i = 0; i < 5; i += 1) calibration.add(0);
    expect(calibration.offsetMs).toBe(0);
  });
});

describe('Schwanken', () => {
  it('beginnt bei null, springt nicht und ist wiederholbar', () => {
    const { swayMm } = throwParams(STANDARD);
    for (let visit = 0; visit < 30; visit += 1) {
      const phases = swayPhases(streamFor(key(0, visit), 'sway'));
      let last = swayAt(0, swayMm, phases);
      expect(Math.hypot(last.x, last.y)).toBe(0);
      for (let t = 16.7; t < 8000; t += 16.7) {
        const next = swayAt(t, swayMm, phases);
        expect(Math.hypot(next.x - last.x, next.y - last.y)).toBeLessThan(4);
        last = next;
      }
    }
  });
});

describe('Landung', () => {
  it('steckt immer im gewerteten Feld, mit Abstand zu Draht und Darts', () => {
    const rng = createRng(11);
    for (let i = 0; i < 6000; i += 1) {
      const centre = i % 2 ? aimPoint('T20') : { x: 0, y: 0 };
      const stuck: PointMm[] = [];
      for (let d = 0; d < 3; d += 1) {
        const raw = { x: centre.x + rng.gauss() * 25, y: centre.y + rng.gauss() * 25 };
        const s = settleLanding(raw, stuck, { bounce: false }, rng);
        expect(s.kind).toBe('stuck');
        expect(fieldAt(s.point)).toBe(s.field);
        expect(s.field).toBe(fieldAt(raw));
        expect(wireDistance(s.point)).toBeGreaterThanOrEqual(1);
        for (const other of stuck) expect(Math.hypot(other.x - s.point.x, other.y - s.point.y)).toBeGreaterThanOrEqual(5);
        stuck.push(s.point);
      }
    }
  });

  it('prallt am Draht in 20 % der Fälle ab und zieht immer genau eine Zahl', () => {
    let draws = 0;
    const base = createRng(5);
    const rng: Rng = { next: () => ((draws += 1), base.next()), gauss: () => 0 };
    let bounced = 0;
    for (let i = 0; i < 20000; i += 1) {
      if (settleLanding({ x: 0, y: 108.3 }, [], { bounce: true }, rng).kind === 'bounce') bounced += 1;
    }
    expect(bounced / 20000).toBeCloseTo(0.2, 1);
    expect(settleLanding({ x: 0, y: 108.3 }, [], { bounce: false }, { next: () => 0, gauss: () => 0 }).kind).toBe('stuck');
    expect(settleLanding({ x: 0, y: 230 }, [], { bounce: true }, rng)).toMatchObject({ kind: 'off', score: 0 });
    expect(draws).toBe(20001);
  });
});

describe('Grob falsches Loslassen', () => {
  it('heißt auch so und nicht Streuung, und Lotte rät zum Timing', () => {
    const rng = streamFor(key(), 'skill');
    for (const id of ['locker', 'normal', 'profi'] as const) {
      const notes: string[] = [];
      let faults: Faults | undefined;
      for (let i = 0; i < 400; i += 1) {
        const { breakdown } = resolveThrow({ dart: STANDARD, aim: { x: 0, y: 0 }, swayShown: { x: 1, y: 1 }, holdMs: 550, calibrationMs: 0, assist: ASSISTS[id] }, rng);
        notes.push(explainThrow(breakdown).key);
        faults = withFault(faults, breakdown);
      }
      expect(notes.filter((note) => note === 'timing').length).toBeGreaterThan(320);
      expect(advise({ ...emptyRpg(), faults })).toEqual({ id: 'timing', why: 'timing' });
    }
  });
});
