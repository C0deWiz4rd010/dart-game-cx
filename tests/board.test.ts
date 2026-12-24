import { describe, expect, it } from 'vitest';
import {
  ALL_FIELDS,
  BOARD_MM,
  RING_RADII,
  SEGMENTS,
  aimPoint,
  centreOf,
  fieldAt,
  fieldById,
  segmentAngle,
  wireDistance
} from '../src/game/rules/board';
import { outcomeAt } from '../src/game/systems/score';
import { mulberry } from './helpers';

const polar = (r: number, deg: number) => ({ x: Math.cos((deg * Math.PI) / 180) * r, y: Math.sin((deg * Math.PI) / 180) * r });

describe('Scheibe', () => {
  it('kennt 62 Felder mit eindeutiger Kennung', () => {
    expect(ALL_FIELDS).toHaveLength(62);
    expect(new Set(ALL_FIELDS.map((f) => f.id)).size).toBe(62);
  });

  it('findet jedes Feld an seinem Mittelpunkt wieder', () => {
    for (const field of ALL_FIELDS) {
      expect(fieldAt(centreOf(field)).id).toBe(field.id);
    }
    for (const segment of SEGMENTS) {
      expect(fieldAt(aimPoint(`S${segment}`, 'inner')).area).toBe('inner');
      expect(fieldAt(aimPoint(`S${segment}`, 'outer')).area).toBe('outer');
    }
  });

  it('legt 20 oben, 6 rechts, 3 unten und 11 links', () => {
    expect(fieldAt(polar(133, 90)).segment).toBe(20);
    expect(fieldAt(polar(133, 0)).segment).toBe(6);
    expect(fieldAt(polar(133, 270)).segment).toBe(3);
    expect(fieldAt(polar(133, 180)).segment).toBe(11);
  });

  it('trennt die Segmente genau bei ±9°', () => {
    expect(fieldAt(polar(133, 81.01)).segment).toBe(20);
    expect(fieldAt(polar(133, 80.99)).segment).toBe(1);
    expect(fieldAt(polar(133, 98.99)).segment).toBe(20);
    expect(fieldAt(polar(133, 99.01)).segment).toBe(5);
  });

  it('hält alle Ringgrenzen ein, außerhalb von 170 mm gibt es 0 Punkte', () => {
    const at = (r: number) => fieldAt(polar(r, 90)).id;
    expect([at(7.99), at(8.01), at(17.99), at(18.01)]).toEqual(['D25', 'S25', 'S25', 'S20']);
    expect([at(95.99), at(96.01), at(107.99), at(108.01)]).toEqual(['S20', 'T20', 'T20', 'S20']);
    expect([at(157.99), at(158.01), at(169.99), at(170.01)]).toEqual(['S20', 'D20', 'D20', 'MISS']);
    expect(outcomeAt(polar(170.01, 90)).score).toBe(0);
  });

  it('zählt das Bull als Doppel und das äußere Bull nicht', () => {
    expect(fieldById('D25')).toMatchObject({ score: 50, isDouble: true });
    expect(fieldById('S25')).toMatchObject({ score: 25, isDouble: false });
  });

  it('misst den Abstand zum nächsten Draht', () => {
    for (const r of RING_RADII) expect(wireDistance(polar(r, 47))).toBeCloseTo(0, 9);
    expect(wireDistance(polar(133, 81))).toBeCloseTo(0, 9);
    expect(wireDistance({ x: 0, y: 0 })).toBe(BOARD_MM.bull);
    expect(wireDistance(aimPoint('T20'))).toBeCloseTo(6, 6);
    // Innerhalb des Bulls gibt es keine radialen Drähte.
    expect(wireDistance(polar(13, 81))).toBeCloseTo(5, 6);
  });

  it('findet nahe am Draht immer eine Feldgrenze und fern davon nie', () => {
    const random = mulberry(7);
    for (let i = 0; i < 4000; i += 1) {
      const p = polar(Math.sqrt(random()) * 169, random() * 360);
      const d = wireDistance(p);
      const here = fieldAt(p);
      for (let k = 0; k < 12; k += 1) {
        const step = polar(d * 0.98, k * 30);
        const near = fieldAt({ x: p.x + step.x, y: p.y + step.y });
        expect(near.id + near.area).toBe(here.id + here.area);
      }
    }
  });

  it('gibt Segmentwinkel in 18°-Schritten zurück', () => {
    expect(segmentAngle(0)).toBeCloseTo(Math.PI / 2);
    expect(segmentAngle(5)).toBeCloseTo(0);
  });
});
