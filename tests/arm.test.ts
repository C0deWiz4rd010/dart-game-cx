import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { FirstPersonArm } from '../src/game/characters/FirstPersonArm';
import grips from '../src/game/characters/grips.json';
import { STYLE_IDS } from '../src/game/rpg/style';
import { ARM_RELEASE_MS, MANNERS, PICK_MS, armPose, holdsDart } from '../src/game/characters/armPose';
import { DEFAULT_AVATAR, armSpec } from '../src/game/characters/avatar';
import { createFigureMaterials } from '../src/game/characters/materials';
import { aimPoint } from '../src/game/rules/board';
import { fitCamera, rimTangents, type Rect } from '../src/game/three/cameraFit';
import { boardToWorld } from '../src/game/three/units';

const EYE = { x: 0, y: 1.7, z: 1.75 };
const BULL = { x: 0, y: 1.73, z: 0 };
const tangents = rimTangents(EYE, BULL, 0.2255);
const VIEWS: Array<[number, number, Rect]> = [
  [320, 568, { x: 0, y: 112, w: 320, h: 392 }],
  [390, 844, { x: 0, y: 112, w: 390, h: 668 }],
  [844, 390, { x: 200, y: 0, w: 644, h: 390 }],
  [1280, 800, { x: 260, y: 76, w: 760, h: 724 }]
];
const FIELDS = Array.from({ length: 20 }, (_, i) => i + 1).flatMap((n) => [`S${n}`, `D${n}`, `T${n}`]).concat('S25', 'D25');

const mainCamera = ([w, h, free]: (typeof VIEWS)[number]): THREE.PerspectiveCamera => {
  const fit = fitCamera({ canvasW: w, canvasH: h, free, marginPx: 8, tangents })!;
  const camera = new THREE.PerspectiveCamera(fit.fovDeg, w / h, 0.05, 20);
  camera.position.set(EYE.x, EYE.y, EYE.z);
  camera.lookAt(BULL.x, BULL.y, BULL.z);
  camera.setViewOffset(w, h, fit.offsetX, fit.offsetY, w, h);
  camera.updateMatrixWorld();
  return camera;
};
const pxPerM = (camera: THREE.PerspectiveCamera, h: number): number => h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * EYE.z);

let arm: FirstPersonArm;
let mesh: THREE.SkinnedMesh;
beforeAll(async () => {
  const data = readFileSync('public/assets/characters/arm.glb');
  const gltf = await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '');
  arm = new FirstPersonArm({ root: gltf.scene, materials: createFigureMaterials(armSpec(DEFAULT_AVATAR).palette, { normal: null, shade: null }, null, false), release: () => {} });
  gltf.scene.traverse((child) => {
    if (child instanceof THREE.SkinnedMesh) mesh = child;
  });
});

const ready = (): void => {
  arm.pick({ root: new THREE.Group(), grip: new THREE.Object3D(), ready: Promise.resolve(), release: () => {} });
  arm.update(PICK_MS);
};

describe('Eigener Arm', () => {
  it('hält das Budget ein', () => {
    expect((mesh.geometry.index as THREE.BufferAttribute).count / 3).toBeLessThanOrEqual(6000);
  });

  it.each(VIEWS)('lässt bei %i×%i zehn Zentimeter um jeden Zielpunkt frei', (w, h, free) => {
    const camera = mainCamera([w, h, free]);
    const scale = pxPerM(camera, h);
    const p = new THREE.Vector3();
    let closest = Infinity;
    let where = '';
    for (const hand of ['right', 'left'] as const) {
      arm.setLayout(w, h, scale, hand);
      for (const style of [null, ...STYLE_IDS]) {
      arm.setManner({ style, lively: true });
      ready();
      for (const id of FIELDS) {
        const ndc = boardToWorld(aimPoint(id), new THREE.Vector3()).project(camera);
        for (const draw of [0, 1]) {
          arm.setAim(ndc, draw);
          arm.update(0);
          arm.scene.updateMatrixWorld(true);
          mesh.skeleton.update();
          for (let i = 0; i < mesh.geometry.getAttribute('position').count; i += 9) {
            mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
            // Was hinter der Kamera liegt, sieht niemand.
            if (p.z > -arm.camera.near) continue;
            p.project(arm.camera);
            const d = Math.hypot(((p.x - ndc.x) * w) / 2, ((p.y - ndc.y) * h) / 2) / scale;
            if (d < closest) {
              closest = d;
              where = `${id} ${hand} ${draw} ${style}`;
            }
          }
        }
      }
      }
    }
    arm.setManner({ style: null, lively: true });
    expect(closest, where).toBeGreaterThan(0.1);
  });

  it.each(VIEWS)('übergibt den Dart bei %i×%i ohne Sprung an den Flug', (w, h, free) => {
    const camera = mainCamera([w, h, free]);
    for (const hand of ['right', 'left'] as const) {
      arm.setLayout(w, h, pxPerM(camera, h), hand);
      ready();
      const dart = new THREE.Object3D();
      arm.pick({ root: dart as THREE.Group, grip: dart, ready: Promise.resolve(), release: () => {} });
      arm.update(PICK_MS);
      const ndc = boardToWorld(aimPoint('T20'), new THREE.Vector3()).project(camera);
      arm.setAim(ndc, 1);
      arm.update(0);
      const { tip } = arm.releasePose(camera);
      arm.throw();
      arm.update(ARM_RELEASE_MS - 0.01);
      arm.scene.updateMatrixWorld(true);
      const shown = dart.getWorldPosition(new THREE.Vector3());
      const inHand = shown.clone().project(arm.camera);
      const flying = tip.clone().project(camera);
      expect(Math.hypot(((inHand.x - flying.x) * w) / 2, ((inHand.y - flying.y) * h) / 2)).toBeLessThan(2);
      const forward = camera.getWorldDirection(new THREE.Vector3());
      const sizeFlying = camera.projectionMatrix.elements[5] / tip.clone().sub(camera.position).dot(forward);
      const sizeHand = arm.camera.projectionMatrix.elements[5] / -shown.z;
      expect(Math.abs(sizeFlying / sizeHand - 1)).toBeLessThan(0.03);
      // Der Flug muss sichtbar vor der Scheibe beginnen.
      expect(tip.z).toBeGreaterThan(0.5);
    }
  });

  it.each(['arm', 'arm-trikot', 'arm-college', 'arm-flanell', 'arm-jeans', 'arm-shirt'])('%s: beim Öffnen und Ballen bleibt keine Haut zwischen den Fingern hängen', async (file) => {
    const data = readFileSync(`public/assets/characters/${file}.glb`);
    const gltf = await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '');
    let skin!: THREE.SkinnedMesh;
    gltf.scene.traverse((child) => {
      if (child instanceof THREE.SkinnedMesh) skin = child;
    });
    const index = skin.geometry.index as THREE.BufferAttribute;
    const points = (): THREE.Vector3[] => {
      gltf.scene.updateMatrixWorld(true);
      skin.skeleton.update();
      return Array.from({ length: skin.geometry.getAttribute('position').count }, (_, i) => skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(skin.matrixWorld));
    };
    const rest = points();
    for (const [name, bones] of Object.entries(grips)) {
      for (const [bone, q] of Object.entries(bones)) {
        const node = gltf.scene.getObjectByName(bone);
        expect(node, bone).toBeDefined();
        node!.quaternion.fromArray(q);
      }
      const now = points();
      let longest = 0;
      for (let i = 0; i < index.count; i += 1) {
        const [a, b] = [index.getX(i), index.getX(i % 3 === 2 ? i - 2 : i + 1)];
        longest = Math.max(longest, now[a].distanceTo(now[b]) - rest[a].distanceTo(rest[b]));
      }
      // Verklebte Kuppen zogen beim Öffnen Fäden von mehreren Zentimetern.
      expect(longest, name).toBeLessThan(0.02);
    }
  });

  it('der Dart verlässt die Hand genau beim Loslassen', () => {
    expect(holdsDart({ kind: 'throw', ms: ARM_RELEASE_MS - 1, draw: 1 })).toBe(true);
    expect(holdsDart({ kind: 'throw', ms: ARM_RELEASE_MS, draw: 1 })).toBe(false);
  });

  it('jeder Stil lässt an derselben Stelle los', () => {
    const at = (style?: (typeof STYLE_IDS)[number]) => armPose({ kind: 'throw', ms: ARM_RELEASE_MS, draw: 1 }, style && MANNERS[style]);
    for (const style of STYLE_IDS) for (const [key, value] of Object.entries(at(style))) expect(value, key).toBeCloseTo(at()[key as 'depth'], 9);
  });

  it.each([undefined, ...STYLE_IDS])('die Bewegung hat keine Sprünge: %s', (style) => {
    const manner = style && MANNERS[style];
    let last = armPose({ kind: 'throw', ms: 0, draw: 1 }, manner);
    expect(last).toEqual(armPose({ kind: 'ready', draw: 1 }, manner));
    for (let ms = 4; ms < 900; ms += 4) {
      const pose = armPose({ kind: 'throw', ms, draw: 1 }, manner);
      expect(Math.hypot(pose.depth - last.depth, pose.right - last.right, pose.up - last.up), `${ms}`).toBeLessThan(0.02);
      last = pose;
    }
  });
});

describe('Leuchtfarbe', () => {
  it('färbt das Licht am Dart', () => {
    // Ohne Browser gibt es kein Bild für den Lichtfleck.
    const spot = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial());
    Object.assign(arm, { glow: spot });
    arm.setManner({ style: null, lively: true, glow: 'feuer' });
    arm.pick({ root: new THREE.Group(), release: () => undefined } as never);
    arm.setGlow(true);
    arm.update(1000);
    const { r, g, b } = spot.material.color;
    expect(r).toBeGreaterThan(g * 2);
    expect(g).toBeGreaterThan(b * 2);
    arm.setGlow(false);
    arm.setManner({ style: null, lively: true });
  });
});
