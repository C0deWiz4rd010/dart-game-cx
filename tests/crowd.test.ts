import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Crowd, REACH } from '../src/game/three/Crowd';

const make = (seated = false): Crowd => {
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', '_auf', '_klatsch', '_sack', '_wer']) geometry.setAttribute(name, new THREE.Float32BufferAttribute([0.5, -0.25, 0, 1.4, 0, 0, 0, 1, 0], 3));
  return new Crowd(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()), new THREE.Texture(), seated);
};

const run = (crowd: Crowd, ms: number, calm = false): void => {
  for (let t = 0; t < ms; t += 16) crowd.update(16, calm);
};

describe('Publikum', () => {
  it('kommt schnell in Stimmung und beruhigt sich wieder', () => {
    const crowd = make();
    crowd.set('cheer', 1);
    run(crowd, 500);
    expect(crowd.mood.cheer).toBeGreaterThan(0.95);
    crowd.set('cheer', 0);
    run(crowd, 200);
    expect(crowd.mood.cheer).toBeGreaterThan(0.4);
    run(crowd, 4000);
    expect(crowd.mood.cheer).toBeLessThan(0.001);
  });

  it('bleibt bei „Weniger Bewegung“ still, auch mitten im Jubel', () => {
    const crowd = make();
    crowd.set('cheer', 1);
    run(crowd, 3000, true);
    expect(Object.values(crowd.mood)).toEqual([0, 0, 0, 0]);
  });

  it('legt die Haltungen als Bytes ab, je Punkt vier', () => {
    const { geometry } = make().mesh;
    expect(Object.keys(geometry.attributes).sort()).toEqual(['clap', 'position', 'slump', 'up', 'who']);
    const up = geometry.getAttribute('up');
    expect(up.array).toBeInstanceOf(Int8Array);
    expect(up.getX(0) * REACH).toBeCloseTo(0.5, 2);
    expect(up.getY(0) * REACH).toBeCloseTo(-0.25, 2);
    expect(up.getX(1) * REACH).toBeLessThanOrEqual(REACH);
  });
});
