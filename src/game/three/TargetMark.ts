import * as THREE from 'three';
import { BOARD_MM, SEGMENTS, fieldById, segmentAngle, type FieldId } from '../rules/board';
import { BULL_WORLD, MM } from './units';

const RINGS = {
  bull: [0, BOARD_MM.bull],
  outerBull: [BOARD_MM.bull, BOARD_MM.outerBull],
  single: [BOARD_MM.outerBull, BOARD_MM.doubleOuter],
  triple: [BOARD_MM.tripleInner, BOARD_MM.tripleOuter],
  double: [BOARD_MM.doubleInner, BOARD_MM.doubleOuter]
} as const;

const PULSE_MS = 1100;
const HALF_SEGMENT = Math.PI / 20;

/** Lässt das Feld leuchten, das gerade zu treffen ist. Darts und Hand bleiben davor. */
export class TargetMark {
  readonly object = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#6fe3c0', transparent: true, depthWrite: false, toneMapped: false }));
  /** Ohne Pulsieren bei „Weniger Bewegung“. */
  calm = false;
  private key = '';
  private ageMs = 0;

  constructor() {
    this.object.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z + 0.0025);
    this.object.renderOrder = 5;
    this.object.visible = false;
  }

  /** `whole` meint das ganze Segment, weil jeder Ring zählt. */
  set(target: { id: FieldId; whole: boolean } | null): void {
    const key = target ? `${target.id}:${target.whole}` : '';
    if (key === this.key) return;
    this.key = key;
    if (!target) return;
    const { ring, segment } = fieldById(target.id);
    if (ring === 'miss' || segment === null) return void (this.key = '');
    const bull = segment === 25;
    const [inner, outer] = target.whole ? (bull ? [0, BOARD_MM.outerBull] : RINGS.single) : RINGS[ring];
    this.object.geometry.dispose();
    this.object.geometry = bull
      ? new THREE.RingGeometry(inner * MM, outer * MM, 40)
      : new THREE.RingGeometry(inner * MM, outer * MM, 10, 1, segmentAngle(SEGMENTS.indexOf(segment)) - HALF_SEGMENT, 2 * HALF_SEGMENT);
  }

  update(dtMs: number, visible: boolean): void {
    this.object.visible = visible && this.key !== '';
    this.ageMs = (this.ageMs + dtMs) % PULSE_MS;
    this.object.material.opacity = this.calm ? 0.6 : 0.55 + 0.22 * Math.sin((this.ageMs / PULSE_MS) * 2 * Math.PI);
  }
}
