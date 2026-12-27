import * as THREE from 'three';
import { loadGltf, loadTexture, tryAgain } from './assets';
import {
  PALETTES,
  buildFaceGeometry,
  buildNumberGeometry,
  buildWireGeometry,
  createNumberTexture,
  NUMBER_IRON,
  buildStars,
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
  /** Stufe je Zahl, ab der 20 im Uhrzeigersinn. So viele Meistersterne stehen neben der Ziffer. */
  setRanks(ranks: readonly number[]): void;
  /** Spiegelbild für Drähte und Zahlen. Die Felder bleiben matt und unverändert. */
  setReflection(map: THREE.Texture): void;
  dispose(): void;
}

/** Scheibe in höchstens vier Zeichenaufrufen: Fläche, Drähte, Zahlen, Meistersterne. Details kommen aus Blender, die Felder aus den Regeln. */
export const createBoard = (palette: BoardPalette = PALETTES.classic): BoardView => {
  const group = new THREE.Group();
  group.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
  let disposed = false;
  let current = palette;
  let paint: FieldPaint | undefined;
  let ranks: readonly number[] = [];
  /** Ein einzelner Stern aus Blender. */
  let star: THREE.BufferGeometry | null = null;

  const faceMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 });
  const face = new THREE.Mesh(buildFaceGeometry(palette).geometry, faceMaterial);
  const wireMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.85 });
  const wires = new THREE.Mesh(buildWireGeometry(), wireMaterial);
  tintMetal(wires.geometry);
  const numberMaterial = new THREE.MeshBasicMaterial({ map: createNumberTexture(), transparent: true });
  const numbers = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(buildNumberGeometry(), numberMaterial);
  const stars = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BufferGeometry(), wireMaterial);
  stars.visible = false;
  group.add(face, wires, numbers, stars);

  const pinStars = (): void => {
    const next = star && buildStars(star, ranks);
    stars.visible = next !== null;
    if (!next) return;
    stars.geometry.dispose();
    stars.geometry = next;
  };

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
      tintMetal(numbers.geometry, Array.from({ length: 20 }, () => NUMBER_IRON));
      numberMaterial.map?.dispose();
      numberMaterial.dispose();
      (numberSource.material as THREE.Material).dispose();
      numbers.material = wireMaterial;
    }
    const starSource = model?.scene.getObjectByName('geo_star') as THREE.Mesh | undefined;
    if (starSource?.isMesh) {
      star = starSource.geometry;
      (starSource.material as THREE.Material).dispose();
      pinStars();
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
    setRanks(next) {
      if (next.length === ranks.length && next.every((rank, i) => rank === ranks[i])) return;
      ranks = next;
      pinStars();
    },
    dispose() {
      disposed = true;
      star?.dispose();
      for (const mesh of [face, wires, numbers, stars]) {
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
