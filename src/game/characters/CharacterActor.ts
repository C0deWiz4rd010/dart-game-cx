import * as THREE from 'three';
import { AnimationController } from './AnimationController';
import { Wrist } from './band';
import { Pins } from './pins';
import { FaceController } from './FaceController';
import type { FigureMaterials } from './materials';
import { Reacher, type Reach } from './reach';
import { UPRIGHT, postureOf, type Lean, type Posture } from './posture';
import type { CharacterView, ClipId, Dress, Expression, FigureSpec, PlayOptions } from './types';

const MAX_YAW = THREE.MathUtils.degToRad(60);
const MAX_PITCH = THREE.MathUtils.degToRad(30);
const LOOK_MS = 160;
/** Augenhöhe über dem Kopfgelenk. */
const EYE_LEVEL = 0.17;
const UP = new THREE.Vector3(0, 1, 0);
const SIDE = new THREE.Vector3(1, 0, 0);
const FRONT = new THREE.Vector3(0, 0, 1);

/** Clips, in denen die Arme genau dort bleiben müssen, wo sie gebaut wurden. */
const KEEP_ARMS: ReadonlySet<ClipId> = new Set<ClipId>(['stance', 'aim', 'throwCalm', 'throwHard', 'throwLob', 'reload']);

/** Am Tisch, an der Theke und am Glas stimmen die Hände nur in der gebauten Haltung. */
const PLACED = /^(sit|lean|sip|polish)/;
/** Gelenke, die über den Clip hinaus etwas dazubekommen. */
const BONES = ['spine', 'chest', 'neck', 'head', 'clavicle_R', 'clavicle_L', 'upperArm_R', 'upperArm_L', 'thigh_R', 'thigh_L', 'foot_R', 'foot_L'] as const;

export interface FigureParts {
  /** Enthält Skelett, `geo_body` und `geo_face`. */
  root: THREE.Object3D;
  clips: readonly THREE.AnimationClip[];
  materials: FigureMaterials;
  isFallback: boolean;
  release(): void;
}

/** Eine Figur: Clip, darüber Atmen und Blick, dazu das Gesicht. */
export class CharacterActor implements CharacterView {
  readonly root = new THREE.Group();
  readonly dartSocket: THREE.Object3D;
  readonly isFallback: boolean;
  private readonly controller: AnimationController;
  private readonly face: FaceController;
  private readonly wrist: Wrist;
  private readonly pins: Pins;
  private readonly bones: Record<(typeof BONES)[number], THREE.Object3D>;
  private readonly base = new Map<THREE.Object3D, THREE.Quaternion>();
  private readonly target = new THREE.Vector3();
  private looking = false;
  private yaw = 0;
  private pitch = 0;
  private spread = 0;
  private breath = 0;
  private posture: Posture = postureOf(null);
  /** Wie viel von der eigenen Haltung gerade zu sehen ist. */
  private own = 0;
  private wantedLean: Lean = UPRIGHT;
  private readonly reacher: Reacher;

  constructor(readonly spec: FigureSpec, private readonly parts: FigureParts) {
    this.isFallback = parts.isFallback;
    this.root.name = `figur-${spec.id}`;
    this.root.add(parts.root);
    const bone = (name: string): THREE.Object3D => parts.root.getObjectByName(name) ?? new THREE.Object3D();
    this.bones = Object.fromEntries(BONES.map((name) => [name, bone(name)])) as typeof this.bones;
    Object.values(this.bones).forEach((b) => this.base.set(b, b.quaternion.clone()));
    // Linkshänder sind gespiegelt, ihr Wurfarm bleibt im Modell der rechte.
    if (spec.hand === 'left') parts.root.scale.x = -1;
    this.dartSocket = bone('socket_dart_R');
    this.controller = new AnimationController(parts.root, parts.clips);
    this.face = new FaceController(parts.root, parts.materials.cell);
    this.wrist = new Wrist(parts.root);
    this.pins = new Pins(parts.root);
    this.reacher = new Reacher(parts.root, spec.handScale, (b) => void (this.base.has(b) || this.base.set(b, b.quaternion.clone())));
    this.dress(spec, false);
    this.play('idle', { fadeMs: 0 });
    this.update(0);
  }

  get expression(): Expression {
    return this.face.current;
  }

  play(clip: ClipId, options?: PlayOptions): void {
    this.controller.play(clip, options);
  }

  pace(timeScale: number): void {
    this.controller.pace(timeScale);
  }

  lean(lean: Lean): void {
    this.wantedLean = lean;
  }

  reach(reach: Reach | null, now?: boolean): void {
    this.reacher.set(reach, now);
  }

  setExpression(expression: Expression, holdMs?: number): void {
    this.face.set(expression, holdMs);
  }

  lookAt(point: THREE.Vector3 | null): void {
    this.looking = point !== null;
    if (point) this.target.copy(point);
  }

  talk(ms: number): void {
    this.face.talk(ms);
  }

  /** `paint`: Beim Bauen haben die Materialien ihre Farben schon. */
  dress({ palette, band, medals, posture }: Dress, paint = true): void {
    if (paint) this.parts.materials.setColours(palette);
    void this.wrist.wear(band ?? null, palette.shirt);
    void this.pins.wear(medals ?? []);
    // Eine eigene Art zu stehen und zu gehen. Beim Werfen und im Sitzen ruht sie.
    this.posture = postureOf(posture);
    this.controller.calm = this.posture.calm;
  }

  update(dtMs: number): void {
    // Zusätze des letzten Bildes zurücknehmen, sonst würden sie sich aufaddieren.
    this.base.forEach((rest, bone) => bone.quaternion.copy(rest));
    this.controller.update(dtMs);
    this.base.forEach((rest, bone) => rest.copy(bone.quaternion));
    this.breathe(dtMs);
    this.spreadArms(dtMs);
    this.stand(dtMs);
    this.turnHead(dtMs);
    this.reacher.update(dtMs);
    this.face.update(dtMs);
  }

  dispose(): void {
    this.controller.dispose();
    this.wrist.dispose();
    this.pins.dispose();
    this.root.removeFromParent();
    this.parts.materials.dispose();
    this.parts.release();
  }

  private breathe(dtMs: number): void {
    this.breath = (this.breath + dtMs / 3600) % 1;
    const k = Math.sin(this.breath * Math.PI * 2);
    this.bones.chest.quaternion.multiply(turn.setFromAxisAngle(SIDE, -0.012 * k));
    this.bones.head.quaternion.multiply(turn.setFromAxisAngle(SIDE, 0.01 * k));
  }

  private spreadArms(dtMs: number): void {
    const wanted = this.controller.current && KEEP_ARMS.has(this.controller.current) ? 0 : 1;
    this.spread = dtMs === 0 ? wanted : THREE.MathUtils.damp(this.spread, wanted, 8, dtMs / 1000);
    const angle = THREE.MathUtils.degToRad(this.spec.armSpread) * this.spread;
    if (angle === 0) return;
    this.bones.upperArm_R.quaternion.premultiply(turn.setFromAxisAngle(FRONT, -angle));
    this.bones.upperArm_L.quaternion.premultiply(turn.setFromAxisAngle(FRONT, angle));
  }

  /** Haltung und Gang. Beim Werfen gilt die gebaute Haltung, sonst träfe die Hand den Dart nicht. */
  private stand(dtMs: number): void {
    const { current } = this.controller;
    const wanted = !current || KEEP_ARMS.has(current) || PLACED.test(current) ? 0 : 1;
    this.own = dtMs === 0 ? wanted : THREE.MathUtils.damp(this.own, wanted, 8, dtMs / 1000);
    const { root } = this.parts;
    root.rotation.x = THREE.MathUtils.damp(root.rotation.x, this.wantedLean.forward, 9, dtMs / 1000);
    root.rotation.z = THREE.MathUtils.damp(root.rotation.z, -this.wantedLean.side, 9, dtMs / 1000);
    if (this.own < 0.001) return;
    const { stoop, chin, legs, arms, shoulders, sway, bounce } = this.posture;
    const { bones } = this;
    const add = (name: (typeof BONES)[number], axis: THREE.Vector3, degrees: number): void => {
      if (degrees !== 0) bones[name].quaternion.premultiply(turn.setFromAxisAngle(axis, THREE.MathUtils.degToRad(degrees) * this.own));
    };
    const { step } = this.controller;
    const roll = step === null ? 0 : sway * Math.sin(step * Math.PI * 2);
    const bob = step === null ? 0 : bounce * Math.cos(step * Math.PI * 4);
    add('spine', SIDE, stoop * 0.45);
    add('chest', SIDE, stoop * 0.55 + bob);
    add('chest', FRONT, roll);
    add('neck', SIDE, chin * 0.5 - bob * 0.5);
    add('head', SIDE, chin * 0.5 - bob * 0.5);
    add('head', FRONT, -roll * 0.6);
    // Der gebeugte Rücken nähme die Arme mit nach vorn, sie hängen aber senkrecht.
    for (const [side, sign] of [['R', -1], ['L', 1]] as const) {
      add(`clavicle_${side}`, FRONT, sign * shoulders);
      add(`upperArm_${side}`, SIDE, -stoop * 0.8);
      add(`upperArm_${side}`, FRONT, sign * (arms - shoulders));
      add(`thigh_${side}`, FRONT, sign * legs);
      add(`foot_${side}`, FRONT, -sign * legs);
    }
  }

  private turnHead(dtMs: number): void {
    const { neck, head } = this.bones;
    let [yaw, pitch, wantedYaw, wantedPitch] = [0, 0, 0, 0];
    if (this.looking) {
      head.updateWorldMatrix(true, false);
      const local = head.worldToLocal(point.copy(this.target));
      // Nur zusätzlich drehen, was dem Clip noch zum Ziel fehlt.
      wantedYaw = Math.atan2(local.x, local.z);
      wantedPitch = -Math.atan2(local.y - EYE_LEVEL, Math.hypot(local.x, local.z));
      yaw = THREE.MathUtils.clamp(wantedYaw, -MAX_YAW, MAX_YAW);
      pitch = THREE.MathUtils.clamp(wantedPitch, -MAX_PITCH, MAX_PITCH);
    }
    const k = dtMs === 0 ? 0 : 1 - Math.exp(-dtMs / LOOK_MS);
    this.yaw += (yaw - this.yaw) * k;
    this.pitch += (pitch - this.pitch) * k;
    // Die Augen sind schneller als der Kopf und holen den Rest nach.
    this.face.look(wantedYaw - this.yaw, wantedPitch - this.pitch);
    neck.quaternion.multiply(turn.setFromAxisAngle(UP, this.yaw * 0.4)).multiply(turn.setFromAxisAngle(SIDE, this.pitch * 0.4));
    head.quaternion.multiply(turn.setFromAxisAngle(UP, this.yaw * 0.6)).multiply(turn.setFromAxisAngle(SIDE, this.pitch * 0.6));
  }
}

const turn = new THREE.Quaternion();
const point = new THREE.Vector3();
