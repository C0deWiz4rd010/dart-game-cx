import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { aimPoint } from '../src/game/rules/board';
import { fitCamera, rimTangents, type Rect } from '../src/game/three/cameraFit';
import { boardToWorld } from '../src/game/three/units';

const EYE = { x: 0, y: 1.7, z: 1.75 };
const BULL = { x: 0, y: 1.73, z: 0 };
const EDGE = 0.2255;
const tangents = rimTangents(EYE, BULL, EDGE);

const cases: Array<[number, number, Rect]> = [
  [320, 568, { x: 0, y: 112, w: 320, h: 392 }],
  [390, 844, { x: 0, y: 112, w: 390, h: 668 }],
  [344, 882, { x: 0, y: 112, w: 344, h: 706 }],
  [844, 390, { x: 200, y: 0, w: 644, h: 390 }],
  [1280, 800, { x: 260, y: 76, w: 760, h: 724 }]
];

const cameraFor = (w: number, h: number, free: Rect, zoom = 1, anchorPx?: { x: number; y: number }) => {
  const fit = fitCamera({ canvasW: w, canvasH: h, free, marginPx: 8, tangents, zoom, anchorPx })!;
  const camera = new THREE.PerspectiveCamera(fit.fovDeg, w / h, 0.05, 20);
  camera.position.set(EYE.x, EYE.y, EYE.z);
  camera.lookAt(BULL.x, BULL.y, BULL.z);
  camera.zoom = fit.zoom;
  camera.setViewOffset(w, h, fit.offsetX, fit.offsetY, w, h);
  camera.updateMatrixWorld();
  return (v: THREE.Vector3) => {
    const p = v.clone().project(camera);
    return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
  };
};

describe('Kameraeinpassung', () => {
  it.each(cases)('zeigt bei %i×%i die ganze Scheibe im freien Bereich', (w, h, free) => {
    const project = cameraFor(w, h, free);
    let widest = 0;
    for (let i = 0; i < 720; i += 1) {
      const a = (i / 360) * Math.PI;
      const p = project(new THREE.Vector3(Math.cos(a) * EDGE, BULL.y + Math.sin(a) * EDGE, 0));
      expect(p.x).toBeGreaterThanOrEqual(free.x + 7.5);
      expect(p.x).toBeLessThanOrEqual(free.x + free.w - 7.5);
      expect(p.y).toBeGreaterThanOrEqual(free.y + 7.5);
      expect(p.y).toBeLessThanOrEqual(free.y + free.h - 7.5);
      widest = Math.max(widest, Math.abs(p.x - (free.x + free.w / 2)));
    }
    // Sie füllt den Platz auch aus.
    expect(widest).toBeGreaterThan(Math.min(free.w, free.h) / 2 - 10);
  });

  it('hält beim Zoomen den Zielpunkt fest', () => {
    for (const [w, h, free] of cases) {
      const target = boardToWorld(aimPoint('T20'), new THREE.Vector3());
      const before = cameraFor(w, h, free)(target);
      const after = cameraFor(w, h, free, 1.2, before)(target);
      expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(0.1);
    }
  });

  it('meldet, wenn kein Platz bleibt', () => {
    expect(fitCamera({ canvasW: 300, canvasH: 300, free: { x: 0, y: 0, w: 10, h: 200 }, marginPx: 8, tangents })).toBeNull();
  });
});
