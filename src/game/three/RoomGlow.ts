import * as THREE from 'three';
import type { VenueId } from '../bar/sites';

/** Lichthof einer Lampe: Mitte, Breite, Höhe, Farbe. */
type Halo = readonly [x: number, y: number, z: number, w: number, h: number, colour: string];

const HALOS: Record<VenueId, readonly Halo[]> = {
  kneipe: [
    ...[-2.7, -0.9, 0.9, 2.7].map((x): Halo => [x, 2.12, 4.8, 1.1, 1, '#a8652a']),
    [1.75, 2.63, 6.2, 2.5, 1.1, '#8a2712'],
    [-1.75, 2.63, 6.2, 1.5, 1.1, '#147a58'],
    [-2.77, 1.22, 3.3, 0.4, 0.4, '#a85a20'],
    [2.77, 1.22, 3.3, 0.4, 0.4, '#a85a20']
  ],
  halle: [
    [0, 4.22, 10, 7.6, 1.9, '#7a5a24'],
    [-2.4, 3.72, 9.95, 2.4, 0.9, '#125f80'],
    [2.4, 3.72, 9.95, 1.9, 0.9, '#7a1f3a']
  ],
  spielhalle: [
    [-3.6, 2.9, 4.5, 1.9, 0.9, '#8a6418'],
    [3.4, 2.45, 4.8, 1.8, 1, '#147a5c']
  ],
  palast: [
    [0, 6.4, 7.2, 4.2, 2, '#8a5a20'],
    [0, 4.72, 13.2, 7.4, 2.4, '#5a1a2c'],
    [0, 1.4, 13.3, 3.6, 4, '#9a5a1c']
  ],
  hafen: [
    ...[[-1.1, 4.1], [1.1, 4.1], [-2.7, 2.75], [2, 3]].map(([x, z]): Halo => [x, 2.23, z, 0.95, 0.95, '#a8682a']),
    [0, 2.44, 5.5, 3, 0.9, '#7a4a18']
  ],
  zelt: [
    // Die Schrift über der Bühne, die beiden Hopfenkränze und die vordere Lichterkette
    [0, 3.62, 12.3, 6.4, 1.9, '#8a4a1c'],
    [0, 3.3, 6.85, 2.5, 1, '#8a5a22'],
    [0, 3.25, 4.3, 2.4, 0.9, '#8a5a22'],
    ...[-3.4, -2.1, -0.7, 0.7, 2.1, 3.4].map((x): Halo => [x, 2.95 - 0.38 * (1 - (x / 4.2) ** 2), 3.8, 0.8, 0.5, '#6a4418'])
  ]
};

const DUST = 44;
/** Staub schwebt nur dort, wo er beim Zielen nicht vor den Feldern hängt: über der Scheibe und hinten im Raum. */
const DUST_ROOM = { x: [-2.4, 2.4], y: [1.1, 2.3], z: [3, 4.6] };
const DUST_LAMP = { x: [-0.45, 0.45], y: [2.02, 2.6], z: [0.15, 0.6] };

const paint = (): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ink = canvas.getContext('2d');
  if (ink) {
    const fade = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, power] of [[0, 1], [0.18, 0.62], [0.45, 0.2], [0.75, 0.04], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${power})`);
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
};

let dot: THREE.CanvasTexture | null = null;
/** Weicher Lichtfleck, für alle derselbe. */
export const soft = (): THREE.CanvasTexture => (dot ??= paint());

/** Für Lichthöfe im Raum und das Leuchten in der Hand. Beide teilen sich so den Shader. */
export const haloMaterial = (map: THREE.Texture): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });

/** Lichthöfe um Lampen und Leuchtschriften, dazu Staub in der Luft. Je ein Zeichenaufruf. */
export class RoomGlow {
  readonly group = new THREE.Group();
  private readonly map = soft();
  private readonly halos = new THREE.Mesh(
    new THREE.BufferGeometry(),
    haloMaterial(this.map)
  );
  private readonly dust: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly home: Float32Array;
  private ms = 0;

  constructor() {
    const between = ([a, b]: number[], i: number, k: number): number => a + (b - a) * ((Math.sin(i * k) * 43758.5453) % 1 + 1) / 2;
    this.home = new Float32Array(
      Array.from({ length: DUST }, (_, i) => {
        const area = i % 3 === 0 ? DUST_LAMP : DUST_ROOM;
        return [between(area.x, i + 1, 12.98), between(area.y, i + 1, 78.23), between(area.z, i + 1, 37.71)];
      }).flat()
    );
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.home.slice(), 3));
    this.dust = new THREE.Points(geometry, new THREE.PointsMaterial({ map: this.map, color: '#ffe2b0', size: 0.022, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.dust.frustumCulled = false;
    this.group.add(this.halos, this.dust);
  }

  /** `null` räumt alles weg. In der begehbaren Bar läuft man an den Lampen vorbei, dort gäben flache Lichthöfe kein gutes Bild. */
  setSite(site: VenueId | null): void {
    this.group.visible = site !== null;
    if (!site) return;
    const position: number[] = [];
    const uv: number[] = [];
    const colour: number[] = [];
    const index: number[] = [];
    const tint = new THREE.Color();
    HALOS[site].forEach(([x, y, z, w, h, hex], i) => {
      tint.set(hex);
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        position.push(x + (u - 0.5) * w, y + (v - 0.5) * h, z);
        uv.push(u, v);
        colour.push(tint.r, tint.g, tint.b);
      }
      index.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
    });
    const { geometry } = this.halos;
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    geometry.setIndex(index);
    geometry.computeBoundingSphere();
  }

  /** `power` hebt die Lichthöfe beim Jubel. Auf schwachen Geräten und bei wenig Bewegung fehlt der Staub. */
  update(dtMs: number, power: number, withDust: boolean): void {
    this.halos.material.color.setScalar(power);
    this.dust.visible = withDust;
    if (!withDust || !this.group.visible) return;
    this.ms += dtMs;
    const t = this.ms / 1000;
    const spots = this.dust.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < DUST; i += 1) {
      const [x, y, z] = [this.home[i * 3], this.home[i * 3 + 1], this.home[i * 3 + 2]];
      spots.setXYZ(i, x + 0.06 * Math.sin(t * 0.31 + i), y + 0.05 * Math.sin(t * 0.23 + i * 1.9), z + 0.05 * Math.cos(t * 0.27 + i * 0.7));
    }
    spots.needsUpdate = true;
  }
}
