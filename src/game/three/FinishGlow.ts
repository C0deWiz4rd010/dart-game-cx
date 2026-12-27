import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FinishMarks } from '../flow/finishMarks';
import type { FieldId } from '../rules/board';
import { fieldShape } from './TargetMark';
import { BULL_WORLD } from './units';

/** Blasse Felder neben dem hellen Ziel: der Rest des Wegs in Messing, andere Möglichkeiten in Mint. */
export class FinishGlow {
  readonly group = new THREE.Group();
  private readonly later = this.layer('#ffc861', 0.6);
  private readonly also = this.layer('#6fe3c0', 0.34);
  /** Das Doppel einer laufenden Wette. */
  private readonly bet = this.layer('#fff3b0', 0.85);
  private key = '';

  constructor() {
    this.group.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z + 0.0022);
  }

  set(marks: FinishMarks | null, bet: FieldId | null = null): void {
    const key = marks ? `${marks.later.join()}|${marks.also.join()}|${bet}` : (bet ?? '');
    if (key === this.key) return;
    this.key = key;
    this.fill(this.later, marks?.later ?? []);
    this.fill(this.also, marks?.also ?? []);
    this.fill(this.bet, bet ? [bet] : []);
  }

  private layer(color: string, opacity: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, toneMapped: false }));
    mesh.renderOrder = 4;
    mesh.visible = false;
    this.group.add(mesh);
    return mesh;
  }

  private fill(mesh: THREE.Mesh, ids: readonly FieldId[]): void {
    const parts = ids.flatMap((id) => fieldShape(id));
    mesh.visible = parts.length > 0;
    if (parts.length === 0) return;
    mesh.geometry.dispose();
    mesh.geometry = mergeGeometries(parts);
    for (const part of parts) part.dispose();
  }
}
