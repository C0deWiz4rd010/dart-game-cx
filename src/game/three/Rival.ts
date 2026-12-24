import * as THREE from 'three';
import { CharacterLibrary } from '../characters/CharacterLibrary';
import type { CharacterView, FigureSpec } from '../characters/types';
import type { Vec3 } from '../throw/flightPath';
import type { DartView } from './dartFactory';
import { GRIP_Z } from './dartShape';
import { RIVAL_Z, type Subject } from './shots';
import { BULL_WORLD } from './units';

const PORTRAIT_DISTANCE = 1;
const PORTRAIT_HALF_M = 0.2;

/** Der Gegner an der Wurflinie. Fehlt sein Modell, steht dort die Ersatzfigur. */
export class Rival {
  readonly group = new THREE.Group();
  view: CharacterView | null = null;
  private readonly library = new CharacterLibrary();
  private readonly portraitCamera = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(PORTRAIT_HALF_M / PORTRAIT_DISTANCE)), 1, 0.3, 6);
  private readonly face = new THREE.Vector3();
  private head: THREE.Object3D | null = null;
  private dart: DartView | null = null;
  private wanted: string | null = null;
  private request = 0;

  constructor() {
    this.group.position.z = RIVAL_Z;
    this.group.rotation.y = Math.PI;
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
  async load(spec: FigureSpec | null): Promise<void> {
    // Dieselbe Figur in anderen Farben ist ein anderer Gegner.
    const key = spec && JSON.stringify([spec.id, spec.palette]);
    if (key === this.wanted) return;
    this.wanted = key;
    this.request += 1;
    const { request } = this;
    this.clear();
    if (!spec) return void this.library.trim();
    const view = await this.library.create(spec);
    // Dieselbe Figur kann zweimal angefragt sein, deshalb zählt die Anfrage und nicht der Name.
    if (request !== this.request) return view.dispose();
    this.view = view;
    this.head = view.root.getObjectByName('head') ?? null;
    this.group.add(view.root);
    view.lookAt(new THREE.Vector3(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z));
    void this.library.trim();
  }

  /** Steht er hinter der Kamera, muss er nicht gezeichnet werden. Sein Licht bleibt an, sonst wechseln alle Materialien ihr Programm. */
  setShown(on: boolean): void {
    if (this.view) this.view.root.visible = on;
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
    this.view?.update(dtMs);
  }

  /** Kamera vor dem Gesicht. Sie folgt dem Kopf mit etwas Trägheit. */
  aimPortrait(): THREE.PerspectiveCamera | null {
    if (!this.head) return null;
    const at = this.head.getWorldPosition(new THREE.Vector3());
    at.y += 0.11;
    if (this.face.lengthSq() === 0) this.face.copy(at);
    this.face.lerp(at, 0.35);
    const { side } = this.subject;
    this.portraitCamera.position.set(this.face.x - side * 0.4 * PORTRAIT_DISTANCE, this.face.y + 0.04, this.face.z - 0.92 * PORTRAIT_DISTANCE);
    this.portraitCamera.lookAt(this.face);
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
