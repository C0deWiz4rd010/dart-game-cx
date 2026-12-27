import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Spot } from '../bar/floor';
import { POSES, type Place } from '../bar/guests';
import type { FigureId } from '../characters/figures';
import { UPRIGHT } from '../characters/posture';
import { glassHold } from '../characters/reach';
import type { CharacterView } from '../characters/types';

/** Pause zwischen zwei Schlucken. */
const PAUSE_MS = [7000, 16000] as const;
/** So lange greift er zum Tisch, bis das Glas steht oder wieder in der Hand ist. */
const TABLE_MS = 420;
/** Halbe Höhe des Glases, dort fasst er es an. */
const GRASP_M = 0.12;
/** So viel vom Sitzpolster gibt nach. */
const SINK_M = 0.015;

/** Ein volles Glas, Boden bei y = 0. */
const createGlass = (): THREE.Mesh => {
  const part = (points: [number, number][], color: string): THREE.BufferGeometry => {
    const geometry = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 12);
    const { r, g, b } = new THREE.Color(color);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: geometry.getAttribute('position').count }, () => [r, g, b]).flat(), 3));
    return geometry;
  };
  const geometry = mergeGeometries([part([[0, 0], [0.032, 0], [0.042, 0.152]], '#d98a1e'), part([[0.042, 0.152], [0.045, 0.178], [0.036, 0.189], [0, 0.19]], '#fff3dc')]);
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: '#5a3000', emissiveIntensity: 0.35 }));
};

/** Tiefster Punkt unter dem Becken, gemessen an der fertigen Haltung. Nur so sitzt jede Figur auf und nicht im Polster. */
export const seatOf = (root: THREE.Object3D): number => {
  root.updateMatrixWorld(true);
  const hips = root.getObjectByName('hips');
  if (!hips) return 0;
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const at = hips.getWorldPosition(new THREE.Vector3()).applyMatrix4(inverse);
  const v = new THREE.Vector3();
  let low = at.y;
  root.traverse((node) => {
    if (!(node instanceof THREE.SkinnedMesh)) return;
    const { count } = node.geometry.getAttribute('position');
    for (let i = 0; i < count; i += 1) {
      node.getVertexPosition(i, v).applyMatrix4(node.matrixWorld).applyMatrix4(inverse);
      if (Math.abs(v.x) < 0.14 && v.z > at.z - 0.13 && v.z < at.z + 0.1 && v.y > at.y - 0.3) low = Math.min(low, v.y);
    }
  });
  return low;
};

/** Ein Gast auf seinem Platz: Haltung, Glas, ab und zu ein Schluck, ein Gruß. */
export class Guest {
  /** Zeit, die noch nicht in der Bewegung steckt. */
  owedMs = 0;
  /** Wo er gerade steht. Beim Herausfordern verlässt er seinen Platz. */
  at: Spot;
  /** Wen er im Gespräch ansieht. */
  focus: THREE.Vector3 | null = null;
  /** Nicht an seinem Platz. */
  private away = false;
  /** Greift gerade nach dem Tisch. */
  private handling: { ms: number; run: () => void } | null = null;
  private readonly glass: THREE.Mesh | null;
  private hand: THREE.Object3D | null = null;
  private pauseMs: number;

  constructor(readonly id: FigureId, readonly place: Place, readonly view: CharacterView, readonly shadow: THREE.Object3D, private readonly random: () => number) {
    const pose = POSES[place.pose];
    this.at = { x: place.x, z: place.z };
    view.play(pose.rest, { fadeMs: 0 });
    // Sonst atmen alle im Gleichschritt.
    view.update(random() * 3000);
    view.root.position.set(0, 0, 0);
    const y = place.seat === undefined ? (place.up ?? 0) : place.seat - SINK_M - seatOf(view.root);
    view.root.position.set(place.x, y, place.z);
    view.root.rotation.y = place.heading;
    shadow.position.set(place.x, 0.008, place.z);
    shadow.visible = !place.up;
    this.glass = pose.glass ? this.hold(pose.glass) : null;
    this.pauseMs = this.nextPause();
  }

  /** Augenhöhe, damit man sich beim Reden ansieht. */
  get headY(): number {
    return this.view.root.position.y + this.view.spec.height * 0.86;
  }

  tick(dtMs: number, busy: boolean): void {
    if (this.handling && (this.handling.ms -= dtMs) <= 0) {
      const { run } = this.handling;
      this.handling = null;
      run();
    }
    const { now } = POSES[this.place.pose];
    this.pauseMs -= dtMs;
    if (this.pauseMs > 0 || !now || busy) return;
    this.view.play(now);
    this.pauseMs = this.nextPause();
  }

  get hasGlass(): boolean {
    return this.glass !== null;
  }

  /** Stellt gerade sein Glas ab. So lange geht er nicht los. */
  get isHandling(): boolean {
    return this.handling !== null;
  }

  /** Verlässt seinen Platz. Liefert, ob er das Glas in der Hand behält. */
  leave(keepsGlass: boolean): boolean {
    const { glass } = this;
    const { table } = this.place;
    if (!glass) return false;
    // Wer schon mit dem Glas unterwegs ist, kommt an seinen Tisch nicht heran.
    if (keepsGlass || !table || this.away) return glass.parent === this.hand;
    if (glass.parent !== this.hand) return false;
    this.reachTable(() => {
      this.view.root.parent?.add(glass);
      glass.position.set(table.x, table.y, table.z);
      glass.rotation.set(0, 0, 0);
      this.view.reach(null);
    });
    return false;
  }

  /** Trägt das Glas beim Gehen vor sich her, damit es nicht überschwappt. */
  carry(on: boolean): void {
    const { height } = this.view.spec;
    this.view.reach(on ? { side: 'R', touch: 'glass', of: 'body', at: new THREE.Vector3(-0.17, height * 0.63, 0.31), along: new THREE.Vector3(0.25, 0, 1), thumb: new THREE.Vector3(0, 1, 0), curl: 0.6 } : null);
  }

  private reachTable(run: () => void): void {
    const { table } = this.place;
    if (!table) return;
    const at = new THREE.Vector3(table.x, table.y + GRASP_M, table.z);
    this.view.reach({ side: 'R', touch: 'glass', of: 'world', at, along: new THREE.Vector3(table.x - this.at.x, 0, table.z - this.at.z), thumb: new THREE.Vector3(0, 1, 0), curl: 0.6 });
    this.handling = { ms: TABLE_MS, run };
  }

  get isStanding(): boolean {
    return this.place.pose === 'hold' || this.place.pose === 'lean';
  }

  /** Ein Schluck außer der Reihe, etwa beim Anstoßen. */
  sip(): void {
    const { now } = POSES[this.place.pose];
    if (now) this.view.play(now);
    this.pauseMs = this.nextPause();
  }

  say(ms: number): void {
    this.view.talk(Math.min(ms, 2200));
  }

  /** Zurück auf den eigenen Platz. Nur für Gäste, die stehen. */
  settle(): void {
    this.moveTo({ x: this.place.x, z: this.place.z }, this.place.heading);
    this.away = false;
    this.handling = null;
    this.view.reach(null);
    this.view.lean(UPRIGHT);
    this.view.play(POSES[this.place.pose].rest);
    const { glass, hand } = this;
    if (glass && glass.parent !== hand) {
      this.reachTable(() => {
        this.inHand(glass);
        this.view.reach(null);
      });
    }
  }

  /** Steht auf freiem Boden. */
  moveTo(at: Spot, heading: number): void {
    this.at = at;
    this.away = true;
    this.view.root.position.set(at.x, 0, at.z);
    this.view.root.rotation.y = heading;
    this.shadow.position.set(at.x, 0.008, at.z);
  }

  greet(): void {
    const { greet } = POSES[this.place.pose];
    // Winken und Nicken enden in der Haltung am Platz.
    if (this.away) this.view.play('good');
    else if (greet) this.view.play(greet);
    this.pauseMs = this.nextPause();
    this.view.setExpression('smile', 2600);
    this.view.talk(1100);
  }

  dispose(): void {
    if (this.glass) {
      this.glass.geometry.dispose();
      (this.glass.material as THREE.Material).dispose();
      this.glass.removeFromParent();
    }
    this.view.dispose();
    this.shadow.removeFromParent();
  }

  private nextPause(): number {
    return PAUSE_MS[0] + this.random() * (PAUSE_MS[1] - PAUSE_MS[0]);
  }

  private hold(side: 'R' | 'L'): THREE.Mesh | null {
    this.hand = this.view.root.getObjectByName(`hand_${side}`) ?? null;
    return this.hand && this.inHand(createGlass(), side);
  }

  private inHand(glass: THREE.Mesh, side: 'R' | 'L' = 'R'): THREE.Mesh {
    glass.position.copy(glassHold(side, this.view.spec.handScale)).add(new THREE.Vector3(0, 0, -0.075));
    glass.rotation.set(Math.PI / 2, 0, 0);
    this.hand?.add(glass);
    return glass;
  }
}
