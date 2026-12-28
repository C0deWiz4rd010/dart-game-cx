import * as THREE from 'three';
import { SOFT } from '../rules/board';
import { DARK_LAMP, LAMP_SLOTS, NUMBER_LAMP, lampAt } from '../rules/lamps';
import { LightDesk } from '../flow/lightShow';
import { DotScreen, SCREEN_H, SCREEN_W } from '../flow/dotScreen';
import { TubeScreen } from '../flow/tube/tubeScreen';
import { sheetOf } from '../systems/pixels';
import { mapScale, startTier } from '../systems/responsive';
import { loadGltf, loadTexture, shrink, tryAgain } from './assets';
import { ARC_STEPS, NIGHT_PALETTES, SOFT_PALETTES, buildFaceGeometry, buildNumberGeometry, buildWireGeometry, createNumberTexture, type PaletteId } from './boardGeometry';
import { TubeCanvas } from './TubeCanvas';
import { BULL_WORLD, MM } from './units';

const TIMEOUT_MS = 10000;
/** Glasfläche der Anzeige aus tools/blender/edart.py, knapp davor. */
export const SCREEN = { x: 0.235, low: 2.076, high: 2.184, z: 0.0538, lean: 0.1 };
/** Runde Röhre der NACHTSCHICHT aus tools/blender/nachtschicht.py. */
export const TUBE = { y: 2.232, r: 0.136, z: 0.092 };

export type MachineSkin = 'strike' | 'nacht';
/** Woraus die beiden Automaten bestehen. Lochscheibe und Relief teilen sie sich. */
const SKINS = {
  strike: { model: 'board/edart.glb', atlas: 'room/edart-kasten.webp', palettes: SOFT_PALETTES, wires: '#17181f', glow: '#25b9f5', shell: '#12142a' },
  nacht: { model: 'board/nacht.glb', atlas: 'room/nacht-kasten.webp', palettes: NIGHT_PALETTES, wires: '#7a48ff', glow: '#ff46d6', shell: '#140a24' }
} as const;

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

/** Mitte jeder Ziffer, gemessen vom Bull aus. Daran wandert sie weiter, wenn sich der Zahlenring dreht, und bleibt dabei aufrecht. */
const middles = (position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, lamps: Float32Array, y0: number): Float32Array => {
  const box = new Map<number, [number, number, number, number]>();
  lamps.forEach((lamp, i) => {
    const [x, y] = [position.getX(i), position.getY(i) - y0];
    const [a, b, c, d] = box.get(lamp) ?? [x, x, y, y];
    box.set(lamp, [Math.min(a, x), Math.max(b, x), Math.min(c, y), Math.max(d, y)]);
  });
  return Float32Array.from({ length: lamps.length * 2 }, (_, i) => {
    const [a, b, c, d] = box.get(lamps[Math.floor(i / 2)]) as [number, number, number, number];
    return i % 2 === 0 ? (a + b) / 2 : (c + d) / 2;
  });
};

/** Gibt einem Material die Farbe seiner Lampe. Alle Lampen stecken in einer Textur, das bleibt ein Zeichenaufruf. */
const wire = <T extends THREE.Material>(material: T, lamps: THREE.Texture, glow: string, turn?: THREE.IUniform<number>): T => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lamps = { value: lamps };
    if (turn) shader.uniforms.turn = turn;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float lamp;\nuniform sampler2D lamps;\nvarying vec3 vLamp;${turn ? '\nattribute vec2 middle;\nuniform float turn;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat slot = lamp;${turn ? TURNED : ''}\nvLamp = texture2D(lamps, vec2((slot + 0.5) / ${LAMP_SLOTS}.0, 0.5)).rgb;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLamp;').replace('#include <opaque_fragment>', `${glow}\n#include <opaque_fragment>`);
  };
  return material;
};


/** Dreht die Ziffern um das Bull. Hinter jeder Ziffer leuchtet die Lampe des Platzes, an dem sie gerade steht. */
const TURNED = `
float bend = turn * ${(Math.PI / 10).toFixed(7)};
transformed.xy += mat2(cos(bend), sin(bend), -sin(bend), cos(bend)) * middle - middle;
slot = ${NUMBER_LAMP}.0 + mod(lamp - ${NUMBER_LAMP}.0 - floor(turn + 0.5) + 2000.0, 20.0);`;

/** Ein Automat, „STRIKE-O-MAT“ oder „NACHTSCHICHT“: Lochscheibe mit Lampen, Gehäuse und Punktanzeige in fünf Zeichenaufrufen. */
export class LedBoard {
  readonly group = new THREE.Group();
  readonly desk = new LightDesk();
  /** Punktanzeige oder runde Röhre. */
  readonly screen: DotScreen | TubeScreen;
  readonly tube: TubeCanvas | null;
  readonly ready: Promise<void>;
  private readonly lamps = new THREE.DataTexture(this.desk.out, LAMP_SLOTS, 1, THREE.RGBAFormat, THREE.FloatType);
  private readonly turn: THREE.IUniform<number> = { value: 0 };
  private readonly picture: THREE.Texture;
  private readonly faceMaterial = wire(
    new THREE.MeshStandardMaterial({ color: '#8b8d96', vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 0.5 }),
    this.lamps,
    // Weißes Licht zeigt die Farbe des Kunststoffs. Farbiges Licht überstrahlt sie, auch auf dunklen Feldern.
    'float lampTop = max(vLamp.r, max(vLamp.g, vLamp.b));\nfloat pure = lampTop > 0.0 ? smoothstep(0.25, 0.7, 1.0 - min(vLamp.r, min(vLamp.g, vLamp.b)) / lampTop) : 0.0;\nvec3 shell = vec3(1.0);\n#ifdef USE_MAP\nshell = texture2D(map, vMapUv).rgb;\n#endif\noutgoingLight += vLamp * shell * mix(vColor.rgb * 1.5, vec3(1.0), pure);'
  );
  private readonly wireMaterial: THREE.MeshStandardMaterial;
  private readonly numberMaterial = wire(new THREE.MeshBasicMaterial({ map: createNumberTexture(), transparent: true, toneMapped: false }), this.lamps, 'outgoingLight = outgoingLight * (vLamp * 1.5 + 0.05);', this.turn);
  private readonly face: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly wires: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly numbers: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private cabinet: THREE.Object3D;
  /** Die Anzeige im Raum. Sie ruht, wenn sie flach vor der Scheibe hängt. */
  readonly glass: THREE.Mesh;
  private palette: PaletteId = 'classic';
  private isSharp = false;
  private readonly palettes: typeof SOFT_PALETTES;

  constructor(readonly skin: MachineSkin = 'strike') {
    const { wires, palettes } = SKINS[skin];
    this.palettes = palettes;
    this.wireMaterial = new THREE.MeshStandardMaterial({ color: wires, roughness: 0.38, metalness: 0, ...(skin === 'nacht' && { emissive: wires, emissiveIntensity: 0.55 }) });
    this.wires = new THREE.Mesh(buildWireGeometry(SOFT), this.wireMaterial);
    if (skin === 'nacht') {
      this.screen = new TubeScreen();
      this.tube = new TubeCanvas(this.screen);
      this.picture = new THREE.CanvasTexture(this.tube.el);
      this.glass = this.createTube();
      this.desk.digits = [0.5, 0.34, 1.15];
    } else {
      const dots = new DotScreen();
      this.screen = dots;
      this.tube = null;
      this.picture = new THREE.DataTexture(dots.pixels, SCREEN_W, SCREEN_H, THREE.RGBAFormat, THREE.UnsignedByteType);
      this.glass = this.createScreen();
    }
    this.face = new THREE.Mesh(this.faceGeometry(), this.faceMaterial);
    const digits = buildNumberGeometry(SOFT);
    this.nameDigits(digits, 0);
    this.numbers = new THREE.Mesh(digits, this.numberMaterial);
    for (const mesh of [this.face, this.wires, this.numbers]) mesh.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
    this.cabinet = this.createFallbackCabinet();
    this.group.add(this.face, this.wires, this.numbers, this.cabinet, this.glass);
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
    if (this.screen instanceof TubeScreen) this.turn.value = this.screen.turn;
    if (!this.screen.update(dtMs)) return;
    this.tube?.paint();
    this.picture.needsUpdate = true;
  }

  private nameDigits(geometry: THREE.BufferGeometry, y0: number): void {
    const position = geometry.getAttribute('position');
    const lamps = lampsOfNumbers(position, y0);
    geometry.setAttribute('lamp', new THREE.BufferAttribute(lamps, 1));
    geometry.setAttribute('middle', new THREE.BufferAttribute(middles(position, lamps, y0), 2));
  }

  private faceGeometry(): THREE.BufferGeometry {
    const { geometry } = buildFaceGeometry(this.palettes[this.palette], SOFT);
    geometry.setAttribute('lamp', new THREE.BufferAttribute(lampsOfFace(geometry.getAttribute('position').count), 1));
    return geometry;
  }

  private createScreen(): THREE.Mesh {
    this.picture.colorSpace = THREE.SRGBColorSpace;
    this.picture.magFilter = this.picture.minFilter = THREE.LinearFilter;
    this.picture.needsUpdate = true;
    const material = new THREE.ShaderMaterial({
      uniforms: { dots: { value: this.picture }, size: { value: new THREE.Vector2(SCREEN_W, SCREEN_H) } },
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

  /** Gewölbtes Glas: Das Bild sitzt auf einer flachen Kuppel, der Rand wird dunkler. */
  private createTube(): THREE.Mesh {
    this.picture.colorSpace = THREE.SRGBColorSpace;
    const steps = 40;
    const geometry = new THREE.CircleGeometry(TUBE.r, steps);
    const position = geometry.getAttribute('position');
    position.setZ(0, 0.012);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: this.picture, toneMapped: false }));
    mesh.position.set(0, TUBE.y, TUBE.z);
    return mesh;
  }

  /** Schlichtes Gehäuse: eine dunkle Platte mit rundem Ausschnitt und Leuchtring. */
  private createFallbackCabinet(): THREE.Object3D {
    const { shell, glow } = SKINS[this.skin];
    const group = new THREE.Group();
    const flat = (geometry: THREE.BufferGeometry, colour: string, y: number, z: number): void => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colour, toneMapped: false }));
      mesh.position.set(0, y, z);
      group.add(mesh);
    };
    flat(new THREE.PlaneGeometry(0.69, 2.42), shell, 1.24, -0.045);
    flat(new THREE.RingGeometry(SOFT.mm.edge * MM, 0.3, 64), '#1a1b22', BULL_WORLD.y, 0.002);
    flat(new THREE.RingGeometry(0.3, 0.306, 64), glow, BULL_WORLD.y, 0.003);
    return group;
  }

  /** Die Lochscheibe aus der Nähe. Erst, wenn darauf geworfen wird: Nebenan im Raum sieht man die Löcher nicht. */
  async sharpen(attempt = 0): Promise<void> {
    if (attempt === 0 && this.isSharp) return;
    this.isSharp = true;
    const [detail, normal] = await Promise.all([
      loadTexture('board/edart-detail.webp', { anisotropy: 8, timeoutMs: TIMEOUT_MS }),
      loadTexture('board/edart-normal.webp', { anisotropy: 8, timeoutMs: TIMEOUT_MS })
    ]);
    if (!detail || !normal) tryAgain(attempt, () => void this.sharpen(attempt + 1));
    const scale = mapScale();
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
  }

  private async upgrade(attempt = 0): Promise<void> {
    const { model: body, atlas } = SKINS[this.skin];
    const [full, model, sheet] = await Promise.all([
      loadTexture(atlas, { srgb: true, anisotropy: 8, timeoutMs: TIMEOUT_MS }),
      loadGltf(body, TIMEOUT_MS),
      this.skin === 'strike' ? sheetOf('board/pit.png') : null
    ]);
    if (!full || !model || (this.skin === 'strike' && !sheet)) tryAgain(attempt, () => void this.upgrade(attempt + 1));
    if (sheet && this.screen instanceof DotScreen) this.screen.sheet = sheet;
    // Der Kasten ist mit 1536 Punkten doppelt so schwer wie mit 1024, am Handy sieht man den Unterschied nicht.
    const scale = mapScale();
    const baked = shrink(full, startTier() === 'high' ? scale : (2 / 3) * scale);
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
      this.nameDigits(geometry, BULL_WORLD.y - digits.position.y);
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
