import * as THREE from 'three';
import { Wrist } from './band';
import { GLOW_COLOUR, type BandId, type GlowId, type SignId } from '../rpg/road';
import type { StyleId } from '../rpg/style';
import type { Handedness } from '../save/schema';
import { haloMaterial, soft } from '../three/RoomGlow';
import type { DartView } from '../three/dartFactory';
import { GRIP_Z } from '../three/dartShape';
import type { RoomLight } from '../three/room';
import { ARM_RELEASE_MS, PICK_MS, MANNERS, PLAIN_MANNER, SIGN_POSE, armPose, gestureDone, holdsDart, type ArmGesture, type ArmManner, type ArmPose, type ArmState } from './armPose';
import grips from './grips.json';
import { handTurn, thumbOut } from './reach';
import { SIGN_FINGERS } from './signs';
import type { FigureMaterials } from './materials';
import type { FigureSpec } from './types';

/** Die Hand erscheint in dieser Tiefe so viel größer als die Scheibe dahinter. */
const HAND_SCALE = 1.6;
const SCALE_DEPTH = 0.5;
const TARGET_DEPTH = 2.2;
/** Im Breitbild ist unter der Scheibe wenig Platz, aber rechts viel: Die Hand rückt so weit zur Seite und nach oben. */
const WIDE = { right: 0.05, up: 0.062 };
const SHOULDER = new THREE.Vector3(0.17, -0.3, 0.1);
const ELBOW_POLE = new THREE.Vector3(0.75, -1, 0.25);

type GripName = keyof typeof grips;
const GRIPS = Object.fromEntries(
  Object.entries(grips).map(([name, bones]) => [name, new Map(Object.entries(bones).map(([bone, q]) => [bone, new THREE.Quaternion(...(q as [number, number, number, number]))]))])
) as Record<GripName, Map<string, THREE.Quaternion>>;

export interface ArmParts {
  root: THREE.Object3D;
  materials: FigureMaterials;
  release(): void;
}

export interface ReleasePose {
  /** Spitze des Darts in der Hauptszene. */
  tip: THREE.Vector3;
}

const GLOW_MS = 180;
const BREATH_MS = 3800;
const UP = new THREE.Vector3(0, 1, 0);
/** Mit dem Handrücken zum Werfer sieht man jeden Finger. */
const SIGN_YAW = -1.2;
/** Faust quer vor dem Bild, der Daumen steht senkrecht. */
const THUMB_UP = handTurn('R', new THREE.Vector3(-0.85, 0.2, -0.5), new THREE.Vector3(0.05, 1, 0.1));
const BRASS = '#ffdb8f';
const STILL = { x: 0, y: 0 };
/** So weit schwankt eine ungeübte Hand. */
const FULL_SWAY_MM = 24;
/** Feines Zittern: zwei Wellen, die nie zusammenpassen. */
const SHIVER_HZ = [8.3, 11.9] as const;
/** Beim Ausatmen sinkt die Hand einmal ab. */
const SIGH_MS = 1300;

export interface ArmLook {
  style: StyleId | null;
  lively: boolean;
  sign?: SignId;
  glow?: GlowId;
  band?: BandId;
}

/**
 * Eigener Arm mit eigener Kamera. So bleibt die Hand beim Heranzoomen gleich groß.
 * Gerechnet wird immer für die rechte Hand, für Linkshänder ist die ganze Gruppe gespiegelt.
 */
export class FirstPersonArm {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.02, 5);
  private readonly key = new THREE.DirectionalLight('#ffffff', 2.7);
  private readonly rim = new THREE.DirectionalLight('#ffffff', 1);
  private readonly fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.1);
  private readonly mirror = new THREE.Group();
  private readonly bones = new Map<string, THREE.Object3D>();
  private readonly rest = new Map<string, THREE.Vector3>();
  private readonly socketTurn: THREE.Quaternion;
  private readonly socketOffset: THREE.Vector3;
  private readonly upperLength: number;
  private readonly foreLength: number;
  private state: ArmState = { kind: 'hidden' };
  private aim = new THREE.Vector2();
  private sign = 1;
  private wide = 0;
  private dart: DartView | null = null;
  /** Lichtfleck am Dart. Entsteht erst, wenn er zum ersten Mal gebraucht wird. */
  private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  private manner: ArmManner = PLAIN_MANNER;
  /** Finger, die beim Jubeln ausgestreckt bleiben. */
  private raised: RegExp | null = null;
  private thumbUp = false;
  /** Der abgespreizte Daumen, Glied für Glied. */
  private readonly spread = new Map<string, THREE.Quaternion>();
  private glowId: GlowId | null = null;
  private readonly wrist: Wrist;
  private band: BandId | null = null;
  private shirt: string | undefined;
  /** Atem und lockere Finger, aus bei „Weniger Bewegung“. */
  private lively = true;
  private breathMs = 0;
  /** Wie stark die Hand gerade schwankt, 0 bis 1. */
  private shake = 0;
  /** Richtung des Schwankens, 1 = so weit wie eine ungeübte Hand. */
  private readonly drift = new THREE.Vector2();
  /** 0 bis 1, siehe `setNerves` in `BoardScene`. */
  nerves = 0;
  private shiverMs = 0;
  private sighMs = SIGH_MS;
  private glowOn = false;
  private power = 0;

  constructor(private readonly parts: ArmParts) {
    this.wrist = new Wrist(parts.root);
    this.scene.add(this.mirror);
    this.mirror.add(parts.root);
    this.key.position.set(0.5, 1.4, 0.6);
    this.rim.position.set(-1, 0.4, -0.6);
    this.scene.add(this.key, this.rim, this.fill);

    parts.root.updateMatrixWorld(true);
    parts.root.traverse((child) => {
      if (!child.name) return;
      this.bones.set(child.name, child);
      this.rest.set(child.name, child.getWorldPosition(new THREE.Vector3()));
    });
    const thumb = [...GRIPS.fist.keys()].filter((name) => name.startsWith('thumb') && this.bones.has(name));
    thumbOut(thumb.map((name) => this.bone(name)), 'R').forEach((turn, i) => this.spread.set(thumb[i], turn));
    const socket = this.bone('socket_dart_R');
    this.socketTurn = socket.quaternion.clone().invert();
    this.socketOffset = socket.position.clone();
    this.upperLength = this.restVector('upperArm_R', 'foreArm_R').length();
    this.foreLength = this.restVector('foreArm_R', 'hand_R').length();
  }

  get releaseDelayMs(): number {
    return ARM_RELEASE_MS;
  }

  /** `boardPxPerM`: Größe der Scheibe auf dem Bildschirm ohne Zoom. Danach richtet sich die Größe der Hand. */
  setLayout(width: number, height: number, boardPxPerM: number, hand: Handedness): void {
    this.camera.aspect = width / height;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * SCALE_DEPTH * HAND_SCALE * boardPxPerM)));
    this.camera.updateProjectionMatrix();
    this.wide = THREE.MathUtils.clamp((width / height - 0.9) / 0.4, 0, 1);
    this.sign = hand === 'left' ? -1 : 1;
    this.mirror.scale.x = this.sign;
    this.solve();
  }

  /** Die Hand steht im selben Licht wie der Raum. */
  setLight({ key, rim, rimPower, sky, ground }: RoomLight): void {
    this.key.color.set(key);
    this.rim.color.set(rim);
    this.rim.intensity = 0.65 + rimPower / 2;
    this.fill.color.set(sky);
    this.fill.groundColor.set(ground);
  }

  setColours(palette: FigureSpec['palette']): void {
    this.parts.materials.setColours(palette);
    this.shirt = palette.shirt;
    void this.wrist.wear(this.band, this.shirt);
  }

  /** Nimmt einen Dart auf. Der bisherige geht zurück. */
  pick(dart: DartView): void {
    this.dart?.release();
    this.dart = dart;
    dart.root.position.set(0, 0, -GRIP_Z);
    dart.root.quaternion.identity();
    this.bone('socket_dart_R').add(dart.root);
    this.state = { kind: 'pick', ms: 0 };
  }

  /** Tauscht nur den Dart, ohne neu zu greifen. */
  swap(dart: DartView): void {
    const { state } = this;
    this.pick(dart);
    if (state.kind === 'ready' || state.kind === 'pick') this.state = state;
  }

  setGlow(on: boolean): void {
    this.glowOn = on;
    if (!on || this.glow) return void this.tint();
    const geometry = new THREE.PlaneGeometry(0.15, 0.15);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array(4).fill([1, 1, 1]).flat(), 3));
    this.glow = new THREE.Mesh(geometry, haloMaterial(soft()));
    this.scene.add(this.glow);
    this.tint();
  }

  private tint(): void {
    this.glow?.material.color.set(this.glowId ? GLOW_COLOUR[this.glowId] : BRASS).multiplyScalar(0.8 * this.power);
  }

  get hasDart(): boolean {
    return this.dart !== null;
  }

  /** Haltung nach dem Spielstil, dazu Handzeichen und Leuchtfarbe. */
  setManner({ style, lively, sign, glow, band }: ArmLook): void {
    this.band = band ?? null;
    void this.wrist.wear(this.band, this.shirt);
    const manner = style ? MANNERS[style] : PLAIN_MANNER;
    this.manner = sign ? { ...manner, cheer: { ...SIGN_POSE, yaw: sign === 'daumen' ? 0 : SIGN_YAW } } : manner;
    this.lively = lively;
    this.raised = sign ? SIGN_FINGERS[sign] : null;
    this.thumbUp = sign === 'daumen';
    this.glowId = glow ?? null;
    this.tint();
  }

  /** Zielpunkt in Bildkoordinaten −1..1, `draw` 0..1 = wie weit ausgeholt ist, `sway` = wie weit die Hand gerade danebenliegt, in Millimetern an der Scheibe. */
  setAim(ndc: { x: number; y: number }, draw: number, sway: { x: number; y: number } = STILL): void {
    this.aim.set(ndc.x, ndc.y);
    this.drift.set(sway.x / FULL_SWAY_MM, sway.y / FULL_SWAY_MM);
    this.shake = Math.min(this.drift.length(), 1);
    if (this.state.kind === 'ready') this.state = { kind: 'ready', draw };
  }

  throw(): void {
    const draw = this.state.kind === 'ready' ? this.state.draw : 0;
    this.state = { kind: 'throw', ms: 0, draw };
  }

  gesture(kind: ArmGesture): void {
    if (!holdsDart(this.state)) this.state = { kind, ms: 0 };
  }

  exhale(): void {
    this.sighMs = 0;
  }

  hide(): void {
    this.dart?.release();
    this.dart = null;
    this.state = { kind: 'hidden' };
  }

  update(dtMs: number): void {
    const { state } = this;
    if ('ms' in state) this.state = { ...state, ms: state.ms + dtMs };
    if (this.state.kind === 'pick' && this.state.ms >= PICK_MS) this.state = { kind: 'ready', draw: 0 };
    if (gestureDone(this.state)) this.state = { kind: 'hidden' };
    if (this.dart && !holdsDart(this.state)) {
      this.dart.release();
      this.dart = null;
    }
    this.breathMs = (this.breathMs + dtMs) % BREATH_MS;
    this.shiverMs += dtMs;
    this.sighMs = Math.min(this.sighMs + dtMs, SIGH_MS);
    if (this.state.kind !== 'hidden') this.solve();
    this.power = THREE.MathUtils.clamp(this.power + (this.glowOn && this.dart ? dtMs : -dtMs) / GLOW_MS, 0, 1);
    if (!this.glow) return;
    this.glow.visible = this.power > 0 && this.dart !== null;
    if (this.glow.visible && this.dart) {
      this.dart.root.getWorldPosition(this.glow.position);
      this.tint();
    }
  }

  /** Wo der Dart die Hand verlässt, umgerechnet in die Hauptszene: gleicher Bildpunkt, gleiche Größe. */
  releasePose(main: THREE.PerspectiveCamera): ReleasePose {
    const draw = this.state.kind === 'throw' ? this.state.draw : this.state.kind === 'ready' ? this.state.draw : 0;
    const { grip, turn } = this.dartFrame(armPose({ kind: 'throw', ms: ARM_RELEASE_MS, draw }, this.manner));
    const tip = new THREE.Vector3(0, 0, -GRIP_Z).applyQuaternion(turn).add(grip);
    tip.x *= this.sign;
    const depth = (-tip.z * main.projectionMatrix.elements[5]) / this.camera.projectionMatrix.elements[5];
    const ndc = tip.clone().project(this.camera);
    const ray = new THREE.Vector3(ndc.x, ndc.y, 0.5).unproject(main).sub(main.position);
    const forward = main.getWorldDirection(new THREE.Vector3());
    return { tip: main.position.clone().addScaledVector(ray, depth / ray.dot(forward)) };
  }

  render(renderer: THREE.WebGLRenderer): void {
    if (this.state.kind === 'hidden') return;
    const { autoClear } = renderer;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = autoClear;
  }

  dispose(): void {
    this.wrist.dispose();
    this.hide();
    this.glow?.geometry.dispose();
    this.glow?.material.dispose();
    this.parts.materials.dispose();
    this.parts.release();
  }

  private bone(name: string): THREE.Object3D {
    const bone = this.bones.get(name);
    if (!bone) throw new Error(`Knochen fehlt: ${name}`);
    return bone;
  }

  private restVector(from: string, to: string): THREE.Vector3 {
    return (this.rest.get(to) as THREE.Vector3).clone().sub(this.rest.get(from) as THREE.Vector3);
  }

  /** Griffpunkt und Richtung des Darts. Seine Spitze zeigt immer zum Zielpunkt. */
  private dartFrame(pose: ArmPose): { grip: THREE.Vector3; turn: THREE.Quaternion } {
    const { elements } = this.camera.projectionMatrix;
    const ray = new THREE.Vector3((this.aim.x * this.sign) / elements[0], this.aim.y / elements[5], -1);
    const grip = ray.clone().multiplyScalar(pose.depth);
    grip.x += pose.right + WIDE.right * this.wide;
    grip.y += pose.up + WIDE.up * this.wide;
    const forward = ray.multiplyScalar(TARGET_DEPTH).sub(grip).normalize();
    const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();
    // Um die Seitenachse nach oben kippen
    forward.applyAxisAngle(side, -pose.pitch);
    const up = new THREE.Vector3().crossVectors(forward, side);
    return { grip, turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, forward)) };
  }

  /** In Ruhe atmet die Hand. Beim Ausholen lockern sich nur die Finger, und zwar so stark, wie sie wirklich schwankt. */
  private livePose(): ArmPose {
    const pose = armPose(this.state, this.manner);
    if (this.state.kind !== 'ready' || !this.lively) return pose;
    const { draw } = this.state;
    const breath = Math.sin((2 * Math.PI * this.breathMs) / BREATH_MS) * Math.max(0, 1 - 4 * draw);
    const loose = 0.1 * this.shake;
    // Die Hand geht dem Schwanken nach, bei ruhiger Hand also kaum. Die Spitze zeigt weiter genau zum Zielpunkt.
    const { x, y } = this.drift;
    const [a, b] = SHIVER_HZ.map((hz) => this.nerves * Math.sin((2 * Math.PI * hz * this.shiverMs) / 1000));
    const sink = Math.sin(Math.PI * (this.sighMs / SIGH_MS)) ** 2;
    return { ...pose, right: pose.right + 0.007 * x * this.sign + 0.0011 * a, up: pose.up + 0.0022 * breath + 0.007 * y + 0.0011 * b - 0.012 * sink, pitch: pose.pitch + 0.012 * breath + 0.03 * y + 0.01 * a - 0.03 * sink, pinch: pose.pinch - loose, open: pose.open + loose };
  }

  private solve(): void {
    const pose = this.livePose();
    const { grip, turn } = this.dartFrame(pose);
    const hand = turn.multiply(this.socketTurn);
    if (pose.yaw) hand.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, pose.yaw));
    if (this.thumbUp && this.state.kind === 'cheer') hand.slerp(THUMB_UP, pose.fist);
    const wrist = grip.sub(this.socketOffset.clone().applyQuaternion(hand));

    // Reicht der Arm nicht bis zur Hand, kommt die Schulter mit. Sie ist nie im Bild.
    const shoulder = SHOULDER.clone();
    const reach = wrist.clone().sub(shoulder);
    const longest = (this.upperLength + this.foreLength) * 0.985;
    if (reach.length() > longest) shoulder.addScaledVector(reach, 1 - longest / reach.length());
    const line = wrist.clone().sub(shoulder);
    const distance = line.length();
    line.normalize();
    const pole = ELBOW_POLE.clone().addScaledVector(line, -ELBOW_POLE.dot(line)).normalize();
    const cos = THREE.MathUtils.clamp((this.upperLength ** 2 + distance ** 2 - this.foreLength ** 2) / (2 * this.upperLength * distance), -1, 1);
    const elbow = shoulder.clone().addScaledVector(line, this.upperLength * cos).addScaledVector(pole, this.upperLength * Math.sqrt(1 - cos * cos));

    const upper = aimBone(this.restVector('upperArm_R', 'foreArm_R'), elbow.clone().sub(shoulder));
    const axis = this.restVector('foreArm_R', 'hand_R').normalize();
    const fore = aimBone(axis, wrist.clone().sub(elbow));
    // Die Drehung der Hand verteilt sich über den Unterarm, sonst schnürt das Handgelenk ein.
    const twist = twistAngle(fore.clone().invert().multiply(hand), axis);
    const foreTurn = fore.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, twist * 0.35));
    const lower = fore.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, twist * 0.75));

    this.parts.root.position.copy(shoulder).sub(this.rest.get('upperArm_R') as THREE.Vector3);
    this.bone('upperArm_R').quaternion.copy(upper);
    this.bone('foreArm_R').quaternion.copy(upper).invert().multiply(foreTurn);
    this.bone('foreArmTwist_R').quaternion.copy(foreTurn).invert().multiply(lower);
    this.bone('hand_R').quaternion.copy(lower).invert().multiply(hand);
    for (const [name, relaxed] of GRIPS.relax) {
      // Die Ersatzfigur hat gröbere Hände, ihr fehlen einzelne Finger.
      const q = this.bones.get(name)?.quaternion.copy(relaxed);
      if (!q) continue;
      for (const grip_ of ['pinch', 'open', 'fist'] as const) {
        const share = pose[grip_];
        const wanted = grip_ === 'fist' && this.state.kind === 'cheer' && this.raised?.test(name) ? 'open' : grip_;
        const spread = wanted !== grip_ && this.spread.get(name);
        if (share > 0) q.slerp(spread || (GRIPS[wanted].get(name) as THREE.Quaternion), share);
      }
    }
  }
}

const aimBone = (from: THREE.Vector3, to: THREE.Vector3): THREE.Quaternion =>
  new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());

const twistAngle = (q: THREE.Quaternion, axis: THREE.Vector3): number => {
  const angle = 2 * Math.atan2(q.x * axis.x + q.y * axis.y + q.z * axis.z, q.w);
  return THREE.MathUtils.euclideanModulo(angle + Math.PI, Math.PI * 2) - Math.PI;
};
