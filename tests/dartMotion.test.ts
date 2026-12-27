import { Object3D, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { dartSetById } from '../src/game/darts/catalogue';
import { DartModelCache } from '../src/game/three/dartFactory';
import { DartLayer } from '../src/game/three/DartLayer';
import { FLOOR_Y, PULL_GAP_MS, QUIVER_MS, fallStep, pulledTo, quiverAt, rollAt, shadowOf, wobbleAt, type Falling } from '../src/game/three/dartMotion';

const TO = { x: 0.02, y: 1.8, z: 0 };
const SPEED = { x: 0, y: -0.4, z: -8 };
const set = dartSetById('stammgast');

const thrown = (layer: DartLayer, id: number, at = TO): Object3D => {
  const root = layer.showFlight(id, set);
  layer.updateFlight(id, at, SPEED, 1);
  return root;
};
const run = (layer: DartLayer, ms: number, each?: () => void): void => {
  for (let t = 0; t < ms; t += 10) {
    layer.animate(10);
    each?.();
  }
};

describe('Bewegung eines Darts', () => {
  it('zittert klein aus, leichte Darts schneller als schwere', () => {
    const turns = (weightG: number): number => {
      let count = 0;
      for (let ms = 1; ms < QUIVER_MS; ms += 1) if (quiverAt(ms, { weightG }) * quiverAt(ms - 1, { weightG }) < 0) count += 1;
      return count;
    };
    expect(turns(18)).toBeGreaterThan(turns(28));
    for (let ms = 0; ms < 600; ms += 1) expect(Math.abs(quiverAt(ms, { weightG: 18 }))).toBeLessThan(0.075);
    expect(quiverAt(0, { weightG: 23 })).toBe(0);
    expect(quiverAt(QUIVER_MS, { weightG: 23 })).toBe(0);
  });

  it('kommt gerade an, ruhige Darts pendeln weniger', () => {
    const size = (stability: number): number => Math.max(...Array.from({ length: 50 }, (_, i) => Math.hypot(wobbleAt(i / 50, 3, { stability }).x, wobbleAt(i / 50, 3, { stability }).y)));
    expect(size(80)).toBeLessThan(size(50));
    expect(wobbleAt(1, 3, { stability: 50 })).toEqual({ x: 0, y: 0 });
    expect(rollAt(0, 4)).toBe(0);
  });

  it('der Schatten trifft sich beim Einschlag mit der Spitze und bleibt schwach', () => {
    const tail = { x: 0.02, y: 1.81, z: 0.13 };
    expect(shadowOf(TO, tail)).toMatchObject({ tip: { x: TO.x, y: TO.y }, alpha: 0.35 });
    const far = shadowOf({ ...TO, z: 0.5 }, { ...tail, z: 0.63 });
    expect(far!.alpha).toBeLessThan(0.1);
    expect(shadowOf({ ...TO, z: 1.2 }, { ...tail, z: 1.33 })).toBeNull();
  });

  it('ein Abpraller hüpft einmal und bleibt über dem Boden liegen', () => {
    let body: Falling = { y: 1.7, velocity: { x: 0.2, y: 0.35, z: 1.1 }, bounces: 0 };
    let lowest = 9;
    for (let t = 0; t < 2; t += 0.01) {
      body = fallStep(body, 0.01);
      lowest = Math.min(lowest, body.y);
    }
    expect(lowest).toBe(FLOOR_Y);
    expect(body).toMatchObject({ bounces: 2, velocity: { x: 0, y: 0, z: 0 } });
  });
});

describe('DartLayer', () => {
  it('die Spitze bleibt beim Nachzittern stehen, danach ruht der Dart in seiner Haltung', () => {
    const layer = new DartLayer(new Object3D(), new DartModelCache());
    const root = thrown(layer, 1);
    layer.stick(1);
    const at = root.position.clone();
    const rest = root.quaternion.clone();
    let most = 0;
    run(layer, 500, () => {
      expect(root.position.distanceTo(at)).toBe(0);
      most = Math.max(most, root.quaternion.angleTo(rest));
    });
    expect(most).toBeGreaterThan(0.02);
    expect(root.quaternion.angleTo(rest)).toBeLessThan(1e-6);
  });

  it('stößt dichte Nachbarn mit an, entfernte nicht', () => {
    const layer = new DartLayer(new Object3D(), new DartModelCache());
    const near = thrown(layer, 1);
    layer.stick(1);
    const far = thrown(layer, 2, { ...TO, x: 0.1 });
    layer.stick(2);
    run(layer, 500);
    const rests = [near, far].map(({ quaternion }) => quaternion.clone());
    thrown(layer, 3, { ...TO, x: TO.x + 0.008 });
    layer.stick(3);
    const most = [0, 0];
    run(layer, 200, () => [near, far].forEach(({ quaternion }, i) => (most[i] = Math.max(most[i], quaternion.angleTo(rests[i])))));
    expect(most[0]).toBeGreaterThan(0.01);
    expect(most[1]).toBeLessThan(1e-6);
  });

  it('zieht die Darts nacheinander, der nächste Wurf fliegt dabei schon', () => {
    const scene = new Object3D();
    const layer = new DartLayer(scene, new DartModelCache());
    for (const id of [1, 2, 3]) {
      thrown(layer, id, { ...TO, x: id * 0.05 });
      layer.stick(id);
    }
    expect(layer.pull()).toBe(3);
    expect(layer.stuckCount).toBe(0);
    thrown(layer, 4);
    expect(scene.children).toHaveLength(4);
    run(layer, PULL_GAP_MS * 2);
    expect(scene.children.length).toBeGreaterThan(1);
    run(layer, 400);
    expect(scene.children).toHaveLength(1);
    expect(pulledTo(1e6)).toBeNull();
  });

  it('mit wenig Bewegung ist die Scheibe sofort leer, und nichts zittert', () => {
    const scene = new Object3D();
    const layer = new DartLayer(scene, new DartModelCache());
    layer.calm = true;
    const root = thrown(layer, 1);
    const straight = new Object3D();
    straight.position.copy(root.position);
    straight.lookAt(new Vector3(TO.x + SPEED.x, TO.y + SPEED.y, TO.z + SPEED.z));
    expect(root.quaternion.angleTo(straight.quaternion as Quaternion)).toBeLessThan(1e-6);
    layer.stick(1);
    layer.pull();
    expect(scene.children).toHaveLength(0);
  });
});
