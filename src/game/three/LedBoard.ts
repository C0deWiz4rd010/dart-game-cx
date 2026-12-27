import * as THREE from 'three';
import { SOFT } from '../rules/board';
import { DARK_LAMP, LAMP_SLOTS, NUMBER_LAMP, lampAt } from '../rules/lamps';
import { LightDesk } from '../flow/lightShow';
import { DotScreen, SCREEN_H, SCREEN_W } from '../flow/dotScreen';
import { mapScale, startTier } from '../systems/responsive';
import { assetUrl, loadGltf, loadTexture, shrink, tryAgain } from './assets';
import { ARC_STEPS, SOFT_PALETTES, buildFaceGeometry, buildNumberGeometry, buildWireGeometry, createNumberTexture, type PaletteId } from './boardGeometry';
import { BULL_WORLD, MM } from './units';

const TIMEOUT_MS = 10000;
/** Glasfläche der Anzeige aus tools/blender/edart.py, knapp davor. */
export const SCREEN = { x: 0.235, low: 2.076, high: 2.184, z: 0.0538, lean: 0.1 };

/** Lampe je Ecke. Die Fläche ist Ring für Ring und Segment für Segment aufgebaut. */
export const lampsOfFace = (count: number): Float32Array => {
  const lamps = new Float32Array(count).fill(DARK_LAMP);
  let at = 0;
  for (let ring = 0; ring < 6; ring += 1) {
    const corners = ARC_STEPS * (ring === 0 ? 3 : 6);
    for (let index = 0; index < 20; index += 1) {
      lamps.fill(lampAt(ring, index), at, at + corners);
      at += corners;
    }
  }
  return lamps;
};

/** Zu welcher Ziffer eine Ecke gehört, sagt ihr Winkel. */
const lampsOfNumbers = (position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, y0: number): Float32Array =>
  Float32Array.from({ length: position.count }, (_, i) => {
    const angle = Math.atan2(position.getY(i) - y0, position.getX(i));
    return NUMBER_LAMP + (((Math.round((Math.PI / 2 - angle) / (Math.PI / 10)) % 20) + 20) % 20);
  });

/** Gibt einem Material die Farbe seiner Lampe. Alle Lampen stecken in einer Textur, das bleibt ein Zeichenaufruf. */
const wire = <T extends THREE.Material>(material: T, lamps: THREE.Texture, glow: string): T => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lamps = { value: lamps };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float lamp;\nuniform sampler2D lamps;\nvarying vec3 vLamp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLamp = texture2D(lamps, vec2((lamp + 0.5) / ${LAMP_SLOTS}.0, 0.5)).rgb;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLamp;').replace('#include <opaque_fragment>', `${glow}\n#include <opaque_fragment>`);
  };
  return material;
};

const pixelsOf = async (path: string): Promise<{ width: number; data: Uint8ClampedArray } | null> => {
  const image = new Image();
  image.src = assetUrl(path);
  try {
    await image.decode();
  } catch {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ink = canvas.getContext('2d', { willReadFrequently: true });
  ink?.drawImage(image, 0, 0);
  return ink && { width: canvas.width, data: ink.getImageData(0, 0, canvas.width, canvas.height).data };
};

/** Der Automat „STRIKE-O-MAT“: Lochscheibe mit Lampen, Gehäuse und Punktanzeige in fünf Zeichenaufrufen. */
export class LedBoard {
  readonly group = new THREE.Group();
  readonly desk = new LightDesk();
  readonly screen = new DotScreen();
  readonly ready: Promise<void>;
  private readonly lamps = new THREE.DataTexture(this.desk.out, LAMP_SLOTS, 1, THREE.RGBAFormat, THREE.FloatType);
  private readonly dots = new THREE.DataTexture(this.screen.pixels, SCREEN_W, SCREEN_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  private readonly faceMaterial = wire(
    new THREE.MeshStandardMaterial({ color: '#8b8d96', vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 0.5 }),
    this.lamps,
    // Weißes Licht zeigt die Farbe des Kunststoffs. Farbiges Licht überstrahlt sie, auch auf dunklen Feldern.
    'float lampTop = max(vLamp.r, max(vLamp.g, vLamp.b));\nfloat pure = lampTop > 0.0 ? smoothstep(0.25, 0.7, 1.0 - min(vLamp.r, min(vLamp.g, vLamp.b)) / lampTop) : 0.0;\nvec3 shell = vec3(1.0);\n#ifdef USE_MAP\nshell = texture2D(map, vMapUv).rgb;\n#endif\noutgoingLight += vLamp * shell * mix(vColor.rgb * 1.5, vec3(1.0), pure);'
  );
  private readonly wireMaterial = new THREE.MeshStandardMaterial({ color: '#17181f', roughness: 0.38, metalness: 0 });
  private readonly numberMaterial = wire(new THREE.MeshBasicMaterial({ map: createNumberTexture(), transparent: true, toneMapped: false }), this.lamps, 'outgoingLight = outgoingLight * (vLamp * 1.5 + 0.05);');
  private readonly face: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly wires = new THREE.Mesh(buildWireGeometry(SOFT), this.wireMaterial);
  private readonly numbers: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private cabinet: THREE.Object3D;
  private palette: PaletteId = 'classic';

  constructor() {
    this.face = new THREE.Mesh(this.faceGeometry(), this.faceMaterial);
    const digits = buildNumberGeometry(SOFT);
    digits.setAttribute('lamp', new THREE.BufferAttribute(lampsOfNumbers(digits.getAttribute('position'), 0), 1));
    this.numbers = new THREE.Mesh(digits, this.numberMaterial);
    for (const mesh of [this.face, this.wires, this.numbers]) mesh.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
    this.cabinet = this.createFallbackCabinet();
    this.group.add(this.face, this.wires, this.numbers, this.cabinet, this.createScreen());
    this.lamps.needsUpdate = true;
    this.ready = this.upgrade();
  }

  setPalette(id: PaletteId): void {
    this.desk.colourblind = this.screen.colourblind = id === 'colorblind';
    if (id === this.palette) return;
    this.palette = id;
    this.face.geometry.dispose();
    this.face.geometry = this.faceGeometry();
  }

  update(dtMs: number, calm: boolean): void {
    this.desk.calm = this.screen.calm = calm;
    this.desk.update(dtMs);
    this.lamps.needsUpdate = true;
    if (this.screen.update(dtMs)) this.dots.needsUpdate = true;
  }

  private faceGeometry(): THREE.BufferGeometry {
    const { geometry } = buildFaceGeometry(SOFT_PALETTES[this.palette], SOFT);
    geometry.setAttribute('lamp', new THREE.BufferAttribute(lampsOfFace(geometry.getAttribute('position').count), 1));
    return geometry;
  }

  private createScreen(): THREE.Mesh {
    this.dots.colorSpace = THREE.SRGBColorSpace;
    this.dots.magFilter = this.dots.minFilter = THREE.LinearFilter;
    this.dots.needsUpdate = true;
    const material = new THREE.ShaderMaterial({
      uniforms: { dots: { value: this.dots }, size: { value: new THREE.Vector2(SCREEN_W, SCREEN_H) } },
      vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // Aus der Nähe sieht man runde Punkte. Von weitem verschwimmen sie, sonst flimmert es.
      fragmentShader: `uniform sampler2D dots; uniform vec2 size; varying vec2 vUv;
void main() {
  vec2 p = vUv * size;
  float w = max(fwidth(p.x), fwidth(p.y));
  float far = smoothstep(0.35, 0.8, w);
  vec3 lit = texture2D(dots, mix((floor(p) + 0.5) / size, vUv, far)).rgb;
  float disc = 1.0 - smoothstep(0.42 - 0.5 * w, 0.42 + 0.5 * w, length(fract(p) - 0.5));
  gl_FragColor = vec4((lit + 0.012) * mix(disc * 1.25, 0.85, far), 1.0);
  #include <colorspace_fragment>
}`
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.x * 2, SCREEN.high - SCREEN.low), material);
    mesh.position.set(0, (SCREEN.low + SCREEN.high) / 2, SCREEN.z + 0.006);
    mesh.rotation.x = Math.atan(SCREEN.lean);
    return mesh;
  }

  /** Schlichtes Gehäuse: eine dunkle Platte mit rundem Ausschnitt und Leuchtring. */
  private createFallbackCabinet(): THREE.Object3D {
    const group = new THREE.Group();
    const flat = (geometry: THREE.BufferGeometry, colour: string, y: number, z: number): void => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colour, toneMapped: false }));
      mesh.position.set(0, y, z);
      group.add(mesh);
    };
    flat(new THREE.PlaneGeometry(0.69, 2.42), '#12142a', 1.24, -0.045);
    flat(new THREE.RingGeometry(SOFT.mm.edge * MM, 0.3, 64), '#1a1b22', BULL_WORLD.y, 0.002);
    flat(new THREE.RingGeometry(0.3, 0.306, 64), '#25b9f5', BULL_WORLD.y, 0.003);
    return group;
  }

  private async upgrade(attempt = 0): Promise<void> {
    const [detail, normal, full, model, sheet] = await Promise.all([
      loadTexture('board/edart-detail.webp', { anisotropy: 8, timeoutMs: TIMEOUT_MS }),
      loadTexture('board/edart-normal.webp', { anisotropy: 8, timeoutMs: TIMEOUT_MS }),
      loadTexture('room/edart-kasten.webp', { srgb: true, anisotropy: 8, timeoutMs: TIMEOUT_MS }),
      loadGltf('board/edart.glb', TIMEOUT_MS),
      pixelsOf('board/pit.png')
    ]);
    if (!detail || !normal || !full || !model || !sheet) tryAgain(attempt, () => void this.upgrade(attempt + 1));
    if (sheet) this.screen.sheet = sheet;
    // Der Kasten ist mit 1536 Punkten doppelt so schwer wie mit 1024, am Handy sieht man den Unterschied nicht.
    const scale = mapScale();
    const baked = shrink(full, startTier() === 'high' ? scale : (2 / 3) * scale);
    if (detail) {
      this.faceMaterial.map?.dispose();
      this.faceMaterial.map = shrink(detail, scale);
    }
    if (normal) {
      this.faceMaterial.normalMap?.dispose();
      this.faceMaterial.normalMap = shrink(normal, scale);
    }
    this.faceMaterial.normalScale.set(0.9, 0.9);
    this.faceMaterial.needsUpdate = true;
    const part = (name: string): THREE.Mesh | null => {
      const mesh = model?.scene.getObjectByName(name);
      if (!(mesh instanceof THREE.Mesh)) return null;
      (mesh.material as THREE.Material).dispose();
      return mesh;
    };
    const [box, bars, digits] = [part('kasten'), part('geo_stege'), part('geo_ziffern')];
    if (box && baked) {
      baked.flipY = false;
      box.material = new THREE.MeshBasicMaterial({ map: baked, toneMapped: false });
      this.cabinet.removeFromParent();
      this.cabinet.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const material = child.material as THREE.MeshBasicMaterial;
        (child.geometry as THREE.BufferGeometry).dispose();
        material.map?.dispose();
        material.dispose();
      });
      this.group.add((this.cabinet = box));
    } else baked?.dispose();
    if (bars) {
      this.wires.geometry.dispose();
      this.wires.geometry = bars.geometry as THREE.BufferGeometry;
      this.wires.position.copy(bars.position);
    }
    if (digits) {
      const geometry = digits.geometry as THREE.BufferGeometry;
      geometry.setAttribute('lamp', new THREE.BufferAttribute(lampsOfNumbers(geometry.getAttribute('position'), BULL_WORLD.y - digits.position.y), 1));
      this.numbers.geometry.dispose();
      this.numbers.geometry = geometry;
      this.numbers.position.copy(digits.position);
      this.numberMaterial.map?.dispose();
      this.numberMaterial.map = null;
      this.numberMaterial.transparent = false;
      this.numberMaterial.needsUpdate = true;
    }
  }
}
