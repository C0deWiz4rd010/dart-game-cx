import { describe, expect, it } from 'vitest';
import { planBotDart } from '../src/game/ai/botPlanner';
import { bestScoringAim } from '../src/game/ai/target';
import { createMatch, dartKey, type MatchState } from '../src/game/flow/matchFlow';
import { bestKey, botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { ALL_FIELDS, MISS_FIELD, SOFT, STEEL, boardOf, fieldAt, fieldById, type PointMm } from '../src/game/rules/board';
import { HOLES, HOLE_R_MM, nearestHole } from '../src/game/rules/holes';
import { buildFaceGeometry } from '../src/game/three/boardGeometry';
import { DART_GAP_MM, settleLanding } from '../src/game/throw/settleLanding';
import { formatName } from '../src/ui/hud/matchView';
import { mulberry } from './helpers';

const still = (roll: number) => ({ next: () => roll, gauss: () => 0 });

describe('Lochscheibe', () => {
  it('wählt die Scheibe aus dem Format, ohne Angabe Sisal', () => {
    expect(boardOf(x01Format(501, 'double'))).toBe(STEEL);
    expect(boardOf({ board: 'soft' })).toBe(SOFT);
    expect(fieldAt).toBe(STEEL.fieldAt);
  });

  it('trifft in der Mitte jedes Feldes genau dieses Feld', () => {
    for (const field of ALL_FIELDS) expect(SOFT.fieldAt(SOFT.centreOf(field)).id).toBe(field.id);
    expect(SOFT.fieldAt(SOFT.aimPoint('S7', 'inner')).area).toBe('inner');
  });

  it('hat in jedem Feld Löcher, die weder Steg noch Nachbarloch berühren', () => {
    const filled = new Set(HOLES.map(({ field }) => field.id));
    for (const { id } of ALL_FIELDS) expect(filled.has(id), id).toBe(true);
    expect(filled.has('MISS')).toBe(false);
    for (const hole of HOLES) {
      expect(SOFT.fieldAt(hole)).toBe(hole.field);
      expect(SOFT.wireDistance(hole) - SOFT.mm.wireWidth / 2).toBeGreaterThan(HOLE_R_MM);
    }
    let closest = Infinity;
    for (let i = 0; i < HOLES.length; i += 1) for (let k = 0; k < i; k += 1) closest = Math.min(closest, Math.hypot(HOLES[i].x - HOLES[k].x, HOLES[i].y - HOLES[k].y));
    expect(closest).toBeGreaterThan(2 * HOLE_R_MM);
    expect(HOLES.length).toBeGreaterThan(2500);
    expect(HOLES.length).toBeLessThan(6000);
  });

  it('steckt jeden Pfeil in ein freies Loch und wertet dessen Feld', () => {
    const random = mulberry(7);
    for (let i = 0; i < 3000; i += 1) {
      const raw = { x: (random() * 2 - 1) * 190, y: (random() * 2 - 1) * 190 };
      if (SOFT.fieldAt(raw) === MISS_FIELD) continue;
      const other: PointMm[] = [HOLES[Math.floor(random() * HOLES.length)]];
      const { kind, point, field, score } = settleLanding(raw, other, { bounce: false, board: 'soft' }, still(random()));
      expect(kind).toBe('stuck');
      expect(HOLES.some((hole) => hole.x === point.x && hole.y === point.y)).toBe(true);
      expect(SOFT.fieldAt(point)).toBe(field);
      expect(score).toBe(field.score);
      expect(Math.hypot(point.x - other[0].x, point.y - other[0].y)).toBeGreaterThanOrEqual(DART_GAP_MM);
      // Neben dem Steg entscheidet allein, wo die Spitze ankommt.
      if (SOFT.wireDistance(raw) > 1.3) expect(field).toBe(SOFT.fieldAt(raw));
      expect(Math.hypot(point.x - raw.x, point.y - raw.y)).toBeLessThan(12);
    }
  });

  it('prallt nur vom Steg ab, und nur ohne Hilfe', () => {
    const bar = { x: 0, y: SOFT.mm.tripleOuter };
    const at = (p: PointMm, bounce: boolean, roll: number) => settleLanding(p, [], { bounce, board: 'soft' }, still(roll)).kind;
    expect(at(bar, true, 0)).toBe('bounce');
    expect(at(bar, true, 0.5)).toBe('stuck');
    expect(settleLanding(bar, [], { bounce: true, board: 'soft' }, still(0.5)).slid).toBe(true);
    expect(settleLanding(SOFT.aimPoint('T20'), [], { bounce: true, board: 'soft' }, still(0.5))).not.toHaveProperty('slid');
    expect(at(bar, false, 0)).toBe('stuck');
    expect(at(SOFT.aimPoint('T20'), true, 0)).toBe('stuck');
  });

  it('zählt im Schaumstoff und daneben nichts', () => {
    const at = (y: number) => settleLanding({ x: 0, y }, [], { bounce: true, board: 'soft' }, still(0.9));
    expect(at(212)).toMatchObject({ kind: 'stuck', score: 0, field: MISS_FIELD });
    expect(at(230)).toMatchObject({ kind: 'off', score: 0 });
  });

  it('findet kein Loch, wenn das Feld voll ist', () => {
    const bull = fieldById('D25');
    expect(nearestHole({ x: 0, y: 0 }, [{ x: 0, y: 0 }], 50, bull)).toBeNull();
    expect(settleLanding({ x: 0, y: 0 }, HOLES, { bounce: true, board: 'soft' }, still(0.9))).toMatchObject({ kind: 'stuck', score: 50 });
  });

  it('zeichnet dasselbe Feld, das gewertet wird', () => {
    const { geometry, fieldOfTriangle } = buildFaceGeometry(undefined, SOFT);
    const position = geometry.getAttribute('position');
    fieldOfTriangle.forEach((field, t) => {
      const corners = [0, 1, 2].map((k) => t * 3 + k);
      if (corners.some((i) => position.getZ(i) !== 0)) return;
      const mean = (read: (i: number) => number): number => (corners.reduce((sum, i) => sum + read(i), 0) / 3) * 1000;
      expect(SOFT.fieldAt({ x: mean((i) => position.getX(i)), y: mean((i) => position.getY(i)) }).id).toBe(field.id);
    });
  });

  it('lässt die KI auf die größeren Felder zielen', () => {
    expect(SOFT.fieldAt(bestScoringAim(8, SOFT)).id).toBe('T20');
    expect(bestScoringAim(8, SOFT).y).toBeGreaterThan(bestScoringAim(8).y);
    const format = { ...x01Format(501, 'double'), board: 'soft' as const };
    const deps = { engine: engineFor('x01'), planBotDart };
    const match: MatchState = { ...createMatch(matchConfig(format, [humanSeat('Du', 'owner'), botSeat('Rex', 'rex')], 5), deps), seat: 1 };
    const thrown = planBotDart(match, dartKey(match));
    expect(Math.hypot(thrown.aim.x, thrown.aim.y)).toBeGreaterThan(112);
    expect(planBotDart(match, dartKey(match))).toEqual(thrown);
  });

  it('führt eigene Bestwerte', () => {
    expect(bestKey({ ...x01Format(301, 'single'), board: 'soft' })).toBe('x01:301:single:soft');
    expect(bestKey(x01Format(301, 'single'))).toBe('x01:301:single');
    expect(formatName('x01:301:single:soft')).toMatch(/^E-Dart 301/);
    expect(formatName('clock:soft')).toMatch(/^E-Dart /);
  });
});
