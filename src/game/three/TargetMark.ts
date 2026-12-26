import * as THREE from 'three';
import { SEGMENTS, STEEL, fieldById, segmentAngle, type BoardSpec, type FieldId } from '../rules/board';
import { BULL_WORLD, MM } from './units';

const ringsOf = ({ mm }: BoardSpec) =>
  ({
    bull: [0, mm.bull],
    outerBull: [mm.bull, mm.outerBull],
    single: [mm.outerBull, mm.doubleOuter],
    triple: [mm.tripleInner, mm.tripleOuter],
    double: [mm.doubleInner, mm.doubleOuter]
  }) as const;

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
  set(target: { id: FieldId; whole: boolean } | null, board: BoardSpec = STEEL): void {
    const key = target ? `${board.id}:${target.id}:${target.whole}` : '';
    if (key === this.key) return;
    this.key = key;
    if (!target) return;
    const { ring, segment } = fieldById(target.id);
    if (ring === 'miss' || segment === null) return void (this.key = '');
    const bull = segment === 25;
    const rings = ringsOf(board);
    const [inner, outer] = target.whole ? (bull ? [0, board.mm.outerBull] : rings.single) : rings[ring];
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
