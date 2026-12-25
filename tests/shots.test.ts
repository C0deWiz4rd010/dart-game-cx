import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/game/characters/figures';
import { fitCamera } from '../src/game/three/cameraFit';
import { DUEL_X, RIVAL_Z, viewOf, type Shot } from '../src/game/three/shots';

const SCREENS = [
  { w: 320, h: 568, free: { x: 0, y: 104, w: 320, h: 408 } },
  { w: 390, h: 844, free: { x: 0, y: 104, w: 390, h: 684 } },
  { w: 844, h: 390, free: { x: 200, y: 0, w: 644, h: 390 } },
  { w: 1280, h: 800, free: { x: 260, y: 104, w: 1020, h: 640 } }
];

const project = (shot: Shot, heightM: number, side: 1 | -1, screen: (typeof SCREENS)[number], point: Vector3) => {
  const { eye, target, tangents } = viewOf(shot, { heightM, side });
  const fit = fitCamera({ canvasW: screen.w, canvasH: screen.h, free: screen.free, marginPx: 8, tangents });
  if (!fit) throw new Error('kein Platz');
  const camera = new PerspectiveCamera(fit.fovDeg, screen.w / screen.h, 0.05, 20);
  camera.setViewOffset(screen.w, screen.h, fit.offsetX, fit.offsetY, screen.w, screen.h);
  camera.position.set(eye.x, eye.y, eye.z);
  camera.lookAt(target.x, target.y, target.z);
  camera.updateMatrixWorld();
  const ndc = point.clone().project(camera);
  const px = { x: ((ndc.x + 1) / 2) * screen.w, y: ((1 - ndc.y) / 2) * screen.h };
  const { x, y, w, h } = screen.free;
  return px.x >= x && px.x <= x + w && px.y >= y && px.y <= y + h;
};

describe('Kameraeinstellungen', () => {
  it('zeigen bei jeder Figur und Bildschirmgröße das ganze Gesicht', () => {
    for (const { id, height, hand } of Object.values(FIGURES)) {
      const side = hand === 'left' ? -1 : 1;
      for (const screen of SCREENS) {
        for (const shot of [{ kind: 'rival' }, { kind: 'reaction', wide: false }, { kind: 'reaction', wide: true }] as Shot[]) {
          for (const point of [new Vector3(0, height, RIVAL_Z), new Vector3(0, height * 0.82, RIVAL_Z - 0.1)]) {
            expect(project(shot, height, side, screen, point), `${id} ${shot.kind} ${screen.w}`).toBe(true);
          }
        }
      }
    }
  });

  it('zeigen im Zweierbild beide Gesichter, egal wie groß der Gegner ist', () => {
    const heights = Object.values(FIGURES).map(({ height }) => height);
    for (const height of [Math.min(...heights), Math.max(...heights)]) {
      for (const screen of SCREENS) {
        for (const side of [-1, 1]) {
          const x = side * DUEL_X;
          for (const point of [new Vector3(x + side * 0.12, height, RIVAL_Z), new Vector3(x + side * 0.12, height * 0.82, RIVAL_Z)]) {
            for (const other of heights) expect(project({ kind: 'duel' }, Math.max(height, other), 1, screen, point), `${height} neben ${other}, ${screen.w}`).toBe(true);
          }
        }
      }
    }
  });

  it('zeigen beim Einschlag Ziel und Treffer', () => {
    for (const screen of SCREENS) {
      for (const [from, to] of [[{ x: 0, y: 1.833, z: 0 }, { x: 0.02, y: 1.82, z: 0 }], [{ x: 0, y: 1.833, z: 0 }, { x: -0.2, y: 1.55, z: 0 }]]) {
        const shot: Shot = { kind: 'impact', from, to };
        for (const p of [from, to]) expect(project(shot, 1.75, 1, screen, new Vector3(p.x, p.y, p.z)), String(screen.w)).toBe(true);
      }
    }
  });

  it('bleiben zwischen Scheibe und Figur', () => {
    for (const kind of ['rival', 'reaction'] as const) {
      for (const drift of [0, 1]) {
        const { eye } = viewOf({ kind, wide: true } as Shot, { heightM: 1.75, side: 1 }, drift);
        expect(eye.z).toBeGreaterThan(0.2);
        expect(eye.z).toBeLessThan(RIVAL_Z - 1);
      }
    }
  });
});
