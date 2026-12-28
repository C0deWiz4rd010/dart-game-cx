import * as THREE from 'three';

/** Haltung des Katers. Rumpf und Pfoten sind Vorgaben, die Beine rechnet `CatRig` dazu. Winkel in Grad, nach vorn unten ist positiv. */
export interface CatPose {
  /** Höhe und Verschiebung des Beckens in Metern. */
  y: number;
  z: number;
  hips: number;
  back: number;
  chest: number;
  neck: number;
  head: number;
  /** Seitwärts geneigter Kopf und ganzer Rumpf. */
  tilt: number;
  roll: number;
  /** Pfoten vorn und hinten: Abstand zur Ruhelage nach vorn und nach außen, dazu Höhe. */
  arm: readonly [z: number, x: number, y: number];
  leg: readonly [z: number, x: number, y: number];
  /** Schwanz: hoch am Ansatz, Rolle je Glied, zur Seite je Glied. */
  tail: number;
  curl: number;
  side: number;
  /** Offene Augen, 0 bis 1. */
  eyes: number;
}

const STAND: CatPose = { y: 0.215, z: 0, hips: 0, back: 0, chest: 0, neck: 0, head: 0, tilt: 0, roll: 0, arm: [0, 0, 0], leg: [0, 0, 0], tail: 58, curl: 7, side: 3, eyes: 1 };
/** Alle Haltungen. `schlaeft` ist der Brotlaib: Pfoten untergeschlagen, Schwanz herum, Kopf unten. */
export const CAT_POSES = {
  steht: STAND,
  sitzt: { ...STAND, y: 0.104, z: 0.03, hips: -42, back: -14, chest: 6, neck: 26, head: 22, arm: [-0.055, -0.012, 0], leg: [0.075, 0.022, 0], tail: 27, curl: 5, side: 27 },
  liegt: { ...STAND, y: 0.108, hips: -2, back: 0, chest: -2, neck: -12, head: 12, arm: [0.115, -0.012, 0], leg: [0.06, 0.03, 0], tail: -26, curl: 6, side: 26, eyes: 0.72 },
  schlaeft: { ...STAND, y: 0.098, hips: 0, back: 5, chest: 6, neck: 24, head: -8, tilt: 9, arm: [0.03, -0.026, 0.004], leg: [0.02, -0.004, 0], tail: -26, curl: 6, side: 33, eyes: 0 },
  streckt: { ...STAND, y: 0.232, hips: 24, back: 6, chest: -12, neck: -26, head: -6, arm: [0.15, 0.01, 0], leg: [-0.02, 0, 0], tail: 84, curl: 9, eyes: 0 },
  schmust: { ...STAND, y: 0.219, hips: 4, back: -8, chest: -4, neck: -8, head: -14, tilt: 22, tail: 86, curl: -5, eyes: 0.12 },
  duckt: { ...STAND, y: 0.15, hips: -10, back: -4, chest: 2, neck: -10, head: 8, leg: [0.03, 0.01, 0], tail: -8, curl: 3 }
} as const satisfies Record<string, CatPose>;
export type CatPoseId = keyof typeof CAT_POSES;

const rad = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;
const mix3 = (a: readonly [number, number, number], b: readonly [number, number, number], t: number): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const mixPose = (a: CatPose, b: CatPose, t: number): CatPose => {
  const out = { ...a };
  for (const key of ['y', 'z', 'hips', 'back', 'chest', 'neck', 'head', 'tilt', 'roll', 'tail', 'curl', 'side', 'eyes'] as const) out[key] = lerp(a[key], b[key], t);
  return { ...out, arm: mix3(a.arm, b.arm, t), leg: mix3(a.leg, b.leg, t) };
};

const LIMBS = [
  { upper: 'arm_L', lower: 'unterarm_L', foot: 'pfote_L', front: true, sign: 1, phase: 0 },
  { upper: 'arm_R', lower: 'unterarm_R', foot: 'pfote_R', front: true, sign: -1, phase: 0.5 },
  { upper: 'bein_L', lower: 'unterbein_L', foot: 'tatze_L', front: false, sign: 1, phase: 0.75 },
  { upper: 'bein_R', lower: 'unterbein_R', foot: 'tatze_R', front: false, sign: -1, phase: 0.25 }
] as const;

/** Halber Schritt und Hub der Pfoten. */
const STRIDE_M = 0.062;
const LIFT_M = 0.034;
const DOWN = new THREE.Vector3(0, -1, 0);
const [goal, dir, bend, knee, v] = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
const [inverse, turn] = [new THREE.Matrix4(), new THREE.Quaternion()];

/** Was sich über die Haltung legt. */
export interface CatMotion {
  /** Fortlaufend, eine Runde ist ein Doppelschritt. `gait` blendet das Gehen ein. */
  step: number;
  gait: number;
  ms: number;
  /** Blick zur Seite und nach oben, im Bogenmaß. */
  yaw: number;
  pitch: number;
  /** Hebt die linke Vorderpfote zum Maul, 0 bis 1. */
  wash: number;
  /** Rekelt sich unter der Hand, 0 bis 1. */
  purr: number;
  calm: boolean;
}

/** Setzt die Knochen. Die Pfoten bleiben dort stehen, wo sie sollen, die Beine folgen ihnen. */
export class CatRig {
  private readonly bones = new Map<string, THREE.Object3D>();
  private readonly rest = new Map<string, THREE.Vector3>();

  constructor(private readonly root: THREE.Object3D) {
    root.updateMatrixWorld(true);
    root.traverse((node) => {
      if (!node.name) return;
      this.bones.set(node.name, node);
      this.rest.set(node.name, root.worldToLocal(node.getWorldPosition(new THREE.Vector3())));
    });
  }

  private bone(name: string): THREE.Object3D {
    const bone = this.bones.get(name);
    if (!bone) throw new Error(`Dem Kater fehlt ${name}`);
    return bone;
  }

  apply(pose: CatPose, motion: CatMotion): void {
    const { step, gait, ms, yaw, pitch, wash, purr, calm } = motion;
    const breath = calm ? 0 : Math.sin(ms / 620) * (1 - gait);
    const sway = Math.sin(step * Math.PI * 2);
    const hips = this.bone('becken');
    const rest = this.rest.get('becken') as THREE.Vector3;
    hips.position.set(rest.x, pose.y + Math.abs(Math.cos(step * Math.PI * 2)) * 0.007 * gait, rest.z + pose.z);
    hips.rotation.set(rad(pose.hips), rad(sway * 5 * gait), rad(pose.roll));
    this.bone('ruecken').rotation.set(rad(pose.back + breath * 0.7 + Math.sin(ms / 240) * 3 * purr), rad(-sway * 5 * gait), 0);
    this.bone('ruecken').scale.setScalar(1 + breath * 0.012);
    this.bone('brust').rotation.set(rad(pose.chest - breath * 0.5), rad(-sway * 4 * gait), 0);
    this.bone('hals').rotation.set(rad(pose.neck + 10 * wash) + pitch * 0.4, rad(sway * 3 * gait) + yaw * 0.45, 0);
    this.bone('kopf').rotation.set(rad(pose.head + (18 + Math.sin(ms / 130) * 9) * wash) + pitch * 0.6, yaw * 0.55, rad(pose.tilt + Math.sin(ms / 420) * 9 * purr - 14 * wash));
    // Lider: ein geschlossenes Auge ist ein schmaler Strich.
    const blink = !calm && ms % 5200 < 130 ? 0.05 : 1;
    for (const eye of ['auge_L', 'auge_R']) this.bone(eye).scale.y = Math.max(0.018, Math.min(pose.eyes, blink) * (1 - 0.9 * Math.max(wash, purr)));
    const twitch = !calm && ms % 7400 < 260 ? Math.sin((ms % 7400) / 41) * 0.22 : 0;
    this.bone('ohr_L').rotation.set(0, twitch, rad(-6 * purr));
    this.bone('ohr_R').rotation.set(0, 0, rad(6 * purr) - twitch * 0.4);
    for (let i = 0; i < 6; i += 1) {
      const wag = calm ? 0 : Math.sin(ms / 900 - i * 0.7) * (2.5 + i) * (pose.eyes > 0 ? 1 : 0.25);
      this.bone(`schwanz${i}`).rotation.set(rad(i === 0 ? pose.tail : pose.curl), rad((i === 0 ? pose.side * 0.6 : pose.side) + wag), 0);
    }
    hips.updateMatrixWorld(true);
    for (const limb of LIMBS) this.place(limb, pose, step, gait, wash);
  }

  /** Zwei Glieder bis zur Pfote, Ellbogen nach hinten, Knie nach vorn. */
  private place({ upper, lower, foot, front, sign, phase }: (typeof LIMBS)[number], pose: CatPose, step: number, gait: number, wash: number): void {
    const at = this.rest.get(foot) as THREE.Vector3;
    const [z, x, y] = front ? pose.arm : pose.leg;
    goal.set(at.x + x * sign, at.y + y, at.z + z);
    if (gait > 0) {
      const t = (((step + phase) % 1) + 1) % 1;
      // Zwei Drittel der Zeit steht die Pfote und wandert unter ihm nach hinten.
      const swing = t > 0.62 ? (t - 0.62) / 0.38 : 0;
      goal.z += gait * STRIDE_M * (swing > 0 ? -Math.cos(swing * Math.PI) : 1 - (2 * t) / 0.62);
      goal.y += gait * LIFT_M * Math.sin(swing * Math.PI);
    }
    const isWashing = wash > 0 && upper === 'arm_L';
    if (isWashing) {
      const head = this.root.worldToLocal(this.bone('kopf').getWorldPosition(v));
      goal.lerp(dir.set(head.x + 0.028, head.y - 0.068, head.z + 0.115), wash);
    }
    const [a, b, c] = [this.bone(upper), this.bone(lower), this.bone(foot)];
    const parent = a.parent as THREE.Object3D;
    inverse.copy(parent.matrixWorld).invert();
    this.root.localToWorld(goal).applyMatrix4(inverse).sub(a.position);
    const [l1, l2] = [b.position.length(), c.position.length()];
    const far = THREE.MathUtils.clamp(goal.length(), Math.abs(l1 - l2) + 0.004, l1 + l2 - 0.0005);
    dir.copy(goal).normalize();
    // Wohin sich das Gelenk beugt, von der Seite des Körpers aus gesehen.
    bend.set(sign * 0.25, 0, front ? -1 : 1);
    bend.addScaledVector(dir, -bend.dot(dir)).normalize();
    const cos = (l1 * l1 + far * far - l2 * l2) / (2 * l1 * far);
    knee.copy(dir).multiplyScalar(cos * l1).addScaledVector(bend, Math.sqrt(Math.max(1 - cos * cos, 0)) * l1);
    a.quaternion.setFromUnitVectors(DOWN, v.copy(knee).normalize());
    b.quaternion.setFromUnitVectors(DOWN, v.copy(dir).multiplyScalar(far).sub(knee).normalize().applyQuaternion(turn.copy(a.quaternion).invert()));
    a.updateMatrixWorld(true);
    // Die Pfote steht flach, egal wie das Bein steht. Beim Putzen zeigt sie nach oben.
    c.quaternion.copy(b.getWorldQuaternion(turn).invert()).multiply(this.root.getWorldQuaternion(new THREE.Quaternion()));
    if (isWashing) c.quaternion.slerp(new THREE.Quaternion(), wash);
  }
}
