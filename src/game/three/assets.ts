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

/** Tröpfelt die Datei nur, ist nach so vielen Zeitlimits trotzdem Schluss. */
const MOST_LIMITS = 4;

/** Bricht das Warten ab, wenn so lange nichts mehr ankommt. Langsames Netz allein ist kein Grund. Kommt die Datei doch noch, räumt `drop` sie weg. */
export const inTime = <T>(start: (alive: () => void) => Promise<T>, ms: number | undefined, drop: (late: T) => void): Promise<T> => {
  if (ms === undefined) return start(() => undefined);
  return new Promise((resolve, reject) => {
    let over = false;
    let timer: ReturnType<typeof setTimeout>;
    const until = Date.now() + ms * MOST_LIMITS;
    const wait = (): void => {
      const left = until - Date.now();
      if (over || left <= 0) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        over = true;
        reject(new Error('Zeit überschritten'));
      }, Math.min(ms, left));
    };
    wait();
    start(wait).then((value) => (over ? drop(value) : resolve(value)), reject).finally(() => clearTimeout(timer));
  });
};

/** Lädt eine Textur. Fehlt sie, ist das Ergebnis null und das Spiel nutzt den Ersatz aus Code. */
export const loadTexture = async (path: string, options: TextureOptions = {}): Promise<THREE.Texture | null> => {
  try {
    const texture = await inTime(() => textures.loadAsync(assetUrl(path)), options.timeoutMs, (late) => late.dispose());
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

const RETRY_S = [5, 15, 45, 120];

/** Fehlt etwas, das dauernd zu sehen ist, kommt es in wachsenden Abständen nach. */
export const tryAgain = (attempt: number, load: () => void): void => {
  const seconds = RETRY_S[attempt];
  if (seconds !== undefined) setTimeout(load, seconds * 1000);
};

/** Zeichnet eine Karte kleiner neu, bevor sie zum ersten Mal auf die Grafikkarte kommt. */
export const shrink = (map: THREE.Texture | null, scale: number): THREE.Texture | null => {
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

/** Lädt ein Modell samt Animationen. Fehler oder Zeitüberschreitung ergeben null, nie eine Ausnahme. */
export const loadGltf = async (path: string, timeoutMs: number): Promise<GLTF | null> => {
  try {
    return await inTime((alive) => models.loadAsync(assetUrl(path), alive), timeoutMs, () => undefined);
  } catch {
    console.info(`Modell fehlt, Ersatz wird genutzt: ${path}`);
    return null;
  }
};
