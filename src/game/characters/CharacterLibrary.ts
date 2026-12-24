import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadGltf, loadTexture } from '../three/assets';
import { CharacterActor } from './CharacterActor';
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

  async create(spec: FigureSpec, look: Partial<Pick<FigureSpec, 'palette' | 'hand' | 'features'>> = {}): Promise<CharacterView> {
    const shown = { ...spec, ...look };
    const shared = await this.load(shown);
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

  private load(spec: FigureSpec): Promise<Shared> {
    const existing = this.shared.get(spec.id);
    if (existing) return existing;
    const promise = this.read(spec);
    this.shared.set(spec.id, promise);
    return promise;
  }

  private async read(spec: FigureSpec): Promise<Shared> {
    this.clips ??= loadGltf('characters/clips.glb', TIMEOUT_MS).then((gltf) => gltf?.animations ?? createFallbackClips());
    const read = async (suffix: string): Promise<[GLTF, FigureMaps] | null> => {
      const [gltf, normal, shade] = await Promise.all([
        loadGltf(`characters/${spec.id}${suffix}.glb`, TIMEOUT_MS),
        loadTexture(`characters/${spec.id}${suffix}-normal.webp`),
        loadTexture(`characters/${spec.id}${suffix}-farbe.webp`)
      ]);
      return gltf && [gltf, { normal, shade }];
    };
    const [model, clips] = await Promise.all([this.rich ? read('-hoch').then((fine) => fine ?? read('')) : read(''), this.clips]);
    const [gltf, maps] = model ?? [null, { normal: null, shade: null }];
    gltf?.scene.traverse((child) => {
      // three.js benennt eigene Attribute klein.
      if (child instanceof THREE.Mesh && child.geometry.hasAttribute('_slot')) child.geometry.setAttribute('slot', slotOf(child.geometry));
    });
    const mouth = new THREE.CanvasTexture(paintFaceAtlas(spec.features, gltf !== null));
    mouth.colorSpace = THREE.SRGBColorSpace;
    mouth.flipY = false;
    mouth.anisotropy = 4;
    return {
      source: gltf?.scene ?? createFallbackBody(spec),
      clips: clips.map((clip) => scaleHips(clip, spec.legScale)),
      mouth,
      maps,
      isFallback: gltf === null,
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
