import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DART } from '../src/game/state/defaults';
import { positionAt, velocityAt, type FlightPath } from '../src/game/throw/flightPath';
import { DartModelCache, buildDartGeometry } from '../src/game/three/dartFactory';
import { DART_LENGTH } from '../src/game/three/dartShape';

describe('Dart', () => {
  it('hat die Spitze im Ursprung und den Körper entlang −Z', () => {
    for (const barrelShape of ['straight', 'torpedo', 'tapered'] as const) {
      for (const flightShape of ['kite', 'slim', 'delta'] as const) {
        const { metal, plastic } = buildDartGeometry({ ...DEFAULT_DART, barrelShape, flightShape });
        metal.computeBoundingBox();
        plastic.computeBoundingBox();
        expect(metal.boundingBox!.max.z).toBeCloseTo(0, 6);
        expect(plastic.boundingBox!.min.z).toBeCloseTo(-DART_LENGTH, 6);
        expect(plastic.boundingBox!.max.x).toBeLessThan(0.021);
      }
    }
  });

  it('richtet die Normalen des Barrels nach außen', () => {
    const { metal } = buildDartGeometry(DEFAULT_DART);
    const position = metal.getAttribute('position');
    const normal = metal.getAttribute('normal');
    for (let i = 0; i < position.count; i += 1) {
      const r = Math.hypot(position.getX(i), position.getY(i));
      if (r < 0.002) continue;
      expect(position.getX(i) * normal.getX(i) + position.getY(i) * normal.getY(i)).toBeGreaterThan(0);
    }
  });

  it('fliegt mit der Spitze voran', () => {
    const path: FlightPath = { from: { x: 0.12, y: 1.55, z: 1.35 }, to: { x: 0, y: 1.83, z: 0 }, startDelayMs: 0, durationMs: 320 };
    for (const t of [0, 160, 320]) {
      const at = positionAt(path, t, new THREE.Vector3()) as THREE.Vector3;
      const speed = velocityAt(path, t, new THREE.Vector3()) as THREE.Vector3;
      const root = new THREE.Group();
      root.position.copy(at);
      root.lookAt(at.clone().add(speed));
      root.updateMatrixWorld();
      const tail = root.localToWorld(new THREE.Vector3(0, 0, -DART_LENGTH));
      expect(at.clone().sub(tail).dot(speed)).toBeGreaterThan(0);
    }
  });

  it('teilt gleiche Modelle und behält nur die letzten unbenutzten', () => {
    const cache = new DartModelCache();
    const first = cache.acquire(DEFAULT_DART);
    const second = cache.acquire({ ...DEFAULT_DART });
    const other = cache.acquire({ ...DEFAULT_DART, barrelColor: '#000000' });
    const geometry = (first.root.children[0] as THREE.Mesh).geometry;
    expect((second.root.children[0] as THREE.Mesh).geometry).toBe(geometry);
    expect(cache.size).toBe(2);
    let disposed = 0;
    geometry.addEventListener('dispose', () => (disposed += 1));
    first.release();
    first.release();
    expect(disposed).toBe(0);
    second.release();
    other.release();
    expect(disposed).toBe(0);
    for (let i = 1; i <= 4; i += 1) cache.acquire({ ...DEFAULT_DART, barrelColor: `#00000${i}` }).release();
    expect(disposed).toBe(1);
    expect(cache.size).toBe(4);
  });
});

describe('Flugbahn', () => {
  const path: FlightPath = { from: { x: 0.1, y: 1.5, z: 1.4 }, to: { x: -0.05, y: 1.8, z: 0 }, startDelayMs: 50, durationMs: 300 };
  const at = (t: number) => positionAt(path, t, { x: 0, y: 0, z: 0 });

  it('beginnt an der Hand und endet exakt am Trefferpunkt', () => {
    expect(at(0)).toEqual(path.from);
    expect(at(50)).toEqual(path.from);
    expect(at(350)).toEqual(path.to);
    expect(at(9999)).toEqual(path.to);
  });

  it('liefert als Geschwindigkeit die Ableitung der Position', () => {
    const h = 0.01;
    for (const t of [80, 200, 330]) {
      const v = velocityAt(path, t, { x: 0, y: 0, z: 0 });
      for (const axis of ['x', 'y', 'z'] as const) {
        expect(((at(t + h)[axis] - at(t - h)[axis]) / (2 * h)) * 1000).toBeCloseTo(v[axis], 4);
      }
    }
  });
});
