import * as THREE from 'three';
import type { Medal, MedalGroup, Metal } from '../album/medals';
import { loadGltf } from './assets';

/** Dieselben Farben wie in `tools/blender/orden.py`. */
export const METAL: Record<Metal, readonly [color: string, roughness: number]> = { bronze: ['#b8743c', 0.3], silber: ['#d3d8dd', 0.22], gold: ['#f5b52e', 0.2], platin: ['#a9d4f5', 0.12] };
export const GROUP: Record<MedalGroup, readonly [rim: string, glaze: string, band: string, stripe: string]> = {
  wurf: ['rund', '#b3201c', '#b3201c', '#f4e6c6'], karriere: ['schild', '#11633a', '#11633a', '#f0b83e'], automat: ['zahnrad', '#4a1f86', '#4a1f86', '#2fd6d0'],
  training: ['stern', '#14578f', '#14578f', '#f4e6c6'], sammeln: ['blume', '#c05a12', '#8a3d0c', '#ffd98a'], geheim: ['sechseck', '#17161b', '#17161b', '#c9ccd6']
};

type Parts = Map<string, THREE.BufferGeometry>;
let loading: Promise<Parts | null> | null = null;

/** Alle Orden teilen sich dieselben Bauteile. Ein Fehlschlag wird beim nächsten Mal neu versucht. */
const loadParts = (): Promise<Parts | null> => {
  loading ??= loadGltf('orden/orden.glb', 8000).then((file) => {
    if (!file) {
      loading = null;
      return null;
    }
    const parts: Parts = new Map();
    file.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) parts.set(node.name, node.geometry as THREE.BufferGeometry);
    });
    return parts;
  });
  return loading;
};

/** Schlichter Ersatz ohne Datei: Scheibe mit Rand, Band und Stern. */
const plain = (): Parts => {
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin((i * Math.PI) / 5), Math.cos((i * Math.PI) / 5)).multiplyScalar(i % 2 === 0 ? 0.28 : 0.13)));
  return new Map<string, THREE.BufferGeometry>([
    ['rand', new THREE.TorusGeometry(0.43, 0.07, 10, 48)],
    ['emaille', new THREE.CylinderGeometry(0.42, 0.42, 0.06, 48).rotateX(Math.PI / 2)],
    ['band', new THREE.BoxGeometry(0.36, 0.75, 0.03).translate(0, 0.86, 0)],
    ['streif', new THREE.BoxGeometry(0.1, 0.75, 0.036).translate(0, 0.86, 0)],
    ['motiv', new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false }).translate(0, 0, 0.03)]
  ]);
};

export interface MedalModel {
  root: THREE.Group;
  dispose(): void;
}

/** Setzt einen Orden aus Rand, Emaille, Band und Relief zusammen. */
export const createMedal = async ({ metal, group, motif }: Medal): Promise<MedalModel> => {
  const loaded = await loadParts();
  const parts = loaded ?? plain();
  const [rim, glaze, band, stripe] = GROUP[group];
  const [color, roughness] = METAL[metal];
  const shine = new THREE.MeshStandardMaterial({ color, roughness, metalness: 1 });
  const cloth = (tint: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85 });
  const root = new THREE.Group();
  const pieces: [string, string, THREE.Material][] = [
    [`rand-${rim}`, 'rand', shine],
    [`motiv-${motif}`, 'motiv', shine],
    ['emaille', 'emaille', new THREE.MeshPhysicalMaterial({ color: glaze, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })],
    ['band', 'band', cloth(band)],
    ['streif', 'streif', cloth(stripe)],
    ...(metal === 'platin' ? [['perlen', '', shine] as [string, string, THREE.Material]] : [])
  ];
  for (const [name, spare, material] of pieces) {
    const geometry = parts.get(name) ?? parts.get(spare);
    if (geometry) root.add(new THREE.Mesh(geometry, material));
  }
  return {
    root,
    dispose: () => {
      for (const [, , material] of pieces) material.dispose();
      if (!loaded) for (const geometry of parts.values()) geometry.dispose();
    }
  };
};
