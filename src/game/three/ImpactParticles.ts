import * as THREE from 'three';
import type { Vec3 } from '../throw/flightPath';

const POOL = 64;
const FAR = 1e4;

interface Kind {
  /** Three.js rechnet den Öffnungswinkel der Kamera nicht ein. An der Wurflinie ergibt 0,01 gut zwei Bildpunkte. */
  size: number;
  speed: number;
  blending: THREE.Blending;
  /** Bremst in der Luft, je Sekunde. */
  drag: number;
  gravity: number;
  /** Aufhellung, damit Fasern auch vom schwarzen Feld zu sehen sind. */
  pale: number;
  lifeS: number;
}

const SPARKS: Kind = { size: 0.0085, speed: 1, blending: THREE.AdditiveBlending, drag: 0, gravity: 1.6, pale: 0, lifeS: 0.25 };
export const FIBRES: Kind = { size: 0.013, speed: 0.75, blending: THREE.NormalBlending, drag: 3.5, gravity: 2.4, pale: 0.35, lifeS: 0.4 };

/** Rund statt eckig, sonst fallen aus der Nähe kleine Kacheln von der Scheibe. */
const round = (): THREE.Texture => {
  const size = 16;
  const data = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i += 1) data[i * 4 + 3] = 255 * Math.min(Math.max(7.6 - Math.hypot((i % size) - 7.5, Math.floor(i / size) - 7.5), 0), 1);
  const map = new THREE.DataTexture(data, size, size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
};

const WHITE = new THREE.Color('#ffffff');

/** Fester Vorrat an Funken in einem einzigen Zeichenaufruf. */
export class ImpactParticles {
  readonly object: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly position = new THREE.BufferAttribute(new Float32Array(POOL * 3).fill(FAR), 3);
  private readonly colour = new THREE.BufferAttribute(new Float32Array(POOL * 3), 3);
  private readonly velocity = new Float32Array(POOL * 3);
  private readonly life = new Float32Array(POOL);
  private readonly tint = new Float32Array(POOL * 3);
  private cursor = 0;

  constructor(private readonly kind: Kind = SPARKS) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('color', this.colour);
    this.object = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ map: round(), size: kind.size, vertexColors: true, transparent: true, blending: kind.blending, depthWrite: false })
    );
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  burst(at: Vec3, count: number, color: string): void {
    const tint = new THREE.Color(color).lerp(WHITE, this.kind.pale);
    for (let n = 0; n < count; n += 1) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % POOL;
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.12 + Math.random() * 0.4) * this.kind.speed;
      this.position.setXYZ(i, at.x, at.y, at.z + 0.006);
      this.velocity.set([Math.cos(angle) * speed, Math.sin(angle) * speed + 0.12, 0.15 + Math.random() * 0.4], i * 3);
      this.life[i] = this.kind.lifeS * (1 + Math.random());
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
      const slow = Math.max(1 - this.kind.drag * dt, 0);
      this.velocity[k] *= slow;
      this.velocity[k + 1] = this.velocity[k + 1] * slow - this.kind.gravity * dt;
      this.velocity[k + 2] *= slow;
      this.position.setXYZ(
        i,
        this.position.getX(i) + this.velocity[k] * dt,
        this.position.getY(i) + this.velocity[k + 1] * dt,
        this.position.getZ(i) + this.velocity[k + 2] * dt
      );
      // Funken verglühen, Fasern behalten ihre Farbe.
      const glow = this.kind.blending === THREE.AdditiveBlending ? Math.min(this.life[i] * 5, 1) : 1;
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
