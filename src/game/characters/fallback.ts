import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { joints } from './rig';
import { CLIPS } from './timing';
import { COLOUR_SLOTS, CLIP_IDS, type ClipId, type ColourSlot, type FigureSpec } from './types';

/** Ersatzfigur aus einfachen Körpern. Sie nutzt dasselbe Skelett, deshalb laufen alle Clips auch auf ihr. */
export const createFallbackBody = (spec: FigureSpec): THREE.Object3D => {
  const list = joints(spec);
  const at = new Map(list.map((j) => [j.name, new THREE.Vector3(...j.at)]));
  const bones = new Map<string, THREE.Bone>();
  const root = new THREE.Group();
  for (const j of list) {
    // Die Ersatzfigur hat gezeichnete Augen, ihre Gesichtsknochen entfallen.
    if (/^(eye|lid|brow)/.test(j.name)) continue;
    const bone = new THREE.Bone();
    bone.name = j.name;
    bone.position.copy(at.get(j.name) as THREE.Vector3);
    const parent = j.parent && bones.get(j.parent);
    if (parent) bone.position.sub(at.get(j.parent as string) as THREE.Vector3);
    (parent || root).add(bone);
    bones.set(j.name, bone);
  }
  const deform = list.filter((j) => bones.has(j.name) && !j.name.startsWith('socket')).map((j) => j.name);
  const p = (name: string): THREE.Vector3 => at.get(name) as THREE.Vector3;
  const pieces: THREE.BufferGeometry[] = [];
  const add = (geometry: THREE.BufferGeometry, bone: string, slot: ColourSlot): void => {
    const n = geometry.getAttribute('position').count;
    geometry.setAttribute('slot', new THREE.BufferAttribute(new Uint8Array(n).fill(COLOUR_SLOTS.indexOf(slot)), 1));
    const index = new Uint8Array(n * 4);
    const weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i += 1) {
      index[i * 4] = deform.indexOf(bone);
      weight[i * 4] = 1;
    }
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
    pieces.push(geometry);
  };
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number, bone: string, slot: ColourSlot): void => {
    const d = b.clone().sub(a);
    const geometry = new THREE.CapsuleGeometry(r, d.length(), 3, 10);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    geometry.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
    add(geometry, bone, slot);
  };
  const ball = (c: THREE.Vector3, r: [number, number, number], bone: string, slot: ColourSlot): void => {
    add(new THREE.SphereGeometry(1, 18, 12).scale(...r).translate(...c.toArray()), bone, slot);
  };
  const wide = 0.17 + (spec.armSpread / 11) * 0.06;
  ball(p('chest').clone().add(new THREE.Vector3(0, 0.06, 0)), [wide, 0.18, 0.13], 'chest', 'shirt');
  ball(p('spine').clone().add(new THREE.Vector3(0, 0.03, 0.02)), [wide * 0.95, 0.15, 0.14], 'spine', 'shirt');
  ball(p('hips'), [0.15, 0.11, 0.12], 'hips', 'trousers');
  limb(p('neck'), p('head'), 0.05, 'neck', 'skin');
  const skull = p('head').clone().add(new THREE.Vector3(0, 0.15, 0.005));
  ball(skull, [0.125, 0.165, 0.135], 'head', 'skin');
  ball(skull.clone().add(new THREE.Vector3(0, 0.055, -0.02)), [0.13, 0.125, 0.135], 'head', 'hair');
  ball(skull.clone().add(new THREE.Vector3(0, -0.025, 0.14)), [0.018, 0.018, 0.025], 'head', 'skin');
  for (const s of ['R', 'L']) {
    limb(p(`upperArm_${s}`), p(`foreArm_${s}`), 0.05, `upperArm_${s}`, 'shirt');
    limb(p(`foreArm_${s}`), p(`hand_${s}`), 0.036, `foreArm_${s}`, 'skin');
    ball(p(`hand_${s}`).clone().lerp(p(`middle_1_${s}`), 0.7), [0.045, 0.05, 0.04], `hand_${s}`, 'skin');
    limb(p(`thigh_${s}`), p(`shin_${s}`), 0.075, `thigh_${s}`, 'trousers');
    limb(p(`shin_${s}`), p(`foot_${s}`), 0.055, `shin_${s}`, 'trousers');
    limb(p(`foot_${s}`).clone().setY(0.045), p(`toe_${s}`).clone().setY(0.045), 0.045, `foot_${s}`, 'shoes');
  }
  const body = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());

  // Gesicht: vorderer Ausschnitt einer Kugel, von vorn mit dem Atlas belegt.
  const face = new THREE.SphereGeometry(1, 16, 12, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.2, Math.PI * 0.6).scale(0.126, 0.166, 0.137);
  const position = face.getAttribute('position');
  const uv = face.getAttribute('uv');
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / 0.24 + 0.5, 0.5 - (position.getY(i) + 0.005) / 0.24);
  face.translate(...skull.toArray());
  const count = position.count;
  const index = new Uint8Array(count * 4);
  const weight = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    index[i * 4] = deform.indexOf('head');
    weight[i * 4] = 1;
  }
  face.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
  face.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));

  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(deform.map((name) => bones.get(name) as THREE.Bone));
  for (const [name, geometry] of [['geo_body', body], ['geo_face', face]] as const) {
    const mesh = new THREE.SkinnedMesh(geometry);
    mesh.name = name;
    root.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
  }
  return root;
};

const DEG = Math.PI / 180;
type Pose = Partial<Record<string, [x: number, y: number, z: number]>>;
const HANG: Pose = { upperArm_R: [0, 0, 38], upperArm_L: [0, 0, -38], foreArm_R: [-12, 0, 0], foreArm_L: [-12, 0, 0] };
const AIM: Pose = { ...HANG, hips: [0, -40, 0], head: [0, 36, 0], upperArm_R: [-70, 20, 30], foreArm_R: [-125, 0, 0] };
const UP: Pose = { ...HANG, upperArm_R: [0, 0, -105], upperArm_L: [0, 0, 105] };
const BOW: Pose = { ...HANG, chest: [16, 0, 0], head: [22, 0, 0] };
const HOLD: Pose = { ...HANG, upperArm_R: [-20, 0, 38], foreArm_R: [-80, 0, 0] };
const DRINK: Pose = { ...HOLD, upperArm_R: [-50, 0, 30], foreArm_R: [-110, 0, 0] };
const LEGS: Pose = { thigh_R: [-85, 0, 0], thigh_L: [-85, 0, 0], shin_R: [80, 0, 0], shin_L: [80, 0, 0] };
const FOLD: Pose = { ...HANG, foreArm_R: [-90, 0, 0], foreArm_L: [-90, 0, 0] };
const SIMPLE: Record<ClipId, [Pose, Pose, Pose]> = {
  idle: [HANG, { ...HANG, chest: [3, 0, 0] }, HANG],
  watch: [HANG, { ...HANG, head: [0, 8, 0] }, HANG],
  walk: [{ ...HANG, thigh_R: [-22, 0, 0], thigh_L: [22, 0, 0] }, { ...HANG, thigh_R: [22, 0, 0], thigh_L: [-22, 0, 0] }, { ...HANG, thigh_R: [-22, 0, 0], thigh_L: [22, 0, 0] }],
  turn: [HANG, HANG, HANG],
  stance: [AIM, AIM, AIM],
  aim: [AIM, { ...AIM, foreArm_R: [-122, 0, 0] }, AIM],
  throwCalm: [AIM, { ...AIM, foreArm_R: [-60, 0, 0] }, AIM],
  throwHard: [AIM, { ...AIM, foreArm_R: [-50, 0, 0] }, AIM],
  throwLob: [AIM, { ...AIM, foreArm_R: [-70, 0, 0] }, AIM],
  reload: [AIM, { ...AIM, foreArm_R: [-90, 0, 0] }, AIM],
  good: [HANG, { ...HANG, upperArm_R: [0, 0, -60] }, HANG],
  c180: [HANG, UP, HANG],
  miss: [HANG, { ...HANG, head: [10, 12, 0] }, HANG],
  bust: [HANG, BOW, HANG],
  win: [HANG, UP, UP],
  lose: [HANG, BOW, BOW],
  intro: [HANG, { ...HANG, upperArm_R: [-60, 0, 30] }, HANG],
  capTip: [HANG, { ...HANG, upperArm_R: [-60, 0, -60], head: [14, 0, 0] }, HANG],
  airGuitar: [HANG, { ...HANG, upperArm_L: [-60, 0, -10], chest: [12, 0, 0] }, UP],
  bellyPat: [HANG, { ...HANG, foreArm_R: [-90, 0, 0], foreArm_L: [-90, 0, 0] }, HANG],
  flex: [HANG, UP, UP],
  glasses: [HANG, { ...HANG, upperArm_R: [-60, 0, 20], foreArm_R: [-110, 0, 0] }, HANG],
  bow: [UP, { ...BOW, hips: [30, 0, 0] }, UP],
  sit: [{ ...HOLD, ...LEGS }, { ...HOLD, ...LEGS, head: [0, 8, 0] }, { ...HOLD, ...LEGS }],
  sitSip: [{ ...HOLD, ...LEGS }, { ...DRINK, ...LEGS }, { ...HOLD, ...LEGS }],
  sitWave: [{ ...HOLD, ...LEGS }, { ...HOLD, ...LEGS, upperArm_L: [0, 0, 105] }, { ...HOLD, ...LEGS }],
  hold: [HOLD, { ...HOLD, head: [0, 8, 0] }, HOLD],
  sip: [HOLD, DRINK, HOLD],
  wave: [HOLD, { ...HOLD, upperArm_L: [0, 0, 105] }, HOLD],
  lean: [FOLD, { ...FOLD, head: [0, 8, 0] }, FOLD],
  leanNod: [FOLD, { ...FOLD, head: [14, 0, 0] }, FOLD],
  polish: [FOLD, { ...FOLD, foreArm_R: [-100, 0, 0] }, FOLD],
  shake: [HANG, { ...HANG, head: [10, 14, 0] }, HANG],
  clap: [HANG, FOLD, HANG],
  rub: [HANG, { ...HANG, foreArm_R: [-130, 0, 0], foreArm_L: [-130, 0, 0], head: [10, 0, 0] }, HANG],
  toast: [HOLD, { ...HOLD, upperArm_R: [-50, 0, 0] }, HOLD],
  sitToast: [{ ...HOLD, ...LEGS }, { ...HOLD, ...LEGS, upperArm_R: [-50, 0, 0] }, { ...HOLD, ...LEGS }],
  towel: [HANG, { ...HANG, foreArm_R: [-130, 0, 0], foreArm_L: [-130, 0, 0] }, HANG],
  march: [HANG, { ...HANG, upperArm_L: [0, 0, 105] }, HANG],
  robot: [HANG, { ...HANG, upperArm_R: [-90, 0, 0], upperArm_L: [0, 0, 60] }, HANG],
  zock: [HOLD, HOLD, HOLD]
};

/** Ganz einfache Bewegungen, falls auch die Clip-Datei fehlt. Dauer und Loslassen stimmen trotzdem. */
export const createFallbackClips = (): THREE.AnimationClip[] =>
  CLIP_IDS.map((id) => {
    const { frames, release } = CLIPS[id];
    const times = [0, (release ?? frames * 0.4) / 30, (frames - (CLIPS[id].loop ? 0 : 1)) / 30];
    const poses = SIMPLE[id];
    const names = new Set(CLIP_IDS.flatMap((clip) => SIMPLE[clip].flatMap((pose) => Object.keys(pose))));
    const tracks = [...names].map((bone) => {
      const values = poses.flatMap((pose) => {
        const [x, y, z] = pose[bone] ?? [0, 0, 0];
        return new THREE.Quaternion().setFromEuler(new THREE.Euler(x * DEG, y * DEG, z * DEG)).toArray();
      });
      return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values);
    });
    return new THREE.AnimationClip(id, times[2], tracks);
  });
