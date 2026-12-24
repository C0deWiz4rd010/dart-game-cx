import * as THREE from 'three';
import type { Vec3 } from '../throw/flightPath';

const POOL = 64;
const FAR = 1e4;

/** Fester Vorrat an Funken in einem einzigen Zeichenaufruf. */
export class ImpactParticles {
  readonly object: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly position = new THREE.BufferAttribute(new Float32Array(POOL * 3).fill(FAR), 3);
  private readonly colour = new THREE.BufferAttribute(new Float32Array(POOL * 3), 3);
  private readonly velocity = new Float32Array(POOL * 3);
  private readonly life = new Float32Array(POOL);
  private readonly tint = new Float32Array(POOL * 3);
  private cursor = 0;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('color', this.colour);
    this.object = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ size: 0.0045, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  burst(at: Vec3, count: number, color: string): void {
    const tint = new THREE.Color(color);
    for (let n = 0; n < count; n += 1) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % POOL;
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.12 + Math.random() * 0.4;
      this.position.setXYZ(i, at.x, at.y, at.z + 0.006);
      this.velocity.set([Math.cos(angle) * speed, Math.sin(angle) * speed + 0.12, 0.15 + Math.random() * 0.4], i * 3);
      this.life[i] = 0.25 + Math.random() * 0.25;
      tint.toArray(this.tint, i * 3);
    }
    this.object.visible = count > 0 || this.object.visible;
  }

  update(dtMs: number): void {
    if (!this.object.visible) return;
    const dt = dtMs / 1000;
    let alive = false;
    for (let i = 0; i < POOL; i += 1) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const k = i * 3;
      if (this.life[i] <= 0) {
        this.position.setXYZ(i, FAR, FAR, FAR);
        continue;
      }
      alive = true;
      this.velocity[k + 1] -= 1.6 * dt;
      this.position.setXYZ(
        i,
        this.position.getX(i) + this.velocity[k] * dt,
        this.position.getY(i) + this.velocity[k + 1] * dt,
        this.position.getZ(i) + this.velocity[k + 2] * dt
      );
      const glow = Math.min(this.life[i] * 5, 1);
      this.colour.setXYZ(i, this.tint[k] * glow, this.tint[k + 1] * glow, this.tint[k + 2] * glow);
    }
    this.position.needsUpdate = true;
    this.colour.needsUpdate = true;
    this.object.visible = alive;
  }

  dispose(): void {
    this.object.geometry.dispose();
    this.object.material.dispose();
  }
}
