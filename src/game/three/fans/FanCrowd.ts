import * as THREE from 'three';
import { mapScale, startTier } from '../../systems/responsive';
import { loadTexture, shrink } from '../assets';
import type { Mood } from '../Crowd';
import { FanBrain, type Moods } from './brain';
import halle from './halle.json';
import palast from './palast.json';
import { seatsOf, type FanSeat, type FanSite } from './seats';
import zelt from './zelt.json';

/** Lage je Bild: x, y, Breite, Höhe im Bogen, dann links, unten, Breite und Höhe in Metern. */
interface Sheet {
  size: number;
  signs: number[];
  frames: number[][][];
}
export const SHEETS = { halle, palast, zelt } as unknown as Record<FanSite, Sheet>;

const FRAMES = 7;
/** Blitzlichter und Handylampen fahren als Plätze ohne Person in denselben Zeichenaufruf mit. */
const LIGHTS = 16;

const VERTEX = /* glsl */ `
attribute vec4 seat;
attribute vec4 look;
attribute vec4 pose;
attribute vec3 dye;
attribute vec4 lamp;
uniform sampler2D places;
varying vec2 vAt;
varying vec4 vDye;
varying vec4 vLamp;
flat varying vec4 vPicA;
flat varying vec4 vPicB;
flat varying vec4 vBoxA;
flat varying vec4 vBoxB;
varying float vBlend;
void main() {
  vec3 away = cameraPosition - seat.xyz;
  vec2 side = normalize(vec2(away.z, -away.x));
  vec2 at;
  vDye = vec4(dye, look.x);
  vLamp = lamp;
  vBlend = pose.z;
  if (look.x < 0.0) {
    // Nur ein Licht
    vPicA = vPicB = vBoxA = vBoxB = vec4(0.0);
    at = (position.xy + vec2(0.0, -0.5)) * look.z;
    vAt = position.xy * 2.0 + vec2(0.0, -1.0);
  } else {
    int row = int(look.x + 0.5);
    ivec2 a = ivec2(int(pose.x + 0.5) * 2, row);
    ivec2 b = ivec2(int(pose.y + 0.5) * 2, row);
    vPicA = texelFetch(places, a, 0);
    vBoxA = texelFetch(places, a + ivec2(1, 0), 0);
    vPicB = texelFetch(places, b, 0);
    vBoxB = texelFetch(places, b + ivec2(1, 0), 0);
    vec2 low = min(vBoxA.xy, vBoxB.xy);
    vec2 high = max(vBoxA.xy + vBoxA.zw, vBoxB.xy + vBoxB.zw);
    at = mix(low, high, position.xy + vec2(0.5, 0.0));
    vAt = at;
    at.x = (at.x + look.w * max(at.y - 0.5, 0.0)) * look.y;
    at = at * look.z + vec2(0.0, pose.w);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(seat.xyz + vec3(side.x, 0.0, side.y) * at.x + vec3(0.0, at.y, 0.0), 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform sampler2D map;
uniform vec3 tint;
varying vec2 vAt;
varying vec4 vDye;
varying vec4 vLamp;
flat varying vec4 vPicA;
flat varying vec4 vPicB;
flat varying vec4 vBoxA;
flat varying vec4 vBoxB;
varying float vBlend;
/** Ein Bild des Bogens an dieser Stelle, außerhalb seines Rahmens leer. Die Karte liegt mit Deckung malgenommen auf der Grafikkarte. */
vec4 shot(vec4 pic, vec4 box) {
  vec2 q = (vAt - box.xy) / box.zw;
  vec2 inside = step(vec2(0.0), q) * step(q, vec2(1.0));
  vec4 t = texture2D(map, pic.xy + vec2(q.x, 1.0 - q.y) * pic.zw, -0.5);
  return vec4(t.rgb / pow(max(t.a, 0.02), 2.2), t.a * inside.x * inside.y);
}
void main() {
  if (vDye.w < 0.0) {
    float d = length(vAt);
    vec2 ray = abs(vAt);
    float star = exp(-d * d * 14.0) + 0.5 * exp(-ray.x * 26.0 - ray.y * 3.2) + 0.5 * exp(-ray.y * 26.0 - ray.x * 3.2);
    gl_FragColor = vec4(vLamp.rgb * star * vLamp.a * smoothstep(1.0, 0.6, d), 0.0);
  } else {
    vec4 a = shot(vPicA, vBoxA);
    vec4 b = shot(vPicB, vBoxB);
    // Erst legt sich das neue Bild über das alte, dann verschwindet das alte darunter. So wird beim Wechsel niemand durchsichtig.
    float over = b.a * min(vBlend * 2.0, 1.0);
    float under = a.a * min(2.0 - vBlend * 2.0, 1.0) * (1.0 - over);
    float alpha = over + under;
    if (alpha < 0.02) discard;
    vec3 c = (b.rgb * over + a.rgb * under) / alpha;
    // Was grün ist, bekommt die Vereinsfarbe. Der Rest behält seine.
    float key = max(c.g - max(c.r, c.b), 0.0);
    c = vec3(c.r, c.g - key, c.b) + vDye.rgb * key * 1.75;
    // Nach unten nehmen die Leute davor das Licht weg.
    c *= vLamp.rgb * tint * (vLamp.a + (1.0 - vLamp.a) * smoothstep(0.55, 1.35, vAt.y));
    gl_FragColor = vec4(c * alpha, alpha);
  }
  #include <colorspace_fragment>
}
`;

export class FanMaterial extends THREE.ShaderMaterial {
  /** Die Lichtregie malt den Raum über `color` an, siehe `painter` in room.ts. */
  readonly color = new THREE.Color(1, 1, 1);

  constructor(map: THREE.Texture | null, places: THREE.Texture | null) {
    super({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false });
    this.uniforms = { map: { value: map }, places: { value: places }, tint: { value: this.color } };
  }

  /** Gibt den Bildbogen und seine Tabelle frei. */
  release(): void {
    for (const { value } of Object.values(this.uniforms)) if (value instanceof THREE.Texture) value.dispose();
  }
}

/** Ein Viereck je Fan, dazu alles, was ihn ausmacht. */
export const fanGeometry = (count: number): THREE.InstancedBufferGeometry => {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, size] of [['seat', 4], ['look', 4], ['pose', 4], ['dye', 3], ['lamp', 4]] as const) {
    const attribute = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
    attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
  }
  geometry.instanceCount = count;
  return geometry;
};

const placesOf = ({ size, frames }: Sheet): THREE.DataTexture => {
  const data = new Float32Array(frames.length * FRAMES * 8);
  frames.forEach((fan, row) => fan.forEach((numbers, k) => data.set(numbers.map((n, i) => (i < 4 ? n / size : n)), (row * FRAMES + k) * 8)));
  const texture = new THREE.DataTexture(data, FRAMES * 2, frames.length, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return texture;
};

const MOODS: readonly Mood[] = ['cheer', 'clap', 'hush', 'slump'];
/** So schnell kommt eine Stimmung auf und so langsam legt sie sich wieder. */
const RISE_MS: Moods = { cheer: 90, clap: 160, hush: 420, slump: 200 };
const FALL_MS: Moods = { cheer: 620, clap: 480, hush: 260, slump: 620 };
/** Erst wenn die Kamera so weit gewandert ist, wird neu sortiert. */
const RESORT_M = 0.4;

interface Flash {
  ms: number;
  whole: number;
  seat: FanSeat;
}

/** Das große Publikum: echte Figuren als Bilder, jede mit eigenem Kopf. Alle zusammen sind ein Zeichenaufruf. */
export class FanCrowd {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, FanMaterial>;
  private readonly wanted: Moods = { cheer: 0, clap: 0, hush: 0, slump: 0 };
  private readonly now: Moods = { cheer: 0, clap: 0, hush: 0, slump: 0 };
  private readonly brains: FanBrain[];
  private readonly flashes: (Flash | null)[] = Array.from({ length: LIGHTS }, () => null);
  /** Reihenfolge von hinten nach vorn. */
  private order: number[];
  private readonly sortedAt = new THREE.Vector3(NaN, 0, 0);
  private readonly eye = new THREE.Vector3();

  constructor(readonly seats: readonly FanSeat[], map: THREE.Texture, sheet: Sheet, private readonly random: () => number = Math.random) {
    this.mesh = new THREE.Mesh(fanGeometry(seats.length + LIGHTS), new FanMaterial(map, placesOf(sheet)));
    this.mesh.name = 'fans';
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    // Vor allen anderen durchsichtigen Dingen, sonst lägen die Leute auf den Lichthöfen.
    this.mesh.renderOrder = -10;
    // Ein Jubel läuft von der Bühne nach hinten und zu den Seiten.
    this.brains = seats.map(({ who, x, z }) => new FanBrain(who, 30 + 38 * Math.abs(x) + 42 * Math.max(z - 4.5, 0) + 130 * who, random));
    this.order = seats.map((_, i) => i).sort((a, b) => seats[b].z - seats[a].z);
    this.mesh.onBeforeRender = (_renderer, _scene, camera) => void this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.place();
    this.pose();
  }

  set(mood: Mood, level: number): void {
    this.wanted[mood] = level;
  }

  /** `calm`: Bei „Weniger Bewegung“ stehen alle still. */
  update(dtMs: number, calm = false): void {
    for (const mood of MOODS) {
      const to = calm ? 0 : this.wanted[mood];
      this.now[mood] += (to - this.now[mood]) * (1 - Math.exp(-dtMs / (to > this.now[mood] ? RISE_MS : FALL_MS)[mood]));
    }
    this.brains.forEach((brain) => brain.update(dtMs, this.now, calm));
    if (Number.isNaN(this.sortedAt.x) || this.sortedAt.distanceTo(this.eye) > RESORT_M) this.resort();
    this.flash(dtMs, calm);
    this.pose();
  }

  get mood(): Moods {
    return { ...this.now };
  }

  /** Was die Leute gerade tun, für Tests. */
  get frames(): number[] {
    return this.brains.map(({ to }) => to);
  }

  dispose(): void {
    const { geometry, material } = this.mesh;
    material.release();
    material.dispose();
    geometry.dispose();
  }

  private resort(): void {
    this.sortedAt.copy(this.eye);
    const { x, z } = this.eye;
    const far = this.seats.map((seat) => (seat.x - x) ** 2 + (seat.z - z) ** 2);
    this.order.sort((a, b) => far[b] - far[a]);
    this.place();
  }

  /** Alles, was sich nur mit der Reihenfolge ändert. */
  private place(): void {
    const { seat, dye, lamp } = this.mesh.geometry.attributes as Record<string, THREE.InstancedBufferAttribute>;
    this.order.forEach((i, k) => {
      const one = this.seats[i];
      seat.setXYZW(k, one.x, one.y, one.z, one.who);
      dye.setXYZ(k, ...one.dye);
      lamp.setXYZW(k, ...one.light, one.row === 0 ? 0.6 : 0.3);
    });
    for (const attribute of [seat, dye, lamp]) attribute.needsUpdate = true;
  }

  private pose(): void {
    const { look, pose } = this.mesh.geometry.attributes as Record<string, THREE.InstancedBufferAttribute>;
    this.order.forEach((i, k) => {
      const { from, to, blend, lift, lean } = this.brains[i];
      const { fan, flip, size } = this.seats[i];
      look.setXYZW(k, fan, flip ? -1 : 1, size, lean);
      pose.setXYZW(k, from, to, blend, lift);
    });
    look.needsUpdate = pose.needsUpdate = true;
  }

  /** Blitzlichter im Jubel, ein paar Handylampen in der Stille vor der Entscheidung. */
  private flash(dtMs: number, calm: boolean): void {
    const { seat, look, lamp } = this.mesh.geometry.attributes as Record<string, THREE.InstancedBufferAttribute>;
    const { cheer, hush } = this.now;
    this.flashes.forEach((flash, n) => {
      const k = this.seats.length + n;
      if (flash) flash.ms -= dtMs;
      const isTorch = n < 6;
      const chance = calm ? 0 : isTorch ? hush * 0.9 : cheer * 3.2;
      if ((!flash || flash.ms <= 0) && this.random() < (chance * dtMs) / 1000) {
        const whole = isTorch ? 2600 + this.random() * 2400 : 130;
        this.flashes[n] = { ms: whole, whole, seat: this.seats[Math.floor(this.random() * this.seats.length)] };
      }
      const lit = this.flashes[n];
      const power = !lit || lit.ms <= 0 || calm ? 0 : isTorch ? Math.min(1, (lit.ms / lit.whole) * 4, (1 - lit.ms / lit.whole) * 6) * 0.55 * hush : lit.ms / lit.whole;
      if (lit) seat.setXYZW(k, lit.seat.x + 0.15, lit.seat.y + 1.62 * lit.seat.size, lit.seat.z - 0.25, 0);
      look.setXYZW(k, -1, 1, power > 0 ? (isTorch ? 0.34 : 0.95) : 0, 0);
      lamp.setXYZW(k, 1, 0.97, 0.9, power);
    });
    seat.needsUpdate = lamp.needsUpdate = true;
  }
}

export const isFanSite = (site: string): site is FanSite => site in SHEETS;

/** Lädt das Publikum eines Orts. Ohne Bilder bleibt der Saal leer, gespielt werden kann trotzdem. */
export const loadFans = async (site: FanSite, timeoutMs: number): Promise<FanCrowd | null> => {
  const sheet = SHEETS[site];
  const loaded = await loadTexture(`fans/${site}.webp`, { srgb: true, timeoutMs });
  if (!loaded) return null;
  const map = shrink(loaded, startTier() === 'high' ? 1 : mapScale() * 0.75) as THREE.Texture;
  map.flipY = false;
  map.premultiplyAlpha = true;
  map.needsUpdate = true;
  return new FanCrowd(seatsOf(site, sheet.frames.length, sheet.signs), map, sheet);
};
