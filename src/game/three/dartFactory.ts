import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { DartConfig, FlightShape } from '../state/types';
import { loadTexture } from './assets';
import {
  BARREL_PROFILES,
  FLIGHT_LENGTH,
  FLIGHT_OUTLINES,
  FLIGHT_START,
  FLIGHT_WIDTH,
  GRIP_Z,
  METAL_LENGTH,
  SHAFT_PROFILE,
  TIP_PROFILES,
  type Profile
} from './dartShape';

// Spitze im Ursprung, vorne = +Z, Körper entlang −Z.

const RADIAL = 20;

/** Drehkörper entlang −Z. u läuft über die Länge des Metallteils, v einmal um den Umfang. */
const revolve = (profile: Profile, colour: THREE.Color): THREE.BufferGeometry => {
  const geometry = new THREE.LatheGeometry(profile.map(([d, r]) => new THREE.Vector2(r, d)), RADIAL);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const around = uv.getX(i);
    uv.setXY(i, -position.getZ(i) / METAL_LENGTH, around);
    colour.toArray(colours, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
};

/** Ein Flügel, leicht gewölbt. UV 0..1 über Länge und Breite, damit später Muster darauf passen. */
const flightWing = (shape: FlightShape, angle: number, colour: THREE.Color): THREE.BufferGeometry => {
  const outline = FLIGHT_OUTLINES[shape];
  const flat = new THREE.Shape([new THREE.Vector2(0, 0), ...outline.map(([a, o]) => new THREE.Vector2(a, o))]);
  const geometry = new THREE.ShapeGeometry(flat);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const along = position.getX(i);
    const out = position.getY(i);
    const bend = Math.sin((out / FLIGHT_WIDTH) * Math.PI) * 0.0006;
    uv.setXY(i, along / FLIGHT_LENGTH, out / FLIGHT_WIDTH);
    position.setXYZ(i, out, bend, -(FLIGHT_START + along));
    colour.toArray(colours, i * 3);
  }
  geometry.rotateZ(angle);
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
};

export interface DartGeometry {
  metal: THREE.BufferGeometry;
  plastic: THREE.BufferGeometry;
}

/** Reine Geometrie ohne DOM, dadurch in Node testbar. */
export const buildDartGeometry = (config: DartConfig): DartGeometry => {
  const tip = revolve(TIP_PROFILES[config.tipShape], new THREE.Color(config.tipColor));
  const barrel = revolve(BARREL_PROFILES[config.barrelShape], new THREE.Color(config.barrelColor));
  const shaftColour = new THREE.Color(config.shaftColor).lerp(new THREE.Color('#ffffff'), config.shaftTransparency * 0.35);
  const shaft = revolve(SHAFT_PROFILE, shaftColour);
  const flightColour = new THREE.Color(config.flightColor);
  const wings = [0, 1, 2, 3].map((i) => flightWing(config.flightShape, Math.PI / 4 + (i * Math.PI) / 2, flightColour));

  const metal = mergeGeometries([tip, barrel]);
  const plastic = mergeGeometries([shaft, ...wings]);
  [tip, barrel, shaft, ...wings].forEach((part) => part.dispose());
  return { metal, plastic };
};

export interface DartView {
  readonly root: THREE.Group;
  readonly grip: THREE.Object3D;
  release(): void;
}

interface CacheEntry {
  geometry: DartGeometry;
  metal: THREE.MeshStandardMaterial;
  plastic: THREE.MeshStandardMaterial;
  users: number;
}

/** So viele unbenutzte Modelle bleiben liegen. Neu gebaut werden müsste sonst mitten im Wurf. */
const KEEP_UNUSED = 4;

const cacheKey = (c: DartConfig): string =>
  [c.tipShape, c.tipColor, c.barrelShape, c.barrelColor, c.gripPattern, c.shaftColor, c.shaftTransparency, c.flightShape, c.flightColor, c.flightPattern].join('|');

/** Teilt Geometrie und Material zwischen gleichen Darts und wirft nur die ältesten unbenutzten weg. */
export class DartModelCache {
  private readonly entries = new Map<string, CacheEntry>();
  private readonly gripTextures = new Map<string, Promise<[THREE.Texture | null, THREE.Texture | null]>>();

  get size(): number {
    return this.entries.size;
  }

  /** Hand und Scheibe liegen in verschiedenen Szenen. Teilten sie ein Material, wechselte es in jedem Bild das Programm. */
  acquire(config: DartConfig, place: 'hand' | 'board' = 'board'): DartView {
    const key = `${place}|${cacheKey(config)}`;
    let entry = this.entries.get(key);
    if (!entry) {
      entry = {
        geometry: buildDartGeometry(config),
        metal: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.34 }),
        plastic: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.42, side: THREE.DoubleSide }),
        users: 0
      };
      this.entries.set(key, entry);
      void this.applyGrip(config.gripPattern, key, entry);
    }
    entry.users += 1;
    // Zuletzt benutzte stehen hinten.
    this.entries.delete(key);
    this.entries.set(key, entry);

    const owned = entry;
    const root = new THREE.Group();
    root.name = 'dart';
    root.add(new THREE.Mesh(owned.geometry.metal, owned.metal), new THREE.Mesh(owned.geometry.plastic, owned.plastic));
    const grip = new THREE.Object3D();
    grip.name = 'grip';
    grip.position.z = GRIP_Z;
    root.add(grip);

    let released = false;
    return {
      root,
      grip,
      release: () => {
        if (released) return;
        released = true;
        root.removeFromParent();
        owned.users -= 1;
        this.trim();
      }
    };
  }

  private trim(): void {
    const unused = [...this.entries].filter(([, { users }]) => users === 0);
    for (const [key, entry] of unused.slice(0, Math.max(unused.length - KEEP_UNUSED, 0))) {
      this.entries.delete(key);
      disposeEntry(entry);
    }
  }

  dispose(): void {
    this.entries.forEach(disposeEntry);
    this.entries.clear();
    this.gripTextures.forEach((pair) => void pair.then((maps) => maps.forEach((map) => map?.dispose())));
    this.gripTextures.clear();
  }

  private async applyGrip(pattern: DartConfig['gripPattern'], key: string, entry: CacheEntry): Promise<void> {
    if (typeof document === 'undefined') return;
    let maps = this.gripTextures.get(pattern);
    if (!maps) {
      maps = Promise.all([
        loadTexture(`dart/grip-${pattern}-normal.webp`, { repeat: true }),
        loadTexture(`dart/grip-${pattern}-shade.webp`, { repeat: true })
      ]);
      this.gripTextures.set(pattern, maps);
    }
    const [normal, shade] = await maps;
    if (this.entries.get(key) !== entry) return;
    entry.metal.normalMap = normal;
    entry.metal.map = shade;
    entry.metal.needsUpdate = true;
  }
}

const disposeEntry = (entry: CacheEntry): void => {
  entry.geometry.metal.dispose();
  entry.geometry.plastic.dispose();
  entry.metal.dispose();
  entry.plastic.dispose();
};
