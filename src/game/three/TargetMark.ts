import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEGMENTS, STEEL, fieldById, segmentAngle, type BoardSpec, type FieldId } from '../rules/board';
import { BULL_WORLD, MM } from './units';

const ringsOf = ({ mm }: BoardSpec) =>
  ({
    bull: [0, mm.bull],
    outerBull: [mm.bull, mm.outerBull],
    single: [mm.outerBull, mm.tripleInner],
    outerSingle: [mm.tripleOuter, mm.doubleInner],
    triple: [mm.tripleInner, mm.tripleOuter],
    double: [mm.doubleInner, mm.doubleOuter]
  }) as const;

const PULSE_MS = 1100;
const HALF_SEGMENT = Math.PI / 20;
const FRAME_MM = 1.8;

/** Umriss eines Felds auf der Scheibe. Ein Einfachfeld hat zwei Teile, `whole` nimmt das ganze Segment. */
export const fieldShape = (id: FieldId, board: BoardSpec = STEEL, whole = false): THREE.BufferGeometry[] => {
  const { ring, segment } = fieldById(id);
  if (ring === 'miss' || segment === null) return [];
  const rings = ringsOf(board);
  const { mm } = board;
  if (segment === 25) {
    const [inner, outer] = whole ? [0, mm.outerBull] : rings[ring];
    return [new THREE.RingGeometry(inner * MM, outer * MM, 40)];
  }
  const parts = whole ? [[mm.outerBull, mm.doubleOuter]] : ring === 'single' ? [rings.single, rings.outerSingle] : [rings[ring]];
  return parts.map(([inner, outer]) => new THREE.RingGeometry(inner * MM, outer * MM, 10, 1, segmentAngle(SEGMENTS.indexOf(segment)) - HALF_SEGMENT, 2 * HALF_SEGMENT));
};

/** Heller Rand um ein Feld. Auf den schmalen Ringen und am Bull ginge die Farbe allein unter. */
const fieldFrame = (id: FieldId, board: BoardSpec, whole: boolean): THREE.BufferGeometry[] => {
  const { ring, segment } = fieldById(id);
  if (ring === 'miss' || segment === null) return [];
  const { mm } = board;
  const rings = ringsOf(board);
  const strip = (inner: number, outer: number, from = 0, width = 2 * Math.PI): THREE.BufferGeometry => new THREE.RingGeometry(inner * MM, outer * MM, width > 1 ? 40 : 10, 1, from, width);
  if (segment === 25) return [strip(whole ? mm.outerBull : rings[ring][1], (whole ? mm.outerBull : rings[ring][1]) + FRAME_MM)];
  const [inner, outer] = whole || ring === 'single' ? [mm.outerBull, ring === 'single' && !whole ? mm.doubleInner : mm.doubleOuter] : rings[ring];
  const middle = segmentAngle(SEGMENTS.indexOf(segment));
  const pad = FRAME_MM / ((inner + outer) / 2);
  const wide = 2 * (HALF_SEGMENT + pad);
  return [
    strip(outer, outer + FRAME_MM, middle - wide / 2, wide),
    strip(inner - FRAME_MM, inner, middle - wide / 2, wide),
    strip(inner, outer, middle + HALF_SEGMENT, pad),
    strip(inner, outer, middle - HALF_SEGMENT - pad, pad)
  ];
};

/** Lässt das Feld leuchten, das gerade zu treffen ist. Darts und Hand bleiben davor. */
export class TargetMark {
  readonly object = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#6fe3c0', transparent: true, depthWrite: false, toneMapped: false }));
  private readonly frame = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#fff4d2', transparent: true, depthWrite: false, toneMapped: false }));
  /** Ohne Pulsieren bei „Weniger Bewegung“. */
  calm = false;
  private key = '';
  private ageMs = 0;

  constructor() {
    this.object.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z + 0.0025);
    this.object.renderOrder = this.frame.renderOrder = 5;
    this.object.add(this.frame);
    this.object.visible = false;
  }

  /** `whole` meint das ganze Segment, weil jeder Ring zählt. */
  set(target: { id: FieldId; whole: boolean } | null, board: BoardSpec = STEEL): void {
    const key = target ? `${board.id}:${target.id}:${target.whole}` : '';
    if (key === this.key) return;
    this.key = key;
    if (!target) return;
    const parts = fieldShape(target.id, board, target.whole);
    if (parts.length === 0) return void (this.key = '');
    this.object.geometry.dispose();
    this.object.geometry = mergeGeometries(parts);
    const edges = fieldFrame(target.id, board, target.whole);
    this.frame.geometry.dispose();
    this.frame.geometry = mergeGeometries(edges);
    for (const part of [...parts, ...edges]) part.dispose();
  }

  update(dtMs: number, visible: boolean): void {
    this.object.visible = visible && this.key !== '';
    this.ageMs = (this.ageMs + dtMs) % PULSE_MS;
    this.object.material.opacity = this.calm ? 0.66 : 0.62 + 0.22 * Math.sin((this.ageMs / PULSE_MS) * 2 * Math.PI);
    this.frame.material.opacity = this.object.material.opacity + 0.14;
  }
}
