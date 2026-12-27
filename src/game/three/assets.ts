import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

/** Adresse einer Datei aus public/assets, auch wenn das Spiel in einem Unterordner liegt. */
export const assetUrl = (path: string): string => `${import.meta.env.BASE_URL}assets/${path}`;

const textures = new THREE.TextureLoader();
/** Feste Modelle sind mit `tools/glb.mjs` gepackt. */
const models = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export interface TextureOptions {
  srgb?: boolean;
  repeat?: boolean;
  anisotropy?: number;
  /** Danach gilt die Datei als fehlend. Bei abgerissenem Funknetz meldet der Browser sonst minutenlang nichts. */
  timeoutMs?: number;
}

/** Bricht das Warten ab. Kommt die Datei doch noch, räumt `drop` sie weg. */
const inTime = <T>(load: Promise<T>, ms: number | undefined, drop: (late: T) => void): Promise<T> => {
  if (ms === undefined) return load;
  return new Promise((resolve, reject) => {
    let over = false;
    const timer = setTimeout(() => {
      over = true;
      reject(new Error('Zeit überschritten'));
    }, ms);
    load.then((value) => (over ? drop(value) : resolve(value)), reject).finally(() => clearTimeout(timer));
  });
};

/** Lädt eine Textur. Fehlt sie, ist das Ergebnis null und das Spiel nutzt den Ersatz aus Code. */
export const loadTexture = async (path: string, options: TextureOptions = {}): Promise<THREE.Texture | null> => {
  try {
    const texture = await inTime(textures.loadAsync(assetUrl(path)), options.timeoutMs, (late) => late.dispose());
    // Entpackt nebenher. Sonst geschieht das beim Hochladen, und so lange steht das Spiel.
    await (texture.image as HTMLImageElement).decode?.().catch(() => undefined);
    texture.colorSpace = options.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = options.anisotropy ?? 4;
    if (options.repeat) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
    }
    return texture;
  } catch {
    console.info(`Textur fehlt, Ersatz wird genutzt: ${path}`);
    return null;
  }
};

/** Lädt ein Modell samt Animationen. Fehler oder Zeitüberschreitung ergeben null, nie eine Ausnahme. */
export const loadGltf = async (path: string, timeoutMs: number): Promise<GLTF | null> => {
  try {
    return await inTime(models.loadAsync(assetUrl(path)), timeoutMs, () => undefined);
  } catch {
    console.info(`Modell fehlt, Ersatz wird genutzt: ${path}`);
    return null;
  }
};
