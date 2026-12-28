import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { DartSet } from '../darts/catalogue';
import { lookKey, type DressedSet } from '../rpg/gear';
import { bodyU, dartForm, type DartForm } from '../darts/form';
import { loadTexture } from './assets';
import { printTexture } from './flightPrint';
import { MIRROR } from './boardFactory';
import { FLIGHT_LENGTH, FLIGHT_WIDTH, GRIP_Z } from './dartShape';
import { refined, refinedSurface } from './dartFinish';

// Spitze im Ursprung, vorne = +Z, Körper entlang −Z.

const RADIAL = 20;
/** Mitte des Schafts in den gebackenen Bildern. */
const PLASTIC_U = 0.88;

/** Spitze, Barrel und Schaft in einem Stück. u läuft über die Länge, v einmal um den Umfang. */
const bodyGeometry = ({ body, stops }: DartForm, set: DartSet, soft: boolean): THREE.BufferGeometry => {
  const colours = [soft ? set.shaft.color : set.tip.surface.color, set.barrel.surface.color, set.shaft.color].map((hex) => new THREE.Color(hex));
  const position: number[] = [];
  const normal: number[] = [];
  const tangent: number[] = [];
  const uv: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  body.forEach(({ d, r, slope }, row) => {
    const tint = colours[d < stops[1] ? 0 : d < stops[2] ? 1 : 2];
    const k = 1 / Math.hypot(1, slope);
    for (let i = 0; i <= RADIAL; i += 1) {
      const angle = (i / RADIAL) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      position.push(r * c, r * s, -d);
      normal.push(k * c, k * s, k * slope);
      // Ohne eigene Tangenten verzerrt die ungleiche Aufteilung der Textur das gebackene Relief.
      tangent.push(k * slope * c, k * slope * s, -k, 1);
      // Die Kunststoffspitze hat Farbe und Glanz vom Schaft, nicht vom Stahl.
      uv.push(soft && d < stops[1] ? PLASTIC_U : bodyU(stops, d), i / RADIAL);
      colour.push(tint.r, tint.g, tint.b);
      if (row === 0 || i === RADIAL) continue;
      const here = row * (RADIAL + 1) + i;
      const front = here - RADIAL - 1;
      index.push(here, here + 1, front + 1, here, front + 1, front);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('tangent', new THREE.Float32BufferAttribute(tangent, 4));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  return geometry;
};

/** Halbe Dicke eines bedruckten Flügels. So verdeckt jede Seite die andere. */
const FOIL = 0.00015;

/** Ein Flügel, leicht gewölbt. UV 0..1 über Länge und Breite, mit `side` nur die eine Hälfte des Bilds für diese Seite. */
const wingGeometry = ({ wing, flightStart }: DartForm, angle: number, side: 0 | 1 | -1 = 0): THREE.BufferGeometry => {
  const geometry = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), ...wing.map(([a, o]) => new THREE.Vector2(a, o))]));
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i += 1) {
    const along = position.getX(i);
    const out = position.getY(i);
    const bend = Math.sin((out / FLIGHT_WIDTH) * Math.PI) * 0.0006;
    const v = out / FLIGHT_WIDTH;
    uv.setXY(i, along / FLIGHT_LENGTH, side === 0 ? v : 0.5 + (side * v) / 2);
    position.setXYZ(i, out, bend + side * FOIL, -(flightStart + along));
  }
  geometry.rotateZ(angle);
  geometry.computeVertexNormals();
  return geometry;
};

export interface DartGeometry {
  body: THREE.BufferGeometry;
  flight: THREE.BufferGeometry;
}

/** Reine Geometrie ohne DOM, dadurch in Node testbar. */
export const buildDartGeometry = (set: DressedSet, soft = false): DartGeometry => {
  const form = dartForm(set, soft);
  const sides = set.look?.print ? ([1, -1] as const) : ([0] as const);
  const wings = [0, 1, 2, 3].flatMap((i) => sides.map((side) => wingGeometry(form, Math.PI / 4 + (i * Math.PI) / 2, side)));
  const flight = mergeGeometries(wings);
  wings.forEach((wing) => wing.dispose());
  return { body: bodyGeometry(form, set, soft), flight };
};

/** Der Körper in drei Stücken. Sie teilen sich die Punkte mit `body` und zeigen nur je einen Abschnitt davon. */
export const splitBody = (body: THREE.BufferGeometry, { body: rings, stops }: DartForm): Record<'tip' | 'barrel' | 'shaft', THREE.BufferGeometry> => {
  const all = body.getIndex()?.array ?? [];
  const perRow = RADIAL * 6;
  const cut = (from: number, to: number): THREE.BufferGeometry => {
    const piece = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(body.attributes)) piece.setAttribute(name, attribute);
    piece.setIndex(rings.slice(1).flatMap(({ d }, row) => {
      const middle = (d + rings[row].d) / 2;
      return middle > from && middle <= to ? [...all.slice(row * perRow, (row + 1) * perRow)] : [];
    }));
    return piece;
  };
  return { tip: cut(-1, stops[1]), barrel: cut(stops[1], stops[2]), shaft: cut(stops[2], Infinity) };
};

export interface DartView {
  readonly root: THREE.Group;
  readonly grip: THREE.Object3D;
  /** Fertig, sobald die Bilder da sind oder feststeht, dass sie fehlen. */
  readonly ready: Promise<void>;
  release(): void;
}

interface CacheEntry {
  set: DressedSet;
  geometry: DartGeometry;
  body: THREE.MeshStandardMaterial;
  flight: THREE.MeshStandardMaterial;
  users: number;
  ready: Promise<void>;
  /** Eigene Bilder mit Veredelung, Gravur oder Druck, die kein anderes Set benutzt. */
  own: THREE.Texture[];
}

/** Noch ohne Bilder. Die legt `paint` auf. */
export const dartMaterials = (flight: string): Record<'body' | 'flight', THREE.MeshStandardMaterial> => ({
  body: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.36 }),
  flight: new THREE.MeshStandardMaterial({ color: flight, metalness: 0, roughness: 0.42, side: THREE.DoubleSide })
});

/** So viele unbenutzte Modelle bleiben liegen. Neu gebaut werden müsste sonst mitten im Wurf. */
const KEEP_UNUSED = 4;

/** Dünner Kunststoff lässt Licht durch. Ohne das wären die Flights auf der Scheibe schwarz, dort trifft sie nur Licht von hinten. */
const SHINE_THROUGH = 0.34;

type Pictures = Record<'colour' | 'normal' | 'surface' | 'flight', THREE.Texture | null>;

const loadPictures = async (id: string): Promise<Pictures> => {
  const [colour, normal, surface, flight] = await Promise.all([
    loadTexture(`dart/${id}-farbe.webp`, { repeat: true, srgb: true }),
    loadTexture(`dart/${id}-relief.webp`, { repeat: true }),
    loadTexture(`dart/${id}-metall.webp`, { repeat: true }),
    loadTexture(`dart/${id}-flight.webp`, { srgb: true })
  ]);
  return { colour, normal, surface, flight };
};

/** Teilt Geometrie und Material zwischen gleichen Darts und wirft nur die ältesten unbenutzten weg. */
export class DartModelCache {
  /** Am Automaten bekommen alle Darts eine Kunststoffspitze. */
  soft = false;
  private reflection: THREE.Texture | null = null;
  private readonly entries = new Map<string, CacheEntry>();
  private readonly pictures = new Map<string, Promise<Pictures>>();

  get size(): number {
    return this.entries.size;
  }

  /** Metall und Kunststoff spiegeln diesen Raum. */
  setReflection(map: THREE.Texture): void {
    this.reflection = map;
    this.entries.forEach((entry) => this.mirror(entry));
  }

  private mirror({ body, flight }: CacheEntry): void {
    body.envMap = flight.envMap = this.reflection;
    body.envMapIntensity = flight.envMapIntensity = MIRROR;
  }

  /** Hand und Scheibe liegen in verschiedenen Szenen. Teilten sie ein Material, wechselte es in jedem Bild das Programm. */
  acquire(set: DressedSet, place: 'hand' | 'board' = 'board'): DartView {
    const key = `${place}|${lookKey(set)}${this.soft ? '|soft' : ''}`;
    const entry = this.entries.get(key) ?? this.create(set);
    entry.users += 1;
    // Zuletzt benutzte stehen hinten.
    this.entries.delete(key);
    this.entries.set(key, entry);

    const root = new THREE.Group();
    root.name = 'dart';
    root.add(new THREE.Mesh(entry.geometry.body, entry.body), new THREE.Mesh(entry.geometry.flight, entry.flight));
    const grip = new THREE.Object3D();
    grip.name = 'grip';
    grip.position.z = GRIP_Z;
    root.add(grip);

    let released = false;
    return {
      root,
      grip,
      ready: entry.ready,
      release: () => {
        if (released) return;
        released = true;
        root.removeFromParent();
        entry.users -= 1;
        this.trim();
      }
    };
  }

  private create(set: DressedSet): CacheEntry {
    const entry: CacheEntry = {
      set,
      geometry: buildDartGeometry(set, this.soft),
      ...dartMaterials(set.flight.colors.ground),
      users: 0,
      ready: Promise.resolve(),
      own: []
    };
    if (this.reflection) this.mirror(entry);
    if (typeof document !== 'undefined') entry.ready = this.paint(entry);
    return entry;
  }

  /** Wirft alle weg, die gerade niemand zeigt. */
  clearUnused(): void {
    this.trim(0);
  }

  private trim(keep = KEEP_UNUSED): void {
    const unused = [...this.entries].filter(([, { users }]) => users === 0);
    for (const [key, entry] of unused.slice(0, Math.max(unused.length - keep, 0))) {
      this.entries.delete(key);
      disposeEntry(entry);
      if (![...this.entries.values()].some(({ set }) => set.id === entry.set.id)) this.dropPictures(entry.set.id);
    }
  }

  dispose(): void {
    this.entries.forEach(disposeEntry);
    this.entries.clear();
    [...this.pictures.keys()].forEach((id) => this.dropPictures(id));
  }

  private dropPictures(id: string): void {
    void this.pictures.get(id)?.then((maps) => Object.values(maps).forEach((map) => map?.dispose()));
    this.pictures.delete(id);
  }

  /** Legt die in Blender gebackenen Bilder auf. Was fehlt, bleibt einfarbig. */
  private async paint(entry: CacheEntry): Promise<void> {
    const { set, body, flight } = entry;
    const loading = this.pictures.get(set.id) ?? loadPictures(set.id);
    this.pictures.set(set.id, loading);
    const print = set.look?.print;
    const [maps, printed] = await Promise.all([loading, print ? printTexture(print, dartForm(set)) : null]);
    const keep = <T extends THREE.Texture>(map: T | null): T | null => {
      if (map) entry.own.push(map);
      return map;
    };
    if (maps.colour) {
      body.map = (set.look && keep(refined(maps.colour, set.look, set.flight.colors.main))) ?? maps.colour;
      body.vertexColors = false;
    }
    body.normalMap = maps.normal;
    if (maps.surface) {
      body.roughnessMap = body.metalnessMap = keep(refinedSurface(maps.surface, set.look?.finish ?? null)) ?? maps.surface;
      body.roughness = body.metalness = 1;
    }
    body.needsUpdate = true;
    const picture = keep(printed) ?? (print ? null : maps.flight);
    if (picture) {
      flight.map = flight.emissiveMap = picture;
      flight.color.set('#ffffff');
      flight.emissive.set('#ffffff');
      flight.emissiveIntensity = Math.max(set.flight.glow ?? 0, SHINE_THROUGH);
      flight.needsUpdate = true;
    }
  }
}

const disposeEntry = ({ geometry, body, flight, own }: CacheEntry): void => {
  own.forEach((map) => map.dispose());
  geometry.body.dispose();
  geometry.flight.dispose();
  body.dispose();
  flight.dispose();
};
