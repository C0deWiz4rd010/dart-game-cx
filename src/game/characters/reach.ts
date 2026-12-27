import * as THREE from 'three';
import grips from './grips.json';

export type Side = 'R' | 'L';

/** Womit die Hand den Punkt berührt: die Fingerknöchel, ein Glas in der Hand oder die Innenseite der Finger. */
export type Touch = 'knuckles' | 'glass' | 'palm';

/** Ein Arm verlässt den laufenden Clip und greift nach einem Punkt. */
export interface Reach {
  side: Side;
  touch: Touch;
  /** Wozu die Angaben gehören: zum Raum, zur Figur (sie schaut nach +z) oder zu ihrem Kopf. */
  of: 'world' | 'body' | 'head';
  at: THREE.Vector3;
  /** Richtung der Finger. */
  along: THREE.Vector3;
  /** Richtung des Daumens. Ein Glas steht in diese Richtung. */
  thumb: THREE.Vector3;
  /** 0 offene Hand, 1 Faust. */
  curl: number;
  /** Diese Finger bleiben auch in der Faust gestreckt. */
  raised?: RegExp;
}

/** Arm und Finger lösen sich weich vom Clip und gleiten von Punkt zu Punkt. */
const EASE_MS = 75;
/** Ganz gestreckt sähe der Ellbogen nach einer Latte aus. */
const LONGEST = 0.985;
const FORWARD = new THREE.Vector3(0, 0, 1);

/** So hält eine Hand ein Glas, gemessen vom Handgelenk. Dieselben Abstände wie `grip` in tools/characters/clips.py. */
export const glassHold = (side: Side, size: number): THREE.Vector3 => alongOf(side).multiplyScalar(0.082 * size).add(palmOf(side).multiplyScalar(0.034 * size + 0.03));

/** Alle Knochen ruhen ungedreht: Der Arm hängt schräg nach außen, der Daumen zeigt nach vorn. */
const alongOf = (side: Side): THREE.Vector3 => new THREE.Vector3(side === 'R' ? -1 : 1, -1, 0).normalize();
const palmOf = (side: Side): THREE.Vector3 => new THREE.Vector3(side === 'R' ? 1 : -1, -1, 0).normalize();

const touchOf = (touch: Touch, side: Side, size: number): THREE.Vector3 => {
  if (touch === 'glass') return glassHold(side, size).addScaledVector(FORWARD, 0.045);
  if (touch === 'knuckles') return alongOf(side).multiplyScalar(0.105 * size);
  return alongOf(side).multiplyScalar(0.1 * size).add(palmOf(side).multiplyScalar(0.03 * size));
};

const GRIPS: Record<'relax' | 'fist', Record<string, number[]>> = grips;
/** Die Faust im Griff der Wurfhand ist locker. Ganz geschlossen krümmen sich die Finger um so viel mehr. */
const CLOSED = 1.4;

/** Beide Seiten des Skeletts sind gespiegelt gleich. */
const gripOf = (kind: keyof typeof GRIPS, name: string, side: Side): THREE.Quaternion => {
  const [a, b, c, d] = GRIPS[kind][name];
  const half = Math.acos(Math.min(d, 1));
  const more = kind === 'fist' ? CLOSED : 1;
  const k = half < 0.001 ? 1 : Math.sin(half * more) / Math.sin(half);
  const [x, y, z, w] = [a * k, b * k, c * k, Math.cos(half * more)];
  return side === 'R' ? new THREE.Quaternion(x, y, z, w) : new THREE.Quaternion(x, -y, -z, w);
};

const axes = new THREE.Matrix4();
/** Dreht zwei Richtungen der Ruhelage auf zwei gewünschte. Die zweite gibt nach, wenn sie nicht senkrecht steht. */
const turnTo = (along: THREE.Vector3, thumb: THREE.Vector3): THREE.Quaternion => {
  const x = along.clone().normalize();
  const z = new THREE.Vector3().crossVectors(x, thumb).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(axes.makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
};

/** Drehung der Hand, damit Finger und Daumen in diese Richtungen zeigen. */
export const handTurn = (side: Side, along: THREE.Vector3, thumb: THREE.Vector3): THREE.Quaternion => turnTo(along, thumb).multiply(turnTo(alongOf(side), FORWARD).invert());

const aim = (from: THREE.Vector3, to: THREE.Vector3): THREE.Quaternion => new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());

const twistOf = (q: THREE.Quaternion, axis: THREE.Vector3): number => {
  const angle = 2 * Math.atan2(q.x * axis.x + q.y * axis.y + q.z * axis.z, q.w);
  return THREE.MathUtils.euclideanModulo(angle + Math.PI, Math.PI * 2) - Math.PI;
};

interface Arm {
  upper: THREE.Object3D;
  fore: THREE.Object3D;
  twist: THREE.Object3D;
  hand: THREE.Object3D;
  fingers: { bone: THREE.Object3D; relax: THREE.Quaternion; fist: THREE.Quaternion; straight: THREE.Quaternion }[];
  /** Länge und Ruhelage von Oberarm und Unterarm. */
  upperRest: THREE.Vector3;
  foreRest: THREE.Vector3;
}

/**
 * Lässt eine Figur nach etwas greifen, ohne dass es dafür einen eigenen Clip gibt.
 * Gerechnet wird im Modell, nicht im Raum: Linkshänder sind gespiegelt, und eine Spiegelung lässt sich nicht als Drehung schreiben.
 */
export class Reacher {
  private wanted: Reach | null = null;
  private last: Reach | null = null;
  private arm: Arm | null = null;
  private share = 0;
  private readonly at = new THREE.Vector3();

  /** `keep` meldet ein Gelenk an, das nach dem Bild zurückgestellt werden muss. */
  constructor(private readonly model: THREE.Object3D, private readonly size: number, private readonly keep: (bone: THREE.Object3D) => void) {}

  get isBusy(): boolean {
    return this.wanted !== null || this.share > 0.001;
  }

  /** `now` springt sofort hin, etwa nach einem Kameraschnitt. */
  set(reach: Reach | null, now = false): void {
    const isOther = reach !== null && (this.last?.side !== reach.side || this.last.of !== reach.of || this.share < 0.05);
    this.wanted = reach;
    if (reach) {
      if (isOther) this.share = 0;
      this.last = reach;
      this.arm = this.armOf(reach.side);
      if (isOther || now) this.at.copy(reach.at);
    }
    if (now) this.share = reach ? 1 : 0;
  }

  /** Nach allen anderen Zusätzen, denn Rücken und Schulter verschieben die Hand. */
  update(dtMs: number): void {
    const { last, arm } = this;
    const k = 1 - Math.exp(-dtMs / EASE_MS);
    this.share += ((this.wanted ? 1 : 0) - this.share) * k;
    if (!last || !arm || this.share < 0.001) return;
    this.at.lerp(last.at, k);
    const { side, touch } = last;
    const shoulder = this.placeOf(arm.upper);
    const { at, along, thumb } = this.inModel(last);
    const hand = handTurn(side, along, thumb);
    const line = at.sub(touchOf(touch, side, this.size).applyQuaternion(hand)).sub(shoulder);
    const [upperLength, foreLength] = [arm.upperRest.length(), arm.foreRest.length()];
    const distance = Math.min(line.length(), (upperLength + foreLength) * LONGEST);
    line.normalize();
    const wrist = line.clone().multiplyScalar(distance);
    // Am Kopf zeigt der Ellbogen nach außen, sonst ginge der Unterarm durch den Hals.
    const pole = last.of === 'head' ? new THREE.Vector3(side === 'R' ? -1 : 1, -0.1, 0.35) : new THREE.Vector3(side === 'R' ? -0.55 : 0.55, -1, -0.35);
    pole.addScaledVector(line, -pole.dot(line)).normalize();
    const cos = THREE.MathUtils.clamp((upperLength ** 2 + distance ** 2 - foreLength ** 2) / (2 * upperLength * distance), -1, 1);
    const elbow = line.multiplyScalar(upperLength * cos).addScaledVector(pole, upperLength * Math.sqrt(1 - cos * cos));

    const parent = this.turnOf(arm.upper.parent);
    const upper = aim(arm.upperRest, elbow);
    const axis = arm.foreRest.clone().normalize();
    const fore = aim(axis, wrist.sub(elbow));
    // Die Drehung der Hand verteilt sich über den Unterarm, sonst schnürt das Handgelenk ein.
    const twist = twistOf(fore.clone().invert().multiply(hand), axis);
    const turned = (part: number): THREE.Quaternion => fore.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, twist * part));
    const [first, second] = [turned(0.35), turned(0.75)];
    arm.upper.quaternion.slerp(parent.invert().multiply(upper), this.share);
    arm.fore.quaternion.slerp(upper.invert().multiply(first), this.share);
    arm.twist.quaternion.slerp(first.invert().multiply(second), this.share);
    arm.hand.quaternion.slerp(second.invert().multiply(hand), this.share);
    for (const { bone, relax, fist, straight } of arm.fingers) bone.quaternion.slerp(last.raised?.test(bone.name) ? straight : finger.copy(relax).slerp(fist, last.curl), this.share);
  }

  private inModel({ of, along, thumb }: Reach): Pick<Reach, 'at' | 'along' | 'thumb'> {
    const at = this.at.clone();
    if (of === 'world') {
      const toModel = new THREE.Matrix4().copy(this.model.matrixWorld).invert();
      return { at: at.applyMatrix4(toModel), along: along.clone().transformDirection(toModel), thumb: thumb.clone().transformDirection(toModel) };
    }
    const head = of === 'head' ? this.model.getObjectByName('head') : undefined;
    if (!head) return { at, along, thumb };
    const turn = this.turnOf(head);
    return { at: at.applyQuaternion(turn).add(this.placeOf(head)), along: along.clone().applyQuaternion(turn), thumb: thumb.clone().applyQuaternion(turn) };
  }

  private placeOf(bone: THREE.Object3D): THREE.Vector3 {
    bone.updateWorldMatrix(true, false);
    return this.model.worldToLocal(new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld));
  }

  private turnOf(bone: THREE.Object3D | null): THREE.Quaternion {
    const turn = new THREE.Quaternion();
    for (let node = bone; node && node !== this.model; node = node.parent) turn.premultiply(node.quaternion);
    return turn;
  }

  private armOf(side: Side): Arm | null {
    const [upper, fore, twist, hand] = ['upperArm', 'foreArm', 'foreArmTwist', 'hand'].map((name) => this.model.getObjectByName(`${name}_${side}`));
    // Die Ersatzfigur hat nicht alle Gelenke, sie greift dann nicht.
    if (!upper || !fore || !twist || !hand) return null;
    const fingers = Object.keys(GRIPS.fist).flatMap((name) => {
      // Ring- und kleiner Finger teilen sich an ganzen Figuren ein Gelenk.
      const bone = this.model.getObjectByName(name.replace(/^ring_/, 'ringPinky_').replace(/R$/, side));
      return bone ? [{ bone, relax: gripOf('relax', name, side), fist: gripOf('fist', name, side), straight: STRAIGHT }] : [];
    });
    const thumb = fingers.filter(({ bone }) => bone.name.startsWith('thumb'));
    const bones = thumb.map(({ bone }) => bone);
    const [folded, spread] = [thumbTurns(bones, side, THUMB), thumbOut(bones, side)];
    thumb.forEach((entry, i) => {
      entry.fist.copy(folded[i]);
      entry.straight = spread[i];
    });
    [upper, fore, twist, hand, ...fingers.map(({ bone }) => bone)].forEach(this.keep);
    return { upper, fore, twist, hand, fingers, upperRest: fore.position.clone(), foreRest: twist.position.clone().add(hand.position) };
  }
}

const finger = new THREE.Quaternion();
/** In der Ruhelage der Knochen ist jeder Finger gerade. */
const STRAIGHT = new THREE.Quaternion();

/** Richtung der drei Daumenglieder in der Faust, zerlegt nach Fingern, Daumenseite und Handfläche. Er liegt quer vor den Fingern. */
const THUMB = [[0.75, 0.5, 0.5], [0.55, -0.15, 0.75], [0.2, -0.8, 0.5]] as const;

/** Abgespreizt, wie bei „Daumen hoch“. */
const THUMB_OUT = [[0.35, 1, 0.1], [0.05, 1, 0], [-0.1, 1, 0]] as const;

const thumbTurns = (thumb: readonly THREE.Object3D[], side: Side, way: typeof THUMB | typeof THUMB_OUT): THREE.Quaternion[] => {
  const before = new THREE.Quaternion();
  return thumb.map((bone, i) => {
    const next = thumb[i + 1]?.position ?? bone.position;
    const [a, z, p] = way[i];
    const turned = aim(next, alongOf(side).multiplyScalar(a).addScaledVector(FORWARD, z).add(palmOf(side).multiplyScalar(p)));
    const own = before.invert().multiply(turned).clone();
    before.copy(turned);
    return own;
  });
};
export const thumbOut = (thumb: readonly THREE.Object3D[], side: Side): THREE.Quaternion[] => thumbTurns(thumb, side, THUMB_OUT);
