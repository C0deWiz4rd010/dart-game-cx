import * as THREE from 'three';
import { haloMaterial, soft } from './RoomGlow';

/** Leinwand über dem Portal, Lage wie in `palast.py`. */
const SCREEN = { x: 0, y: 4.72, z: 13.24, w: 5.36, h: 1.2 };
const PIXELS = { w: 1072, h: 240 };
const FONT = '"Segoe UI", system-ui, sans-serif';
/** Scheinwerfer an der vorderen Lichtbrücke: Platz, Farbe und eigener Takt. */
const BEAMS = [
  { x: -4.2, colour: '#5a3c14', phase: 0 },
  { x: -1.4, colour: '#3a2450', phase: 1.9 },
  { x: 1.4, colour: '#3a2450', phase: 3.4 },
  { x: 4.2, colour: '#5a3c14', phase: 5.1 }
];
const BEAM = { y: 4.6, z: 5, length: 7.5, wide: 0.75 };
const PUFFS = 26;

/** Lichtkegel als Fächer zum Laufsteg hin: in der Mitte hell, an den Rändern und unten verschwunden. */
const cone = (): THREE.BufferGeometry => {
  const rows = [[0, 0.05, 0.9], [0.45, 0.5, 0.5], [1, 1, 0]] as const;
  const position: number[] = [];
  const colour: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  rows.forEach(([down, wide, light], row) => {
    for (const side of [-1, 0, 1]) {
      position.push(side * wide * BEAM.wide, -down * BEAM.length, 0);
      const c = side === 0 ? light : 0;
      colour.push(c, c, c);
      uv.push(0.5, 0.5);
    }
    if (row === 0) return;
    const at = (row - 1) * 3;
    for (const i of [at, at + 1]) index.push(i, i + 3, i + 1, i + 1, i + 3, i + 4);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
};

/** Was beim Einmarsch im Palast dazukommt: der Name auf der Leinwand, wandernde Lichtkegel und Nebel aus dem Portal. */
export class PalaceShow {
  readonly group = new THREE.Group();
  private readonly canvas = document.createElement('canvas');
  private readonly screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly beams: THREE.Mesh[];
  private readonly fog: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private ms = 0;

  constructor() {
    this.canvas.width = PIXELS.w;
    this.canvas.height = PIXELS.h;
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    this.screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
    // Man liest sie von der Bühne aus.
    this.screen.rotation.y = Math.PI;
    const shape = cone();
    this.beams = BEAMS.map(({ x, colour }) => {
      const material = haloMaterial(soft());
      material.color.set(colour);
      const beam = new THREE.Mesh(shape, material);
      beam.position.set(x, BEAM.y, BEAM.z);
      return beam;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3));
    this.fog = new THREE.Points(geometry, new THREE.PointsMaterial({ map: soft(), color: '#6a5a4c', size: 1.9, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.fog.frustumCulled = false;
    this.group.add(this.screen, ...this.beams, this.fog);
    this.group.visible = false;
  }

  /** Schreibt den Namen und den Sponsor auf die Leinwand und lässt Licht und Nebel los. */
  show(name: string, sponsor: string): void {
    const pen = this.canvas.getContext('2d');
    if (pen) {
      const ground = pen.createLinearGradient(0, 0, PIXELS.w, 0);
      for (const [at, colour] of [[0, '#3a0a1c'], [0.5, '#8a1c36'], [1, '#3a0a1c']] as const) ground.addColorStop(at, colour);
      pen.fillStyle = ground;
      pen.fillRect(0, 0, PIXELS.w, PIXELS.h);
      pen.strokeStyle = '#ffcf6e';
      pen.lineWidth = 6;
      pen.strokeRect(12, 12, PIXELS.w - 24, PIXELS.h - 24);
      pen.fillStyle = '#ffe6a8';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      let size = 132;
      do {
        size -= 6;
        pen.font = `800 ${size}px ${FONT}`;
      } while (size > 40 && pen.measureText(name).width > PIXELS.w - 120);
      pen.fillText(name, PIXELS.w / 2, PIXELS.h / 2 - 16);
      pen.fillStyle = '#ffcf6e';
      pen.font = `600 34px ${FONT}`;
      pen.fillText(sponsor, PIXELS.w / 2, PIXELS.h - 46, PIXELS.w - 120);
      (this.screen.material.map as THREE.CanvasTexture).needsUpdate = true;
    }
    this.ms = 0;
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
  }

  /** Auf schwachen Geräten fehlt der Nebel, er füllt viele Bildpunkte. */
  update(dtMs: number, withFog: boolean): void {
    if (!this.group.visible) return;
    this.ms += dtMs;
    const t = this.ms / 1000;
    this.beams.forEach((beam, i) => {
      const { phase } = BEAMS[i];
      beam.rotation.set(-0.5 + 0.35 * Math.sin(t * 0.9 + phase), 0, 0.55 * Math.sin(t * 1.2 + phase * 1.7));
    });
    this.fog.visible = withFog;
    if (!withFog) return;
    const spots = this.fog.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < PUFFS; i += 1) {
      // Aus dem Portal nach vorn und zu den Seiten, dann von vorn.
      const life = (t * 0.16 + i / PUFFS) % 1;
      const side = Math.sin(i * 12.9) * 1.5;
      spots.setXYZ(i, side * (0.4 + life), 0.15 + 0.25 * life + 0.08 * Math.sin(t + i), 13 - 7 * life);
    }
    spots.needsUpdate = true;
  }
}
