import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BOARD_MM, fieldAt, wireDistance } from '../src/game/rules/board';
import { PALETTES, buildFaceGeometry, buildNumberGeometry, STAR_METALS, STAR_SHINE, buildStars, buildWireGeometry, tintMetal } from '../src/game/three/boardGeometry';
import { mulberry } from './helpers';

describe('Gezeichnete Scheibe', () => {
  const { geometry, fieldOfTriangle } = buildFaceGeometry();
  const position = geometry.getAttribute('position');

  it('zeigt an 10.000 Zufallspunkten dasselbe Feld, das gewertet wird', () => {
    const random = mulberry(42);
    const triangles = fieldOfTriangle
      .map((field, t) => ({
        field,
        a: new THREE.Vector3().fromBufferAttribute(position, t * 3),
        b: new THREE.Vector3().fromBufferAttribute(position, t * 3 + 1),
        c: new THREE.Vector3().fromBufferAttribute(position, t * 3 + 2)
      }))
      .filter(({ a, b, c }) => a.z === 0 && b.z === 0 && c.z === 0);
    let checked = 0;
    while (checked < 10000) {
      const p = { x: (random() * 2 - 1) * 225, y: (random() * 2 - 1) * 225 };
      if (Math.hypot(p.x, p.y) > 224 || wireDistance(p) < 0.05) continue;
      checked += 1;
      const x = p.x / 1000;
      const y = p.y / 1000;
      const hit = triangles.find(({ a, b, c }) => {
        const side = (u: THREE.Vector3, v: THREE.Vector3) => (v.x - u.x) * (y - u.y) - (v.y - u.y) * (x - u.x);
        return side(a, b) >= 0 && side(b, c) >= 0 && side(c, a) >= 0;
      });
      if (hit?.field.id !== fieldAt(p).id) {
        throw new Error(`(${p.x.toFixed(2)}, ${p.y.toFixed(2)}): gezeichnet ${hit?.field.id}, gewertet ${fieldAt(p).id}`);
      }
    }
  });

  it('färbt 20 schwarz mit roten Ringen und 1 hell mit grünen', () => {
    const colour = geometry.getAttribute('color');
    const colourOf = (id: string) => {
      const t = fieldOfTriangle.findIndex((f) => f.id === id);
      return `#${new THREE.Color().fromBufferAttribute(colour, t * 3).getHexString()}`;
    };
    expect(colourOf('S20')).toBe(PALETTES.classic.dark);
    expect(colourOf('D20')).toBe(PALETTES.classic.ringOnDark);
    expect(colourOf('S1')).toBe(PALETTES.classic.light);
    expect(colourOf('T1')).toBe(PALETTES.classic.ringOnLight);
  });

  it('legt jeden Ersatzdraht auf eine Feldgrenze', () => {
    const wires = buildWireGeometry().getAttribute('position');
    for (let i = 0; i < wires.count; i += 1) {
      const p = { x: wires.getX(i) * 1000, y: wires.getY(i) * 1000 };
      expect(wireDistance(p)).toBeLessThan(1);
    }
  });

  it('setzt die Zahlen außerhalb des Doppelrings', () => {
    const numbers = buildNumberGeometry();
    numbers.computeBoundingBox();
    expect(numbers.boundingBox!.max.y * 1000).toBeCloseTo(BOARD_MM.numbers + 20, 3);
    expect(numbers.getAttribute('position').count).toBe(80);
  });
});

describe('Metall der Ziffern', () => {
  it('färbt nur die Ziffer, nicht den Drahtring', () => {
    const geometry = new THREE.BufferGeometry();
    // Ziffer 20 oben, Ziffer 6 rechts, Ring rechts.
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.198, 0, 0.198, 0, 0, 0.213, 0, 0], 3));
    const tones = Array.from({ length: 20 }, () => '#ff0000');
    tones[0] = '#00ff00';
    tintMetal(geometry, tones);
    const colour = geometry.getAttribute('color');
    expect([colour.getY(0), colour.getX(1), colour.getX(2)]).toEqual([1, 1, expect.closeTo(0.55, 1)]);
    const again = geometry.getAttribute('color');
    tintMetal(geometry);
    expect(geometry.getAttribute('color')).toBe(again);
    expect(again.getX(0)).toBeCloseTo(again.getX(1));
  });
});

describe('Meistersterne', () => {
  const star = (): THREE.BufferGeometry => new THREE.CircleGeometry(0.003, 5).toNonIndexed();
  const ranks = (at: Record<number, number>): number[] => Array.from({ length: 21 }, (_, i) => at[i] ?? 0);

  it('setzt je Stufe einen Stern mehr in den freien Rand zwischen Doppelring und Ziffer', () => {
    const one = star().getAttribute('position').count;
    const stars = buildStars(star(), ranks({ 0: 3, 5: 1 }))!;
    const position = stars.getAttribute('position');
    expect(position.count).toBe(4 * one);
    for (let i = 0; i < position.count; i += 1) {
      const mm = Math.hypot(position.getX(i), position.getY(i)) * 1000;
      expect(mm).toBeGreaterThan(BOARD_MM.doubleOuter);
      expect(mm).toBeLessThan(BOARD_MM.numbers - 9.5);
    }
    const bronze = new THREE.Color(STAR_METALS[0]);
    expect(stars.getAttribute('color').getX(3 * one)).toBeCloseTo(bronze.r * STAR_SHINE);
  });

  it('zeigt nichts ohne Stufe, und das Bull hat keine Ziffer', () => {
    expect(buildStars(star(), ranks({}))).toBeNull();
    expect(buildStars(star(), ranks({ 20: 3 }))).toBeNull();
  });
});
