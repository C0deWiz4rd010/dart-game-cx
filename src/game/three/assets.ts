import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

/** Adresse einer Datei aus public/assets, auch wenn das Spiel in einem Unterordner liegt. */
export const assetUrl = (path: string): string => `${import.meta.env.BASE_URL}assets/${path}`;

const textures = new THREE.TextureLoader();
const models = new GLTFLoader();

export interface TextureOptions {
  srgb?: boolean;
  repeat?: boolean;
  anisotropy?: number;
}

/** Lädt eine Textur. Fehlt sie, ist das Ergebnis null und das Spiel nutzt den Ersatz aus Code. */
export const loadTexture = async (path: string, options: TextureOptions = {}): Promise<THREE.Texture | null> => {
  try {
    const texture = await textures.loadAsync(assetUrl(path));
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
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Zeit überschritten')), timeoutMs);
    });
    return await Promise.race([models.loadAsync(assetUrl(path)), timeout]);
  } catch {
    console.info(`Modell fehlt, Ersatz wird genutzt: ${path}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
};
