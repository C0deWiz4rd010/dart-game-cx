import * as THREE from 'three';
import { RIVAL_Z } from './shots';

const COLOURS = ['#dcae5c', '#6fe3c0', '#d8433b', '#f3efe6', '#4fa8ff', '#a06bff'];
const COUNT = 220;
const FALL_MS = 0.95;

/** Papierschnipsel über dem Sieger, ein einziger Zeichenaufruf. Sie fallen einmal und bleiben dann liegen. */
export class Confetti {
  readonly object: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly place = new THREE.Object3D();
  private readonly bits = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, z: 0, phase: 0, spin: 0, speed: 1 }));
  private timeS = 0;
  private falling = false;

  constructor() {
    this.object = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.026, 0.017), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), COUNT);
    this.object.frustumCulled = false;
    this.object.visible = false;
    const colour = new THREE.Color();
    for (let i = 0; i < COUNT; i += 1) this.object.setColorAt(i, colour.set(COLOURS[i % COLOURS.length]));
  }

  start(share = 1): void {
    this.object.count = Math.round(COUNT * share);
    this.timeS = 0;
    this.falling = this.object.visible = true;
    for (const bit of this.bits) {
      bit.x = (Math.random() - 0.5) * 3.6;
      bit.y = 2.3 + Math.random() * 3.2;
      bit.z = RIVAL_Z - 1.3 + Math.random() * 2.6;
      bit.phase = Math.random() * Math.PI * 2;
      bit.spin = 3 + Math.random() * 6;
      bit.speed = FALL_MS * (0.75 + Math.random() * 0.5);
    }
    this.update(0);
  }

  stop(): void {
    this.falling = this.object.visible = false;
  }

  update(dtMs: number): void {
    if (!this.falling) return;
    this.timeS += dtMs / 1000;
    let moving = false;
    for (let i = 0; i < this.object.count; i += 1) {
      const { x, y, z, phase, spin, speed } = this.bits[i];
      const height = y - speed * this.timeS;
      const lying = height <= 0.012;
      moving ||= !lying;
      // Am Boden zählt die Zeit bis zum Aufkommen, sonst rutschte der Schnipsel weiter.
      const t = lying ? (y - 0.012) / speed : this.timeS;
      this.place.position.set(x + Math.sin(t * 1.7 + phase) * 0.12, Math.max(height, 0.012), z + Math.cos(t * 1.3 + phase) * 0.08);
      this.place.rotation.set(lying ? Math.PI / 2 : t * spin + phase, 0, lying ? phase : t * spin * 0.6);
      this.place.updateMatrix();
      this.object.setMatrixAt(i, this.place.matrix);
    }
    this.object.instanceMatrix.needsUpdate = true;
    this.falling = moving;
  }
}
