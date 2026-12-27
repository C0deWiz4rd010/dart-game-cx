import * as THREE from 'three';
import type { PointMm } from '../rules/board';
import { MM, boardToWorld } from './units';

const INNER_MM = 7;
const OPEN_MM = 42;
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
  /** Wie stark die Hand gerade schwankt, 0 bis 1. */
  shake?: number;
}

/** Fadenkreuz mit Timing-Ring. Der dunkle Rand hält es auf hellen und dunklen Feldern sichtbar. */
export class Reticle {
  readonly object = new THREE.Group();
  private readonly shade = flat(new THREE.RingGeometry((INNER_MM - 1.6) * MM, (INNER_MM + 3.4) * MM, 48), '#000000', 0.45, 10);
  private readonly mark = flat(new THREE.RingGeometry(INNER_MM * MM, (INNER_MM + 1.8) * MM, 48), CREAM, 1, 11);
  private readonly dot = flat(new THREE.CircleGeometry(1.6 * MM, 20), '#ffffff', 1, 11);
  private readonly ringShade = flat(new THREE.RingGeometry(0.93, 1.09, 72), '#000000', 0.35, 10);
  private readonly ring = flat(new THREE.RingGeometry(0.965, 1.055, 72), CREAM, 1, 12);

  constructor() {
    this.object.add(this.shade, this.mark, this.dot, this.ringShade, this.ring);
  }

  set({ aim, ring, inWindow, dimmed }: ReticleState): void {
    boardToWorld(aim, this.object.position, 0.004);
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
