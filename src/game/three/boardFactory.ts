import * as THREE from 'three';
import { loadGltf, loadTexture, tryAgain } from './assets';
import {
  PALETTES,
  buildFaceGeometry,
  buildNumberGeometry,
  buildWireGeometry,
  createNumberTexture,
  NUMBER_METALS,
  tintMetal,
  type BoardPalette,
  type FieldPaint
} from './boardGeometry';
import { BULL_WORLD } from './units';

/** Stärke der Spiegelung auf Dart und Draht. */
export const MIRROR = 0.6;

export interface BoardView {
  readonly group: THREE.Group;
  /** Erfüllt, sobald die Blender-Details geladen sind oder feststeht, dass es sie nicht gibt. */
  readonly ready: Promise<void>;
  setPalette(palette: BoardPalette): void;
  /** Malt die Felder an, zum Beispiel als Trefferkarte. `undefined` zeigt wieder die Scheibe. */
  setPaint(paint?: FieldPaint): void;
  /** Stufe je Zahl, ab der 20 im Uhrzeigersinn. Danach richtet sich das Metall der Ziffern. */
  setRanks(ranks: readonly number[]): void;
  /** Spiegelbild für Drähte und Zahlen. Die Felder bleiben matt und unverändert. */
  setReflection(map: THREE.Texture): void;
  dispose(): void;
}

/** Scheibe in höchstens vier Zeichenaufrufen: Fläche, Drähte, Zahlen. Details kommen aus Blender, die Felder aus den Regeln. */
export const createBoard = (palette: BoardPalette = PALETTES.classic): BoardView => {
  const group = new THREE.Group();
  group.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
  let disposed = false;
  let current = palette;
  let paint: FieldPaint | undefined;
  let metals: string[] = Array.from({ length: 20 }, () => NUMBER_METALS[0]);

  const faceMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 });
  const face = new THREE.Mesh(buildFaceGeometry(palette).geometry, faceMaterial);
  const wireMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.85 });
  const wires = new THREE.Mesh(buildWireGeometry(), wireMaterial);
  tintMetal(wires.geometry);
  const numberMaterial = new THREE.MeshBasicMaterial({ map: createNumberTexture(), transparent: true });
  const numbers = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(buildNumberGeometry(), numberMaterial);
  group.add(face, wires, numbers);

  const upgrade = async (attempt = 0): Promise<void> => {
    const [detail, normal, model] = await Promise.all([
      loadTexture('board/face-detail.webp', { srgb: false, anisotropy: 8 }),
      loadTexture('board/face-normal.webp', { anisotropy: 8 }),
      loadGltf('board/board.glb', 8000)
    ]);
    if (disposed) {
      detail?.dispose();
      normal?.dispose();
      return;
    }
    if (!detail || !normal || !model) tryAgain(attempt, () => void (disposed || upgrade(attempt + 1)));
    if (detail) {
      faceMaterial.map?.dispose();
      faceMaterial.map = detail;
    }
    if (normal) {
      faceMaterial.normalMap?.dispose();
      faceMaterial.normalMap = normal;
      faceMaterial.normalScale.set(0.8, 0.8);
    }
    faceMaterial.needsUpdate = true;

    const wireSource = model?.scene.getObjectByName('geo_wires') as THREE.Mesh | undefined;
    const numberSource = model?.scene.getObjectByName('geo_numbers') as THREE.Mesh | undefined;
    if (wireSource?.isMesh) {
      wires.geometry.dispose();
      wires.geometry = wireSource.geometry;
      tintMetal(wires.geometry);
      (wireSource.material as THREE.Material).dispose();
    }
    if (numberSource?.isMesh) {
      numbers.geometry.dispose();
      numbers.geometry = numberSource.geometry;
      tintMetal(numbers.geometry, metals);
      numberMaterial.map?.dispose();
      numberMaterial.dispose();
      (numberSource.material as THREE.Material).dispose();
      numbers.material = wireMaterial;
    }
  };

  const repaint = (): void => {
    face.geometry.dispose();
    face.geometry = buildFaceGeometry(current, undefined, paint).geometry;
  };

  return {
    group,
    ready: upgrade(),
    setReflection(map) {
      wireMaterial.envMap = map;
      wireMaterial.envMapIntensity = MIRROR;
    },
    setPalette(next) {
      current = next;
      repaint();
    },
    setPaint(next) {
      if (next === paint) return;
      paint = next;
      repaint();
    },
    setRanks(ranks) {
      const next = metals.map((_, i) => NUMBER_METALS[ranks[i] ?? 0]);
      if (next.every((metal, i) => metal === metals[i])) return;
      metals = next;
      // Die Ersatzzahlen aus Code haben ein Bild statt Metall.
      if (numbers.material === wireMaterial) tintMetal(numbers.geometry, metals);
    },
    dispose() {
      disposed = true;
      for (const mesh of [face, wires, numbers]) {
        mesh.geometry.dispose();
      }
      for (const material of [faceMaterial, wireMaterial, numberMaterial]) {
        if ('normalMap' in material) material.normalMap?.dispose();
        material.map?.dispose();
        material.dispose();
      }
    }
  };
};
