import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEGMENTS, STEEL, fieldById, segmentAngle, type BoardSpec, type FieldId } from '../rules/board';
import { BULL_WORLD, MM } from './units';

/** Was ein Feld gerade bedeutet. Form und Farbe sagen dasselbe, so hilft es auch ohne Farbsehen. */
export type Shine = 'also' | 'later' | 'bet' | 'now';
export interface FieldSpot {
  id: FieldId;
  shine: Shine;
  /** Meint das ganze Segment, weil jeder Ring zählt. */
  whole?: boolean;
}

/** Je weiter hinten, desto weiter vorn liegt das Licht. */
const ORDER: readonly Shine[] = ['also', 'later', 'bet', 'now'];
/** Bildschirmfarben, der Shader rechnet sie nicht mehr um. */
const TINTS: Record<Shine, string> = { also: '#8dffdf', later: '#ffc43a', bet: '#b43cff', now: '#ffb400' };
/** So weit reicht der Schein über das Feld hinaus. */
const HALO_MM = 16;
const HALF_SEGMENT = Math.PI / 20;
/** Ein Ring hat keine Seitenkanten. */
const ROUND = 9;

const ringsOf = ({ mm }: BoardSpec) =>
  ({
    bull: [-99, mm.bull],
    outerBull: [mm.bull, mm.outerBull],
    single: [mm.outerBull, mm.tripleInner],
    outerSingle: [mm.tripleOuter, mm.doubleInner],
    triple: [mm.tripleInner, mm.tripleOuter],
    double: [mm.doubleInner, mm.doubleOuter]
  }) as const;

/** Innen- und Außenrand aller Teile eines Felds. Ein Einfachfeld hat zwei. */
export const partsOf = ({ id, whole = false }: Pick<FieldSpot, 'id' | 'whole'>, board: BoardSpec = STEEL): { inner: number; outer: number; middle: number; half: number }[] => {
  const { ring, segment } = fieldById(id);
  if (ring === 'miss' || segment === null) return [];
  const rings = ringsOf(board);
  const { mm } = board;
  const isBull = segment === 25;
  const bands = isBull ? [whole ? [-99, mm.outerBull] : rings[ring]] : whole ? [[mm.outerBull, mm.doubleOuter]] : ring === 'single' ? [rings.single, rings.outerSingle] : [rings[ring]];
  return bands.map(([inner, outer]) => ({ inner, outer, middle: isBull ? 0 : segmentAngle(SEGMENTS.indexOf(segment)), half: isBull ? ROUND : HALF_SEGMENT }));
};

/** Fläche des Felds samt Schein. Jede Ecke kennt ihren Ort und die Ränder des Felds, den Rest rechnet der Shader. */
const patch = ({ inner, outer, middle, half }: ReturnType<typeof partsOf>[number], shine: Shine): THREE.BufferGeometry => {
  const isRound = half === ROUND;
  const [low, high] = [Math.max(inner - HALO_MM, 0), outer + HALO_MM];
  const wide = isRound ? Math.PI : Math.min(half + HALO_MM / Math.max(inner, 20), Math.PI);
  const geometry = new THREE.RingGeometry(low * MM, high * MM, isRound ? 48 : 16, 1, middle - wide, 2 * wide);
  const { position } = geometry.attributes;
  const [at, look, tint] = [new Float32Array(position.count * 4), new Float32Array(position.count * 2), new Float32Array(position.count * 3)];
  const [cos, sin] = [Math.cos(middle), Math.sin(middle)];
  const colour = new THREE.Color().setStyle(TINTS[shine], THREE.LinearSRGBColorSpace);
  for (let i = 0; i < position.count; i += 1) {
    // Gedreht, sodass die Feldmitte auf der x-Achse liegt.
    const [x, y] = [position.getX(i) / MM, position.getY(i) / MM];
    at.set([x * cos + y * sin, y * cos - x * sin, inner, outer], i * 4);
    look.set([half, ORDER.indexOf(shine)], i * 2);
    tint.set([colour.r, colour.g, colour.b], i * 3);
  }
  geometry.setAttribute('at', new THREE.BufferAttribute(at, 4));
  geometry.setAttribute('look', new THREE.BufferAttribute(look, 2));
  geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  return geometry;
};

export const fieldLightMaterial = (): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, beat: { value: 0.7 } },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec4 at;
      attribute vec2 look;
      attribute vec3 tint;
      varying vec4 vAt;
      varying vec2 vLook;
      varying vec3 vTint;
      void main() {
        vAt = at;
        vLook = look;
        vTint = tint;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform float beat;
      varying vec4 vAt;
      varying vec2 vLook;
      varying vec3 vTint;
      vec4 over(vec4 below, vec3 colour, float alpha) {
        return vec4(colour * alpha + below.rgb * (1.0 - alpha), alpha + below.a * (1.0 - alpha));
      }
      void main() {
        float r = length(vAt.xy);
        float turn = atan(vAt.y, vAt.x);
        float along = turn * r;
        // Abstand zum Feldrand in Millimetern, innen negativ
        float dr = max(vAt.z - r, r - vAt.w);
        float dt = (abs(turn) - vLook.x) * r;
        float d = length(max(vec2(dr, dt), 0.0)) + min(max(dr, dt), 0.0);
        float soft = max(fwidth(d), 0.05);
        float isNow = step(2.5, vLook.y);
        float isBet = step(1.5, vLook.y) - isNow;
        float isAlso = 1.0 - step(0.5, vLook.y);
        float strong = max(isNow, isBet);
        float inside = smoothstep(soft, -soft, d);
        float pulse = mix(1.0, beat, strong);

        // Schein auf die Felder daneben
        float halo = exp(-max(d, 0.0) / mix(1.6, 5.2, strong)) * smoothstep(${HALO_MM.toFixed(1)}, 6.0, d) * (1.0 - inside);
        vec4 light = vec4(vTint * halo * mix(0.35, 0.85, strong) * pulse, halo * mix(0.12, 0.42, strong));

        // Schmaler Schatten, damit sich der Rand auch von hellen Feldern abhebt
        light = over(light, vec3(0.05, 0.02, 0.0), smoothstep(soft, -soft, abs(d - 0.7) - 0.7) * 0.6);

        // Licht im Feld: am Rand am hellsten, in der Mitte klar gefärbt. Andere Möglichkeiten haben nur den Rand, eine Fläche würde auf Rot und Grün trüb.
        float edge = exp(min(d, 0.0) / mix(1.8, 3.2, strong));
        float fill = isNow * mix(0.78, 0.96, pulse) + isBet * mix(0.88, 0.97, pulse) + (1.0 - strong) * (1.0 - isAlso) * 0.8 * edge * edge;
        vec3 colour = mix(vTint, vec3(1.0, 0.97, 0.86), isNow * (0.12 + 0.34 * edge * pulse) + isBet * 0.12 * edge);
        // Ab und zu wandert ein weicher Glanz hindurch
        float sweep = fract((along + r) / 150.0 - time * 0.4);
        colour += (isNow * 0.4 + isBet * 0.22) * smoothstep(0.0, 0.07, sweep) * smoothstep(0.14, 0.07, sweep);
        light = over(light, min(colour, 1.0), inside * fill);

        // Heller Rand, bei anderen Möglichkeiten gestrichelt
        float width = 1.3 + 0.4 * strong + 0.3 * isAlso;
        float frame = smoothstep(soft, -soft, abs(d + width * 0.5) - width * 0.5);
        float dash = smoothstep(0.66, 0.6, fract((dr > dt ? along : r) / 8.5 + 0.3));
        frame *= mix(1.0, dash, isAlso);
        light = over(light, mix(vTint, vec3(1.0, 0.98, 0.9), mix(0.3, 0.75, strong)), frame);
        gl_FragColor = light;
      }`
  });

const BEAT_MS = 1150;

/** Beleuchtet Felder auf der Scheibe: das nächste Ziel, den Weg danach, andere Möglichkeiten und das Feld einer Wette. Darts und Hand bleiben davor. */
export class FieldLight {
  private readonly material = fieldLightMaterial();
  readonly object = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
  /** Ohne Pulsieren bei „Weniger Bewegung“. */
  calm = false;
  private key = '';
  private ageMs = 0;

  constructor() {
    this.object.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z + 0.0025);
    this.object.renderOrder = 5;
    this.object.visible = false;
  }

  set(spots: readonly FieldSpot[]): void {
    const key = spots.map(({ id, shine, whole }) => `${id}:${shine}:${whole === true}`).join();
    if (key === this.key) return;
    this.key = key;
    const sorted = [...spots].sort((a, b) => ORDER.indexOf(a.shine) - ORDER.indexOf(b.shine));
    const patches = sorted.flatMap((spot) => partsOf(spot).map((part) => patch(part, spot.shine)));
    if (patches.length === 0) return void (this.key = '');
    this.object.geometry.dispose();
    this.object.geometry = mergeGeometries(patches);
    for (const one of patches) one.dispose();
  }

  update(dtMs: number, visible: boolean): void {
    this.object.visible = visible && this.key !== '';
    if (this.calm) return void (this.material.uniforms.beat.value = 0.8);
    this.ageMs += dtMs;
    this.material.uniforms.time.value = (this.ageMs / 1000) % 1000;
    this.material.uniforms.beat.value = 0.62 + 0.38 * Math.sin((this.ageMs / BEAT_MS) * 2 * Math.PI);
  }
}

/** Der Weg auf null. Das Feld einer Wette behält immer seine eigene Farbe. */
export const finishSpots = (marks: { now: FieldId; later: readonly FieldId[]; also: readonly FieldId[] } | null, bet: FieldId | null): FieldSpot[] => {
  const spots: FieldSpot[] = marks ? [{ id: marks.now, shine: 'now' }, ...marks.later.map((id): FieldSpot => ({ id, shine: 'later' })), ...marks.also.map((id): FieldSpot => ({ id, shine: 'also' }))] : [];
  return bet ? [...spots.filter(({ id }) => id !== bet), { id: bet, shine: 'bet' }] : spots;
};
