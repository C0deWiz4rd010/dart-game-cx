import type { Vector3 } from 'three';
import type { PointMm } from '../rules/board';

/** Einzige Stelle, an der zwischen mm (Regeln) und Metern (Darstellung) umgerechnet wird. */
export const MM = 0.001;
export const BULL_WORLD = { x: 0, y: 1.73, z: 0 } as const;
export const OCHE_Z = 2.37;

export const boardToWorld = (p: PointMm, out: Vector3, z = 0): Vector3 =>
  out.set(BULL_WORLD.x + p.x * MM, BULL_WORLD.y + p.y * MM, BULL_WORLD.z + z);

export const worldToBoard = (v: { x: number; y: number }): PointMm => ({
  x: (v.x - BULL_WORLD.x) / MM,
  y: (v.y - BULL_WORLD.y) / MM
});
