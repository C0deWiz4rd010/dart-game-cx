import * as THREE from 'three';
import type { PointMm } from '../rules/board';
import { MM, boardToWorld } from './units';

const INNER_MM = 7;
const OPEN_MM = 42;
/** Halbe Breite der Zitterspur gleich hinter dem Fadenkreuz. */
const TRAIL_MM = 1.1;
export const TRAIL_POINTS = 26;
const CREAM = new THREE.Color('#fff6df');
const MINT = new THREE.Color('#6fe3c0');

const flat = (geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, opacity: number, order: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> => {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, toneMapped: false })
  );
  mesh.renderOrder = order;
  return mesh;
};

export interface ReticleState {
  aim: PointMm;
  /** 0 = offen, 1 = geschlossen. `null` blendet den Timing-Ring aus. */
  ring: number | null;
  inWindow: boolean;
  dimmed: boolean;
  /** Schwanken der Hand gegen den Zielpunkt, für Arm und Spur. */
  sway?: PointMm;
  /** Wo die Hand zuletzt war, neueste zuerst, gegen denselben Zielpunkt. */
  trail?: readonly PointMm[];
  /** So lange vor dem Ringschluss ist es schon richtig, als Anteil eines Rings. */
  window?: number;
  /** Streukreis, nur im Probewurf. */
  spreadMm?: number;
}

/** Band entlang der Spur, das nach hinten spitz zuläuft. Schreibt je Punkt zwei Ecken. */
const ribbon = (into: Float32Array, trail: readonly PointMm[], now: PointMm, half: number): void => {
  for (let i = 0; i < TRAIL_POINTS; i += 1) {
    const p = trail[Math.min(i, trail.length - 1)] ?? now;
    const a = trail[Math.max(i - 1, 0)] ?? now;
    const b = trail[Math.min(i + 1, trail.length - 1)] ?? now;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const long = Math.hypot(dx, dy) || 1;
    const width = half * (1 - i / (TRAIL_POINTS - 1));
    const [nx, ny] = [(-dy / long) * width, (dx / long) * width];
    into.set([(p.x - now.x + nx) * MM, (p.y - now.y + ny) * MM, 0, (p.x - now.x - nx) * MM, (p.y - now.y - ny) * MM, 0], i * 6);
  }
};

const ribbonGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 6), 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(Array.from({ length: TRAIL_POINTS - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  return geometry;
};

/** Fadenkreuz mit Timing-Ring. Der dunkle Rand hält es auf hellen und dunklen Feldern sichtbar. */
export class Reticle {
  readonly object = new THREE.Group();
  private readonly shade = flat(new THREE.RingGeometry((INNER_MM - 1.6) * MM, (INNER_MM + 3.4) * MM, 48), '#000000', 0.45, 10);
  private readonly mark = flat(new THREE.RingGeometry(INNER_MM * MM, (INNER_MM + 1.8) * MM, 48), CREAM, 1, 11);
  private readonly dot = flat(new THREE.CircleGeometry(1.6 * MM, 20), '#ffffff', 1, 11);
  private readonly ringShade = flat(new THREE.RingGeometry(0.93, 1.09, 72), '#000000', 0.35, 10);
  private readonly ring = flat(new THREE.RingGeometry(0.965, 1.055, 72), CREAM, 1, 12);

  private readonly trailShade = flat(ribbonGeometry(), '#000000', 0.4, 10);
  private readonly trail = flat(ribbonGeometry(), CREAM, 0.85, 11);
  private readonly zone = flat(new THREE.RingGeometry(1, 1.1, 72), MINT, 0.75, 11);
  private readonly spread = flat(new THREE.RingGeometry(0.985, 1.015, 72), CREAM, 0.75, 11);
  private readonly spreadShade = flat(new THREE.RingGeometry(0.965, 1.035, 72), '#000000', 0.35, 10);
  private zoneMm = 0;

  constructor() {
    this.object.add(this.shade, this.mark, this.dot, this.ringShade, this.ring, this.trailShade, this.trail, this.zone, this.spread, this.spreadShade);
    for (const mesh of [this.trail, this.trailShade]) {
      mesh.frustumCulled = false;
      mesh.material.side = THREE.DoubleSide;
    }
  }

  /** Spur der Hand. Eine ruhige Hand malt einen kleinen Kringel, eine unruhige einen großen. */
  private setTrail(trail: readonly PointMm[] | undefined, now: PointMm): void {
    const on = trail !== undefined && trail.length > 2;
    this.trail.visible = this.trailShade.visible = on;
    if (!on) return;
    for (const [mesh, half] of [[this.trail, TRAIL_MM], [this.trailShade, TRAIL_MM + 0.8]] as const) {
      const at = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      ribbon(at.array as Float32Array, trail, now, half);
      at.needsUpdate = true;
    }
  }

  /** Der grüne Saum: Berührt ihn der Ring, ist es schon richtig. Seine Breite ist das echte Zeitfenster. */
  private setZone(share: number): void {
    this.zone.visible = share > 0;
    const mm = Math.max((OPEN_MM - INNER_MM - 1) * share, 0.7);
    if (!this.zone.visible || Math.abs(mm - this.zoneMm) < 0.01) return;
    this.zoneMm = mm;
    this.zone.geometry.dispose();
    this.zone.geometry = new THREE.RingGeometry((INNER_MM + 1.8) * MM, (INNER_MM + 1.8 + mm) * MM, 72);
  }

  set({ aim, ring, inWindow, dimmed, sway, trail, window = 0, spreadMm = 0 }: ReticleState): void {
    boardToWorld(aim, this.object.position, 0.004);
    this.setTrail(trail, sway ?? { x: 0, y: 0 });
    this.setZone(ring === null ? 0 : window);
    this.spread.visible = this.spreadShade.visible = spreadMm > 0 && !dimmed;
    this.spread.scale.setScalar(Math.max(spreadMm, 1) * MM);
    this.spreadShade.scale.copy(this.spread.scale);
    this.ring.visible = ring !== null;
    this.ringShade.visible = ring !== null;
    if (ring !== null) {
      const radius = (OPEN_MM + (INNER_MM + 1 - OPEN_MM) * ring) * MM;
      this.ring.scale.setScalar(radius);
      this.ringShade.scale.setScalar(radius);
      this.ring.material.color.copy(inWindow ? MINT : CREAM);
    }
    this.mark.material.color.copy(inWindow ? MINT : CREAM);
    // Nicht nur an der Farbe zu erkennen: Im richtigen Moment wird das Fadenkreuz auch dicker.
    this.mark.scale.setScalar(inWindow ? 1.25 : 1);
    this.mark.material.opacity = dimmed ? 0.35 : 1;
    this.dot.material.opacity = dimmed ? 0.35 : 1;
    this.shade.material.opacity = dimmed ? 0.15 : 0.45;
  }
}
