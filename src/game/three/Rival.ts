import * as THREE from 'three';
import type { CharacterLibrary } from '../characters/CharacterLibrary';
import type { CharacterView, FigureSpec } from '../characters/types';
import type { Vec3 } from '../throw/flightPath';
import type { DartView } from './dartFactory';
import { GRIP_Z } from './dartShape';
import { RIVAL_Z, type Subject } from './shots';
import { BULL_WORLD } from './units';

const PORTRAIT_DISTANCE = 1;
export const PORTRAIT_HALF_M = 0.27;
/** Auf dem Foto sind auch die Hände zu sehen. */
export const PHOTO_HALF_M = 0.37;

/** Eine Figur an der Wurflinie: der Gegner, der Gast oder man selbst. Fehlt das Modell, steht dort die Ersatzfigur. */
export class Rival {
  readonly group = new THREE.Group();
  view: CharacterView | null = null;
  private readonly portraitCamera = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(PORTRAIT_HALF_M / PORTRAIT_DISTANCE)), 1, 0.3, 6);
  private readonly face = new THREE.Vector3();
  private head: THREE.Object3D | null = null;
  private dart: DartView | null = null;
  private wanted: string | null = null;
  private request = 0;
  private loading: Promise<void> = Promise.resolve();

  private x = 0;
  /** Drehung gegenüber der Scheibe und wohin sie gerade geht. */
  private facing = { now: 0, wanted: 0 };

  /** Eine Lampe reicht für alle, die dort stehen. */
  constructor(
    private readonly library: CharacterLibrary,
    /** Bereitet das Modell für die Grafikkarte vor, bevor es zu sehen ist. */
    private readonly prepare: (root: THREE.Object3D) => Promise<void>,
    /** Die eigene Figur steht nie so nah vor der Kamera wie der Gegner. */
    private readonly size: 'full' | 'self' = 'full'
  ) {
    const lit = size === 'full';
    this.group.position.z = RIVAL_Z;
    this.group.rotation.y = Math.PI;
    if (!lit) return;
    // Licht aus Richtung der Scheibe. Die übrigen Lampen stehen im Rücken des Spielers.
    const lamp = new THREE.SpotLight('#ffe2bd', 9, 5, 0.62, 0.7, 1.6);
    lamp.position.set(0.7, 1.15, 2.2);
    lamp.target.position.set(0, 1.2, 0);
    this.group.add(lamp, lamp.target);
  }

  get subject(): Subject {
    const spec = this.view?.spec;
    return { heightM: spec?.height ?? 1.75, side: spec?.hand === 'left' ? -1 : 1 };
  }

  /** `null` schickt den Gegner weg. Eine überholte Anfrage ändert nichts mehr. */
  load(spec: FigureSpec | null): Promise<void> {
    // Dieselbe Figur in anderen Farben ist ein anderer Gegner.
    const key = spec && JSON.stringify([spec.id, spec.palette, spec.hand, spec.band, spec.medals, spec.posture]);
    // Lädt sie noch, wartet auch der zweite, der sie haben will.
    if (key !== this.wanted || this.view?.isFallback) this.loading = this.change(spec, key);
    return this.loading;
  }

  private async change(spec: FigureSpec | null, key: string | null): Promise<void> {
    // Der Ersatz bleibt stehen, bis die echte Figur da ist.
    const isRetry = key === this.wanted;
    this.wanted = key;
    // Der Avatar wechselt nur Farben, Armband, Orden und Haltung, dafür muss er nicht von der Bühne.
    if (spec?.parts && this.view?.spec.id === spec.id && this.view.spec.hand === spec.hand && !this.view.isFallback) return this.view.dress(spec);
    this.request += 1;
    const { request } = this;
    if (!isRetry) this.clear();
    if (!spec) return void this.library.trim();
    const view = await this.library.create(spec, {}, this.size);
    if (request === this.request) await this.prepare(view.root);
    // Dieselbe Figur kann zweimal angefragt sein, deshalb zählt die Anfrage und nicht der Name.
    if (request !== this.request || (isRetry && view.isFallback)) return view.dispose();
    if (isRetry) this.clear();
    this.view = view;
    this.head = view.root.getObjectByName('head') ?? null;
    this.group.add(view.root);
    this.placeAt(this.x);
    this.watch(null);
    void this.library.trim();
  }

  /** Schaut einen Punkt an, ohne Punkt die Scheibe. */
  watch(point: Vec3 | null): void {
    const { x, y, z } = point ?? BULL_WORLD;
    this.view?.lookAt(new THREE.Vector3(x, y, z));
  }

  /** Steht er hinter der Kamera, muss er nicht gezeichnet werden. Sein Licht bleibt an, sonst wechseln alle Materialien ihr Programm. */
  setShown(on: boolean): void {
    if (this.view) this.view.root.visible = on;
  }

  /** Seitlicher Platz an der Linie. Die Gruppe schaut zur Scheibe, deshalb ist ihre Seite umgekehrt. */
  placeAt(x: number): void {
    this.x = x;
    this.turnTo(0, 0);
    if (this.view) this.view.root.position.x = -x;
  }

  /** Dreht sich, positiv nach rechts aus Sicht der Kamera. Mit `from` beginnt die Drehung dort. */
  turnTo(angle: number, from = this.facing.now): void {
    this.facing = { now: from, wanted: angle };
    if (this.view) this.view.root.rotation.y = from;
  }

  hold(dart: DartView | null): void {
    this.dart?.release();
    this.dart = null;
    if (!dart) return;
    if (!this.view) return dart.release();
    this.dart = dart;
    dart.root.position.set(0, 0, -GRIP_Z);
    dart.root.quaternion.identity();
    this.view.dartSocket.add(dart.root);
  }

  /** Wo die Spitze gerade ist. Ohne Figur kommt der Dart aus Schulterhöhe. */
  tip(): Vec3 {
    if (!this.view) return { x: 0.2, y: 1.7, z: RIVAL_Z - 0.4 };
    const { x, y, z } = this.view.dartSocket.localToWorld(new THREE.Vector3(0, 0, -GRIP_Z));
    return { x, y, z };
  }

  update(dtMs: number): void {
    if (this.view && this.facing.now !== this.facing.wanted) {
      this.facing.now = THREE.MathUtils.damp(this.facing.now, this.facing.wanted, 9, dtMs / 1000);
      this.view.root.rotation.y = this.facing.now;
    }
    this.view?.update(dtMs);
  }

  /** Kamera vor dem Gesicht. Sie folgt dem Kopf mit etwas Trägheit. */
  aimPortrait(wide = false): THREE.PerspectiveCamera | null {
    if (!this.head) return null;
    this.portraitCamera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan((wide ? PHOTO_HALF_M : PORTRAIT_HALF_M) / PORTRAIT_DISTANCE));
    this.portraitCamera.updateProjectionMatrix();
    const at = this.head.getWorldPosition(new THREE.Vector3());
    at.y += 0.14;
    if (this.face.lengthSq() === 0) this.face.copy(at);
    this.face.lerp(at, 0.35);
    const { side } = this.subject;
    this.portraitCamera.position.set(this.face.x - side * 0.4 * PORTRAIT_DISTANCE, this.face.y + 0.04, this.face.z - 0.92 * PORTRAIT_DISTANCE);
    this.portraitCamera.lookAt(this.face.x, this.face.y - (wide ? PHOTO_HALF_M - PORTRAIT_HALF_M : 0), this.face.z);
    return this.portraitCamera;
  }

  private clear(): void {
    this.hold(null);
    this.view?.dispose();
    this.view = null;
    this.head = null;
    this.face.set(0, 0, 0);
  }
}
