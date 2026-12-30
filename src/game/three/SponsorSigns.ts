import * as THREE from 'three';
import { BRANDS, SIGNS, hasRing, isSponsored, ringText, type BrandId, type Occasion, type RingSite, type Sign, type SignKind } from '../bar/sponsors';
import type { VenueId } from '../bar/sites';
import { pictureUrl } from '../../ui/picture';
import { sponsorsText } from '../../ui/texts/sponsors';

const DISPLAY = "'Barlow Condensed', 'Avenir Next Condensed', 'Roboto Condensed', Bahnschrift, 'Arial Narrow', system-ui, sans-serif";
/** Bildpunkte je Schild. */
const PIXELS: Record<SignKind, readonly [number, number]> = { plakat: [256, 333], bande: [768, 104], fahne: [256, 512] };
/** Der Filzring zwischen den beiden Leisten, Maße wie in `room.py`. */
const RING = { y: 1.73, z: -0.0045, inner: 0.264, outer: 0.316, steps: 96 };
const STRIP = { w: 3072, h: 88 };
const RING_INK: Record<RingSite, string> = { halle: '#dfe8ff', palast: '#f2cf86', zelt: '#ffe6bd', kneipe: '#e3c98a', hafen: '#eadfc0' };
const CREAM = '#fff6e2';

type Pen = CanvasRenderingContext2D;

/** Größte Schrift, mit der die Zeile in die Breite passt. */
const fit = (pen: Pen, text: string, size: number, wide: number, weight = 700): number => {
  let px = size;
  do {
    pen.font = `${weight} ${px}px ${DISPLAY}`;
    px -= 1;
  } while (px > 8 && pen.measureText(text).width > wide);
  return px + 1;
};

const paintPoster = (pen: Pen, brand: BrandId, art: CanvasImageSource | null, w: number, h: number): void => {
  const { ground, band, ink } = BRANDS[brand];
  const { name, trade, slogan, small } = sponsorsText.brands[brand];
  const mid = w / 2;
  pen.fillStyle = ground;
  pen.fillRect(0, 0, w, h);
  const shine = pen.createRadialGradient(mid, h * 0.42, 4, mid, h * 0.42, w * 0.6);
  shine.addColorStop(0, 'rgba(255,255,255,0.75)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = shine;
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = band;
  pen.fillRect(0, 0, w, h * 0.19);
  pen.fillRect(0, h * 0.93, w, h * 0.07);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = CREAM;
  fit(pen, name, w * 0.19, w * 0.9);
  pen.fillText(name, mid, h * 0.075);
  fit(pen, trade, w * 0.085, w * 0.8, 600);
  pen.fillText(trade, mid, h * 0.153);
  fit(pen, small, w * 0.06, w * 0.9, 600);
  pen.fillText(small, mid, h * 0.967);
  const size = Math.min(w * 0.82, h * 0.47);
  if (art) pen.drawImage(art, mid - size / 2, h * 0.21, size, size);
  pen.fillStyle = ink;
  slogan.forEach((line, i) => {
    fit(pen, line, w * 0.145, w * 0.92);
    pen.fillText(line, mid, h * (0.755 + i * 0.1));
  });
};

const paintBoard = (pen: Pen, brand: BrandId, art: CanvasImageSource | null, w: number, h: number): void => {
  const { ground, band } = BRANDS[brand];
  const { name, slogan } = sponsorsText.brands[brand];
  pen.fillStyle = band;
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = ground;
  pen.fillRect(0, 0, w, h * 0.07);
  pen.fillRect(0, h * 0.93, w, h * 0.07);
  if (art) pen.drawImage(art, w * 0.012, h * 0.04, h * 0.92, h * 0.92);
  pen.textBaseline = 'middle';
  pen.textAlign = 'left';
  pen.fillStyle = CREAM;
  const from = w * 0.155;
  fit(pen, name, h * 0.7, w * 0.34);
  pen.fillText(name, from, h * 0.53);
  const after = from + pen.measureText(name).width + w * 0.035;
  pen.fillStyle = ground;
  const line = slogan.join(' ');
  fit(pen, line, h * 0.52, w * 0.975 - after, 600);
  pen.fillText(line, after, h * 0.54);
};

const PAINT: Record<SignKind, typeof paintPoster> = { plakat: paintPoster, bande: paintBoard, fahne: paintPoster };

/** Alle Schilder eines Raums in einem Netz mit einem Bild, das kostet einen Zeichenaufruf. */
const build = (signs: readonly Sign[], art: ReadonlyMap<BrandId, CanvasImageSource>, scale: number): THREE.Mesh | null => {
  const [pw, ph] = PIXELS[signs[0].kind].map((n) => Math.round(n * scale));
  // Banden liegen untereinander, alles Hochkante nebeneinander.
  const down = pw > ph;
  const canvas = document.createElement('canvas');
  canvas.width = down ? pw : pw * signs.length;
  canvas.height = down ? ph * signs.length : ph;
  const pen = canvas.getContext('2d');
  if (!pen) return null;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  signs.forEach(({ kind, brand, at, w, h }, i) => {
    const [px, py] = down ? [0, ph * i] : [pw * i, 0];
    pen.save();
    pen.translate(px, py);
    pen.beginPath();
    pen.rect(0, 0, pw, ph);
    pen.clip();
    PAINT[kind](pen, brand, art.get(brand) ?? null, pw, ph);
    pen.restore();
    const [cos, sin] = [Math.cos(at.turn), Math.sin(at.turn)];
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(at.x + (sx * w * cos) / 2, at.y + (sy * h) / 2, at.z - (sx * w * sin) / 2);
      uv.push((px + (sx > 0 ? pw - 0.5 : 0.5)) / canvas.width, 1 - (py + (sy > 0 ? 0.5 : ph - 0.5)) / canvas.height);
    }
    index.push(...[0, 1, 2, 0, 2, 3].map((n) => n + i * 4));
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  mesh.name = 'schilder';
  return mesh;
};

/** Filzring als Band: im Bild läuft er im Uhrzeigersinn, los geht es unten rechts, wo die eigene Hand ist. */
const ringGeometry = (): THREE.BufferGeometry => {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= RING.steps; i += 1) {
    const share = i / RING.steps;
    const a = -Math.PI / 4 - share * Math.PI * 2;
    for (const [r, v] of [[RING.inner, 0], [RING.outer, 1]]) {
      position.push(r * Math.cos(a), RING.y + r * Math.sin(a), RING.z);
      uv.push(share, v);
    }
    if (i < RING.steps) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
};

export class SponsorRing {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly canvas = document.createElement('canvas');
  private shown = '';

  constructor(private readonly site: RingSite, private readonly scale: number) {
    this.canvas.width = Math.round(STRIP.w * scale);
    this.canvas.height = Math.round(STRIP.h * scale);
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    this.mesh = new THREE.Mesh(ringGeometry(), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.mesh.name = 'ringwerbung';
    this.tell({ seed: 0, round: 0, isCup: false, wide: false, left: false });
  }

  tell(occasion: Occasion): void {
    const { top, below, left, right } = ringText(this.site, occasion);
    // Die eigene Hand ist unten auf der Wurfseite, die Schrift rückt zur anderen.
    const lower = occasion.left ? 0.075 : 0.175;
    const key = [top, below, left, right, lower].join('|');
    if (key === this.shown) return;
    this.shown = key;
    const pen = this.canvas.getContext('2d');
    if (!pen) return;
    pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    pen.clearRect(0, 0, STRIP.w, STRIP.h);
    pen.fillStyle = RING_INK[this.site];
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    // Haussprüche sind blasser gestickt als Werbung. Unten, links, oben, rechts. Oben ist auf jedem Gerät zu sehen, die Seiten erst auf breiten Bildschirmen.
    const strength = isSponsored(this.site, occasion.isCup) ? 0.9 : 0.62;
    for (const [text, at, room, size, flip] of [
      [below, lower, 430, 64, true],
      [left, 0.375, 780, 64, false],
      [top, 0.625, 830, 66, false],
      [right, 0.875, 780, 64, false]
    ] as const) {
      pen.save();
      pen.translate(at * STRIP.w, STRIP.h / 2);
      // Unten stünde die Schrift sonst auf dem Kopf.
      if (flip) pen.rotate(Math.PI);
      pen.globalAlpha = strength;
      fit(pen, text, size, room);
      pen.fillText(text, 0, size * 0.06);
      pen.restore();
    }
    (this.mesh.material.map as THREE.Texture).needsUpdate = true;
  }
}

export interface Sponsors {
  readonly meshes: readonly THREE.Mesh[];
  readonly ring: SponsorRing | null;
}

/** Schilder und Ringwerbung eines Orts. Fehlt ein Bild, steht dort nur die Schrift. */
export const loadSponsors = async (site: VenueId, isBar: boolean, scale: number, timeoutMs: number): Promise<Sponsors> => {
  const signs = SIGNS[site] ?? [];
  const ring = hasRing(site) ? new SponsorRing(site, scale) : null;
  const art = new Map<BrandId, CanvasImageSource>();
  await Promise.all(
    [...new Set(signs.map(({ brand }) => brand))].map(async (brand) => {
      const image = await loadPicture(pictureUrl(BRANDS[brand].picture), timeoutMs);
      if (image) art.set(brand, image);
    })
  );
  // Im Match sieht man die Schilder nur von weitem.
  const mesh = signs.length > 0 ? build(signs, art, scale * (isBar ? 1 : 0.5)) : null;
  return { meshes: [mesh, ring?.mesh].filter((item): item is THREE.Mesh => item != null), ring };
};

const loadPicture = (url: string, timeoutMs: number): Promise<HTMLImageElement | null> =>
  new Promise((done) => {
    const image = new Image();
    const timer = window.setTimeout(() => done(null), timeoutMs);
    const end = (result: HTMLImageElement | null): void => {
      window.clearTimeout(timer);
      done(result);
    };
    image.onload = () => end(image);
    image.onerror = () => end(null);
    image.src = url;
  });
