import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadGltf, loadTexture } from '../three/assets';
import { buildAvatar, type Model } from './AvatarBuilder';
import { CharacterActor } from './CharacterActor';
import type { ArmParts } from './FirstPersonArm';
import { createFallbackBody, createFallbackClips } from './fallback';
import { paintFaceAtlas } from './faceAtlas';
import { createFigureMaterials, type FigureMaps } from './materials';
import type { CharacterView, FigureSpec } from './types';

const TIMEOUT_MS = 8000;

/** Clips gelten für die Referenzfigur. Die Hüfte wandert bei langen Beinen entsprechend weiter. */
export const scaleHips = (clip: THREE.AnimationClip, legScale: number): THREE.AnimationClip => {
  if (legScale === 1) return clip;
  const tracks = clip.tracks.map((track) => {
    if (track.name !== 'hips.position') return track;
    const copy = track.clone();
    copy.values = track.values.map((v) => v * legScale);
    return copy;
  });
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
};

const slotOf = (geometry: THREE.BufferGeometry): THREE.BufferAttribute => {
  const source = geometry.getAttribute('_slot');
  const slot = new Uint8Array(source.count);
  for (let i = 0; i < source.count; i += 1) slot[i] = source.getX(i);
  geometry.deleteAttribute('_slot');
  return new THREE.BufferAttribute(slot, 1);
};

/**
 * Wie scharf eine Figur gebraucht wird. In der Bar stehen sechs zugleich, mit vollen Bildern wären das fast 100 MB.
 * `scale` verkleinert Haut und Kleidung, `mouth` ist die Kantenlänge des Bilds mit allen Mündern.
 */
export type FigureSize = 'full' | 'self' | 'guest';
const SIZES: Record<FigureSize, { scale: number; mouth: number }> = {
  full: { scale: 1, mouth: 1024 },
  self: { scale: 1, mouth: 512 },
  guest: { scale: 0.5, mouth: 256 }
};

/** Zeichnet eine Karte kleiner neu, bevor sie zum ersten Mal auf die Grafikkarte kommt. */
const shrink = (map: THREE.Texture | null, scale: number): THREE.Texture | null => {
  if (!map || scale === 1) return map;
  const image = map.image as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ink = canvas.getContext('2d');
  if (!ink) return map;
  ink.imageSmoothingQuality = 'high';
  ink.drawImage(image, 0, 0, canvas.width, canvas.height);
  const small = new THREE.CanvasTexture(canvas);
  small.colorSpace = map.colorSpace;
  small.anisotropy = map.anisotropy;
  small.flipY = map.flipY;
  map.dispose();
  return small;
};

/** Liest ein gebautes Modell mit seinen Karten. Fehlt es, ist das Ergebnis null. */
const readModel = async (name: string, scale = 1): Promise<Model | null> => {
  const [gltf, normal, shade] = await Promise.all([
    loadGltf(`characters/${name}.glb`, TIMEOUT_MS),
    loadTexture(`characters/${name}-normal.webp`),
    loadTexture(`characters/${name}-farbe.webp`)
  ]);
  if (!gltf) return null;
  gltf.scene.traverse((child) => {
    // three.js benennt eigene Attribute klein.
    if (child instanceof THREE.Mesh && child.geometry.hasAttribute('_slot')) child.geometry.setAttribute('slot', slotOf(child.geometry));
  });
  return { scene: gltf.scene, maps: { normal: shrink(normal, scale), shade: shrink(shade, scale) } };
};

const NO_MAPS: FigureMaps = { normal: null, shade: null };

/** Der eigene Arm. Ohne Modelldatei kommt der Arm der Ersatzfigur, deren Rest hinter der Kamera liegt. */
export const loadArm = async (spec: FigureSpec, rich = false): Promise<ArmParts> => {
  const model = await readModel(spec.id);
  const maps = model?.maps ?? NO_MAPS;
  const root = model?.scene ?? createFallbackBody(spec);
  const materials = createFigureMaterials(spec.palette, maps, null, rich);
  root.traverse((child) => {
    if (!(child instanceof THREE.SkinnedMesh)) return;
    child.visible = child.name === 'geo_body';
    child.material = materials.body;
    child.frustumCulled = false;
  });
  return {
    root,
    materials,
    release: () => {
      maps.normal?.dispose();
      maps.shade?.dispose();
      root.traverse((child) => {
        if (child instanceof THREE.SkinnedMesh) {
          child.geometry.dispose();
          child.skeleton.dispose();
        }
      });
    }
  };
};

interface Shared {
  source: THREE.Object3D;
  clips: THREE.AnimationClip[];
  mouth: THREE.Texture;
  maps: FigureMaps;
  isFallback: boolean;
  users: number;
}

/** Lädt Figuren einmal und gibt beliebig viele Darsteller heraus. Schlägt etwas fehl, kommt die Ersatzfigur. */
export class CharacterLibrary {
  private readonly shared = new Map<string, Promise<Shared>>();
  private clips: Promise<THREE.AnimationClip[]> | null = null;

  /** `rich`: feines Modell mit eigenem Glanz, nur für starke Geräte. */
  constructor(private readonly rich = false) {}

  async create(spec: FigureSpec, look: Partial<Pick<FigureSpec, 'palette' | 'hand' | 'features'>> = {}, size: FigureSize = 'full'): Promise<CharacterView> {
    const shown = { ...spec, ...look };
    const shared = await this.load(shown, size);
    shared.users += 1;
    const root = clone(shared.source);
    const materials = createFigureMaterials(shown.palette, shared.maps, shared.mouth, this.rich);
    // clone() gibt jedem Netz ein eigenes Skelett, eines genügt für Körper und Gesicht.
    let skeleton: THREE.Skeleton | null = null;
    root.traverse((child) => {
      if (!(child instanceof THREE.SkinnedMesh)) return;
      child.material = child.name === 'geo_face' ? materials.face : materials.body;
      child.frustumCulled = false;
      child.renderOrder = child.name === 'geo_face' ? 1 : 0;
      skeleton ??= child.skeleton;
      child.skeleton = skeleton;
    });
    return new CharacterActor(shown, {
      root,
      clips: shared.clips,
      materials,
      isFallback: shared.isFallback,
      release: () => {
        (skeleton as THREE.Skeleton | null)?.dispose();
        shared.users -= 1;
      }
    });
  }

  /** Gibt Modelle frei, die gerade niemand zeigt. */
  async trim(): Promise<void> {
    for (const [id, promise] of [...this.shared]) {
      const shared = await promise;
      if (shared.users === 0) {
        this.shared.delete(id);
        disposeShared(shared);
      }
    }
  }

  dispose(): void {
    this.shared.forEach((promise) => void promise.then(disposeShared));
    this.shared.clear();
  }

  private load(spec: FigureSpec, size: FigureSize): Promise<Shared> {
    // Sonst bekäme das Match die kleinen Bilder eines Gasts.
    const key = `${spec.id}|${size}`;
    const existing = this.shared.get(key);
    if (existing) return existing;
    const promise = this.read(spec, SIZES[size]);
    this.shared.set(key, promise);
    return promise;
  }

  private async read(spec: FigureSpec, { scale, mouth: mouthPx }: (typeof SIZES)[FigureSize]): Promise<Shared> {
    this.clips ??= loadGltf('characters/clips.glb', TIMEOUT_MS).then((gltf) => gltf?.animations ?? createFallbackClips());
    const { parts } = spec;
    const plain = (): Promise<Model | null> => (parts ? buildAvatar(parts, readModel) : readModel(spec.id, scale));
    const [model, clips] = await Promise.all([this.rich && !parts ? readModel(`${spec.id}-hoch`).then((fine) => fine ?? plain()) : plain(), this.clips]);
    const mouth = new THREE.CanvasTexture(paintFaceAtlas(spec.features, model !== null, mouthPx));
    mouth.colorSpace = THREE.SRGBColorSpace;
    mouth.flipY = false;
    mouth.anisotropy = 4;
    return {
      source: model?.scene ?? createFallbackBody(spec),
      clips: clips.map((clip) => scaleHips(clip, spec.legScale)),
      mouth,
      maps: model?.maps ?? NO_MAPS,
      isFallback: model === null,
      users: 0
    };
  }
}

const disposeShared = (shared: Shared): void => {
  shared.mouth.dispose();
  shared.maps.normal?.dispose();
  shared.maps.shade?.dispose();
  shared.source.traverse((child) => {
    if (child instanceof THREE.Mesh) (child.geometry as THREE.BufferGeometry).dispose();
  });
};
