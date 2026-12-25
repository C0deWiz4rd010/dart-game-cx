import * as THREE from 'three';

/** Gemeinsame Karte aller Bausteine. Jeder hat dort seinen festen Platz, in Bildpunkten von oben links. */
export const SHEET = { w: 1280, h: 1024 } as const;
export const PLACES = {
  outfit: { x: 0, y: 0, size: 768 },
  head: { x: 768, y: 0, size: 512 },
  hair: { x: 768, y: 512, size: 512 },
  accessory: { x: 0, y: 768, size: 256 },
  logo: { x: 256, y: 768, size: 256 }
} as const;
export type Place = keyof typeof PLACES;

export interface Piece {
  geometry: THREE.BufferGeometry;
  place: Place;
  /** Farbfeld für Netze ohne eigene Angabe, also für das Logo. */
  slot?: number;
}

/** So viel Rand lässt das Logo frei, damit beim Verkleinern nichts vom Nachbarplatz hineinläuft. */
const LOGO_INSET = 0.04;

type Values = Int16Array | Int8Array | Uint16Array | Uint8Array | Float32Array;
type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

/** Gespeicherter Wert ohne Umrechnung. */
const reader = (attribute: Attribute): ((point: number, k: number) => number) => {
  if (attribute instanceof THREE.InterleavedBufferAttribute) {
    const { array, stride } = attribute.data;
    return (point, k) => array[point * stride + attribute.offset + k];
  }
  return (point, k) => attribute.array[point * attribute.itemSize + k];
};

const SHAPES: [name: string, size: number, normalized: boolean, make: (n: number) => Values][] = [
  ['position', 3, true, (n) => new Int16Array(n)],
  ['normal', 3, true, (n) => new Int8Array(n)],
  ['uv', 2, true, (n) => new Uint16Array(n)],
  ['skinIndex', 4, false, (n) => new Uint8Array(n)],
  ['skinWeight', 4, true, (n) => new Uint8Array(n)]
];

/** Fügt die Bausteine zu einem Netz zusammen. Sie teilen Skelett und Quantelung, nur die Kartenplätze ändern sich. */
export const mergePieces = (pieces: readonly Piece[]): THREE.BufferGeometry => {
  const counts = pieces.map(({ geometry }) => geometry.getAttribute('position').count);
  const total = counts.reduce((sum, n) => sum + n, 0);
  const merged = new THREE.BufferGeometry();
  for (const [name, size, normalized, make] of SHAPES) {
    const out = make(total * size);
    let at = 0;
    pieces.forEach(({ geometry, place }, i) => {
      const read = reader(geometry.getAttribute(name) as Attribute);
      const spot = PLACES[place];
      for (let point = 0; point < counts[i]; point += 1, at += size) {
        for (let k = 0; k < size; k += 1) out[at + k] = read(point, k);
        if (name !== 'uv') continue;
        const inset = place === 'logo' ? LOGO_INSET : 0;
        const [u, v] = [out[at] / 65535, out[at + 1] / 65535].map((t) => inset + t * (1 - 2 * inset));
        out[at] = Math.round(((spot.x + u * spot.size) / SHEET.w) * 65535);
        out[at + 1] = Math.round((1 - (spot.y + (1 - v) * spot.size) / SHEET.h) * 65535);
      }
    });
    merged.setAttribute(name, new THREE.BufferAttribute(out, size, normalized));
  }
  const slots = new Uint8Array(total);
  const index: number[] = [];
  let start = 0;
  pieces.forEach(({ geometry, slot = 0 }, i) => {
    const own = geometry.getAttribute('slot') as Attribute | undefined;
    const read = own && reader(own);
    for (let point = 0; point < counts[i]; point += 1) slots[start + point] = read ? read(point, 0) : slot;
    const faces = geometry.index;
    if (faces) for (let k = 0; k < faces.count; k += 1) index.push(faces.getX(k) + start);
    start += counts[i];
  });
  merged.setAttribute('slot', new THREE.BufferAttribute(slots, 1));
  merged.setIndex(new THREE.BufferAttribute(total < 65535 ? new Uint16Array(index) : new Uint32Array(index), 1));
  return merged;
};
