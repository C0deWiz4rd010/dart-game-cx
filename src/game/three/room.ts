import * as THREE from 'three';
import type { SiteId, VenueId } from '../bar/sites';
import { ArcadeScreens } from './arcadeScreens';
import { Crowd } from './Crowd';
import { FanMaterial, isFanSite, loadFans } from './fans/FanCrowd';
import { HarbourSea } from './HarbourSea';
import { mapScale } from '../systems/responsive';
import type { Outside } from '../bar/outside';
import { StreetView } from './StreetView';
import { loadSponsors, type SponsorRing } from './SponsorSigns';
import { loadGltf, loadTexture, shrink } from './assets';
import type { Rgb } from './stageLight';
import { OCHE_Z } from './units';

const TIMEOUT_MS = 10000;
/** Mit `-bar` heißen die begehbaren Fassungen. */
export type RoomId = VenueId | `${SiteId}-bar`;

/** Fertig beleuchtete Bilder: die Wand mit der Scheibe und alles hinter der Wurflinie, in den begehbaren Räumen dazu die ganze Scheibenseite. */
const ATLASES: Record<RoomId, readonly string[]> = { kneipe: ['wand', 'raum'], halle: ['wand', 'raum'], 'kneipe-bar': ['wand', 'raum', 'vorn'], 'halle-bar': ['wand', 'raum', 'vorn'], spielhalle: ['wand', 'raum'], 'spielhalle-bar': ['wand', 'raum', 'vorn'], palast: ['wand', 'raum'], 'palast-bar': ['wand', 'raum', 'vorn'], hafen: ['wand', 'raum'], 'hafen-bar': ['wand', 'raum', 'vorn'], zelt: ['wand', 'raum'] };

export interface RoomLight {
  key: string;
  rim: string;
  rimPower: number;
  /** Aufhellung der Schatten von oben und unten, für die eigene Hand. */
  sky: string;
  ground: string;
}

const PUB: RoomLight = { key: '#ffe9c9', rim: '#8db8ff', rimPower: 0.7, sky: '#fff1dc', ground: '#3a3f55' };
const HALL: RoomLight = { key: '#fff1de', rim: '#8f6bff', rimPower: 2.2, sky: '#efe6ff', ground: '#3d2f70' };
const ARCADE: RoomLight = { key: '#ffe3f4', rim: '#38d6ff', rimPower: 2.2, sky: '#ffe0f2', ground: '#23407a' };
const PALACE: RoomLight = { key: '#fff0d6', rim: '#ffab52', rimPower: 1.9, sky: '#ffeed8', ground: '#5a2634' };
const TENT: RoomLight = { key: '#ffeccc', rim: '#ffb066', rimPower: 1.7, sky: '#fff0d6', ground: '#6a3326' };
const HARBOUR: RoomLight = { key: '#ffe6c2', rim: '#6fb4ff', rimPower: 1.3, sky: '#ffeccf', ground: '#26404f' };

/** Licht auf Figuren, Hand und Darts, passend zum gebackenen Licht des Raums. */
export const ROOM_LIGHT: Record<RoomId, RoomLight> = {
  kneipe: PUB,
  'kneipe-bar': PUB,
  halle: HALL,
  'halle-bar': { ...HALL, rimPower: 1.6 },
  spielhalle: ARCADE,
  'spielhalle-bar': { ...ARCADE, rimPower: 1.4 },
  palast: PALACE,
  'palast-bar': { ...PALACE, rimPower: 1.4 },
  hafen: HARBOUR,
  'hafen-bar': { ...HARBOUR, rimPower: 1 },
  zelt: TENT
};

/** Leute, die mit der Stimmung mitgehen. */
export type Audience = Pick<Crowd, 'set' | 'update'>;

export interface Room {
  readonly group: THREE.Group;
  readonly isFallback: boolean;
  /** Die Fans in Halle, Palast und Festzelt, die Kapelle und die Stammgäste am Tresen. In der Bar und der Spielhalle ist die Liste leer. */
  readonly crowds: readonly Audience[];
  /** Nur in der Hafenkneipe: Wetter und Seegang. */
  readonly sea: HarbourSea | null;
  /** Nur in der Kneipe: die Straße hinter den Fenstern. */
  readonly street: StreetView | null;
  /** Werbung auf dem Ring um die Scheibe, nur in Halle, Palast und Festzelt. */
  readonly ring: SponsorRing | null;
  /** In der Spielhalle flimmern die Bildschirme, `cheer` 0..1. */
  animate(dtMs: number, cheer: number): void;
  /** Nimmt die gebackenen Bilder mit dieser Farbe mal. */
  paint(colour: Rgb): void;
  dispose(): void;
}

/** Schlichter Ersatzraum: Rückwand, Boden und eine warme Theke als Farbverlauf. */
const createFallbackRoom = (): Room => {
  const group = new THREE.Group();
  const panel = (w: number, h: number, bottom: string, top: string): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> => {
    const geometry = new THREE.PlaneGeometry(w, h);
    const [a, b] = [new THREE.Color(top), new THREE.Color(bottom)];
    geometry.setAttribute('color', new THREE.Float32BufferAttribute([...a.toArray(), ...a.toArray(), ...b.toArray(), ...b.toArray()], 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    group.add(mesh);
    return mesh;
  };
  const wall = panel(9, 3, '#0d1a18', '#16302a');
  wall.position.set(0, 1.5, -0.05);
  const back = panel(9, 3, '#24150c', '#142a25');
  back.position.set(0, 1.5, 6.4);
  back.rotation.y = Math.PI;
  const bar = panel(7, 1.1, '#1a0f08', '#4b2a16');
  bar.position.set(0, 0.55, 4.9);
  bar.rotation.y = Math.PI;
  const floor = panel(9, 6.6, '#1c120b', '#120c08');
  floor.position.set(0, 0, 3.2);
  floor.rotation.x = -Math.PI / 2;
  return { group, isFallback: true, crowds: [], sea: null, street: null, ring: null, animate: () => undefined, paint: painter(group), dispose: () => disposeGroup(group) };
};

/** Färbt alle Bilder einer Gruppe. Leuchtende Bildschirme und das Wetter bleiben, wie sie sind. */
const painter = (group: THREE.Group, except?: THREE.Object3D): Room['paint'] => {
  const materials = new Set(group.children.flatMap((child) => (child instanceof THREE.Mesh && child !== except ? [child.material as THREE.MeshBasicMaterial] : [])));
  return ([r, g, b]) => materials.forEach(({ color }) => color.setRGB(r, g, b));
};

const disposeGroup = (group: THREE.Group): void => {
  group.removeFromParent();
  group.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const material = child.material as THREE.MeshBasicMaterial;
    material.map?.dispose();
    if (child.material instanceof FanMaterial) child.material.release();
    material.dispose();
    (child.geometry as THREE.BufferGeometry).dispose();
  });
};

/** Weicher Schatten unter den Füßen des Gegners. */
export const createFootShadow = (): THREE.Mesh => {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ink = canvas.getContext('2d');
  if (ink) {
    const fade = ink.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    fade.addColorStop(0, 'rgba(0,0,0,0.75)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ink.fillStyle = fade;
    ink.fillRect(0, 0, size, size);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.008, OCHE_Z + 0.12);
  return mesh;
};

/** Lädt einen Raum. Das Licht steckt schon in den Bildern, deshalb kostet er nur zwei oder drei Zeichenaufrufe, dazu einen fürs Publikum. */
export const loadRoom = async (id: RoomId, outside: Outside): Promise<Room> => {
  const site = id.replace('-bar', '');
  const view = site === 'kneipe' ? StreetView.load(outside, TIMEOUT_MS) : null;
  const coming = isFanSite(site) ? loadFans(site, TIMEOUT_MS) : null;
  const hung = loadSponsors(site as VenueId, id !== site, mapScale(), TIMEOUT_MS);
  const [gltf, ...maps] = await Promise.all([
    loadGltf(`room/${id}.glb`, TIMEOUT_MS),
    ...ATLASES[id].map((atlas) => loadTexture(`room/${id}-${atlas}.webp`, { srgb: true, timeoutMs: TIMEOUT_MS }))
  ]);
  if (!gltf || maps.some((map) => map === null)) {
    maps.forEach((map) => map?.dispose());
    if (gltf) gltf.scene.traverse((node) => node instanceof THREE.Mesh && node.geometry.dispose());
    void coming?.then((fans) => fans?.dispose());
    void view?.then((street) => street?.dispose());
    return createFallbackRoom();
  }
  const group = new THREE.Group();
  const crowds: Audience[] = [];
  ATLASES[id].forEach((atlas, i) => {
    const mesh = gltf.scene.getObjectByName(atlas);
    const map = shrink(maps[i], mapScale()) as THREE.Texture;
    map.flipY = false;
    if (!(mesh instanceof THREE.Mesh)) return map.dispose();
    (mesh.material as THREE.Material).dispose();
    mesh.material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    if (atlas !== 'raum') return;
    const people = gltf.scene.getObjectByName('publikum');
    if (!(people instanceof THREE.Mesh) ) return;
    crowds.push(new Crowd(people, map, id === 'kneipe' || id === 'hafen'));
    group.add(people);
  });
  const fans = await coming;
  if (fans) {
    crowds.push(fans);
    group.add(fans.mesh);
  }
  let sea: HarbourSea | null = null;
  if (id.startsWith('hafen')) {
    // Lampen und Netz teilen sich das Bild des Raums, hängen aber in einem eigenen Netz.
    const swinging = gltf.scene.getObjectByName('pendel');
    const room = group.getObjectByName('raum');
    if (swinging instanceof THREE.Mesh && room instanceof THREE.Mesh) {
      (swinging.material as THREE.Material).dispose();
      swinging.material = room.material;
      group.add(swinging);
    }
    sea = new HarbourSea(swinging ?? null);
    group.add(sea.window);
  }
  const street = await view;
  const { meshes, ring } = await hung;
  meshes.forEach((mesh) => group.add(mesh));
  const paint = painter(group, sea?.window);
  if (street) group.add(street.group);
  const arcade = id.startsWith('spielhalle');
  const face = arcade ? gltf.scene.getObjectByName('schirme') : undefined;
  if (face) group.add(face);
  const screens = await ArcadeScreens.load(face, TIMEOUT_MS);
  return { group, isFallback: false, crowds, sea, street, ring, animate: (dtMs, cheer) => screens?.update(dtMs, cheer), paint, dispose: () => {
    street?.dispose();
    disposeGroup(group);
  } };
};
