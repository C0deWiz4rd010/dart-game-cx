import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RIVALS } from '../src/game/ai/roster';
import { DART_SETS, dartSetById } from '../src/game/darts/catalogue';
import { BODY_U, bodyU, dartForm } from '../src/game/darts/form';
import { positionAt, velocityAt, type FlightPath } from '../src/game/throw/flightPath';
import { DartModelCache, buildDartGeometry } from '../src/game/three/dartFactory';
import { FLIGHT_LENGTH, FLIGHT_WIDTH, GRIP_Z } from '../src/game/three/dartShape';

const [FIRST, SECOND] = DART_SETS;

describe('Dart', () => {
  it.each(DART_SETS.map((set) => [set.name, set] as const))('%s: Spitze im Ursprung, Körper entlang −Z, Normalen nach außen', (_, set) => {
    const { body, flight } = buildDartGeometry(set);
    const { length, flightStart, stops } = dartForm(set);
    body.computeBoundingBox();
    flight.computeBoundingBox();
    expect(body.boundingBox!.max.z).toBeCloseTo(0, 6);
    expect(flight.boundingBox!.max.z).toBeCloseTo(-flightStart, 6);
    expect(-flight.boundingBox!.min.z).toBeLessThanOrEqual(length + 1e-6);
    expect(-flight.boundingBox!.min.z).toBeGreaterThan(length - 0.003);
    expect(flight.boundingBox!.max.x).toBeLessThan(0.021);
    // Die Hand greift immer auf dem Barrel.
    expect(-GRIP_Z).toBeGreaterThan(stops[1]);
    expect(-GRIP_Z).toBeLessThan(stops[2]);
    const [position, normal] = [body.getAttribute('position'), body.getAttribute('normal')];
    for (let i = 0; i < position.count; i += 1) {
      expect(position.getX(i) * normal.getX(i) + position.getY(i) * normal.getY(i)).toBeGreaterThan(0);
    }
    expect((body.index!.count + flight.index!.count) / 3).toBeLessThan(4000);
  });

  it('Vorderseiten und Tangenten passen zur Textur', () => {
    const { body } = buildDartGeometry(FIRST);
    const read = (name: string, i: number) => new THREE.Vector3().fromBufferAttribute(body.getAttribute(name), i);
    const uv = (i: number) => new THREE.Vector2().fromBufferAttribute(body.getAttribute('uv') as THREE.BufferAttribute, i);
    for (let t = 0; t < body.index!.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => body.index!.getX(t + k));
      const [ab, ac] = [read('position', b).sub(read('position', a)), read('position', c).sub(read('position', a))];
      const n = read('normal', a);
      if (ab.clone().cross(ac).length() < 1e-9) continue;
      expect(ab.clone().cross(ac).dot(n.clone().add(read('normal', b)).add(read('normal', c)))).toBeGreaterThan(0);
      const tangent = read('tangent', a);
      const bitangent = n.clone().cross(tangent);
      const [du, dv] = [uv(b).sub(uv(a)), uv(c).sub(uv(a))];
      // Wächst u oder v, bewegt sich der Punkt in Richtung der jeweiligen Tangente.
      for (const [step, d] of [[ab, du], [ac, dv]] as const) {
        if (Math.abs(d.x) > 1e-6 && Math.abs(d.y) < 1e-6) expect(step.dot(tangent) * d.x).toBeGreaterThan(0);
        if (Math.abs(d.y) > 1e-6 && Math.abs(d.x) < 1e-6) expect(step.dot(bitangent) * d.y).toBeGreaterThan(0);
      }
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
      const tail = root.localToWorld(new THREE.Vector3(0, 0, -dartForm(FIRST).length));
      expect(at.clone().sub(tail).dot(speed)).toBeGreaterThan(0);
    }
  });

  it('teilt gleiche Modelle und behält nur die letzten unbenutzten', () => {
    const cache = new DartModelCache();
    const first = cache.acquire(FIRST);
    const second = cache.acquire(FIRST);
    const other = cache.acquire(SECOND);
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
    for (const set of DART_SETS.slice(2, 6)) cache.acquire(set).release();
    expect(disposed).toBe(1);
    expect(cache.size).toBe(4);
  });
});

describe('Form eines Sets', () => {
  it.each(DART_SETS.map((set) => [set.name, set] as const))('%s: rund, ohne Sprünge und innerhalb der Textur', (_, set) => {
    const { body, stops, wing } = dartForm(set);
    body.forEach(({ d, r }, i) => {
      expect(r).toBeGreaterThan(0);
      expect(r).toBeLessThan(0.006);
      if (i > 0) expect(d).toBeGreaterThan(body[i - 1].d);
    });
    for (const [along, out] of wing) expect(along >= 0 && along <= FLIGHT_LENGTH + 1e-9 && out >= 0 && out <= FLIGHT_WIDTH + 1e-9).toBe(true);
    stops.forEach((d, i) => expect(bodyU(stops, d)).toBeCloseTo(BODY_U[i], 9));
  });

  it('jeder Gegner wirft ein eigenes Set, keiner das des Spielers am Anfang', () => {
    const sets = RIVALS.map(({ dart }) => dart);
    expect(new Set(sets).size).toBe(RIVALS.length);
    for (const id of sets) expect(dartSetById(id).id).toBe(id);
    expect(sets).not.toContain(FIRST.id);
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
