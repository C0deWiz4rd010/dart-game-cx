import * as THREE from 'three';
import type { DrillView, Spot } from '../flow/modes/drillMode';
import type { PointMm } from '../rules/board';
import { loadGltf, loadTexture } from './assets';
import { BULL_WORLD, MM } from './units';

/** Teile in `requisiten.glb`, gebaut von `tools/blender/uebung.py`. */
type PartId = 'dose' | 'ballon' | 'glas' | 'wasser' | 'spiegel' | 'metronom' | 'pendel' | 'brett';

/** So groß sind die Modelle, in mm. */
const CAN_HALF = 58;
const BALLOON_HALF = 41;
const SHELF_HALF_DEPTH = 0.039;
const BALLOONS = ['#e8443a', '#2f8fd0', '#f2b631', '#3aa66b', '#e06aa8', '#8a5bd0'];
/** Höhe des Wassers im vollen Glas, der Körper ist im Modell 0,1 hoch. */
const WATER_FULL = 0.94;
const WATER_FLOOR = 0.0095;
const PENDULUM = { x: 0, y: 0.03, z: 0.047, lean: -0.158, swing: 0.36 };
/** Ringschluss und Pendel haben denselben Takt. */
const BEAT = { first: 1000, every: 1200 };
const swing = (ms: number): number => Math.sin((Math.PI * ms) / BEAT.every);
const SCRAPS = 36;
const GRAVITY = 6.5;

interface Look {
  /** Tönt das Farbbild ab, im hellen Licht vor der Scheibe wirkt es sonst blass. */
  tint?: string;
  /** Deckkraft am Rand, wo der Blick durch mehr Glas geht. */
  rim?: number;
  roughness: number;
  metalness?: number;
  opacity?: number;
}
const LOOKS: Record<PartId, Look> = {
  dose: { roughness: 0.36, metalness: 0.35 }, ballon: { roughness: 0.22 }, glas: { roughness: 0.05, opacity: 0.1, rim: 0.85 }, wasser: { roughness: 0.12, opacity: 0.62, rim: 0.92, tint: '#4aa8ea' }, spiegel: { roughness: 0.04, opacity: 0.95 },
  metronom: { roughness: 0.42, tint: '#c9b3a2' }, pendel: { roughness: 0.28, metalness: 0.45, tint: '#e2a94a' }, brett: { roughness: 0.55 }
};

/** Schlichte Formen, falls die Datei fehlt. */
const spare = (id: PartId): THREE.BufferGeometry => {
  switch (id) {
    case 'dose': return new THREE.CylinderGeometry(0.041, 0.041, 0.116, 24);
    case 'ballon': return new THREE.SphereGeometry(0.034, 20, 14).scale(1, 1.2, 1);
    case 'glas': return new THREE.CylinderGeometry(0.036, 0.036, 0.112, 24, 1, true).translate(0, 0.056, 0);
    case 'wasser': return new THREE.CylinderGeometry(0.033, 0.033, 0.1, 24).translate(0, 0.05, 0);
    case 'spiegel': return new THREE.CircleGeometry(0.033, 24).rotateX(-Math.PI / 2);
    case 'metronom': return new THREE.CylinderGeometry(0.024, 0.062, 0.15, 4).rotateY(Math.PI / 4).translate(0, 0.075, 0);
    case 'pendel': return new THREE.BoxGeometry(0.003, 0.128, 0.002).translate(0, 0.064, 0);
    case 'brett': return new THREE.BoxGeometry(0.13, 0.011, 0.078).translate(0, -0.0055, SHELF_HALF_DEPTH);
  }
};
const SPARE_COLOUR: Record<PartId, string> = { dose: '#c92f2b', ballon: '#ffffff', glas: '#e6f4f4', wasser: '#5fb9d6', spiegel: '#a9e2ee', metronom: '#8a4a22', pendel: '#d9a441', brett: '#a9672f' };

/** Glas und Wasser: in der Mitte klar, zum Rand hin dichter. */
const thicken = (material: THREE.MeshStandardMaterial, middle: number, rim: number): void => {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `diffuseColor.a = mix( ${middle.toFixed(2)}, ${rim.toFixed(2)}, pow( 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 2.5 ) );\n#include <opaque_fragment>`
    );
  };
  material.customProgramCacheKey = () => `rand-${middle}-${rim}`;
};

interface Item {
  spot: Spot;
  group: THREE.Group;
  body: THREE.Mesh;
  ageMs: number;
}
interface Falling {
  mesh: THREE.Object3D;
  speed: THREE.Vector3;
  spin: THREE.Vector3;
  leftMs: number;
}

/** Dosen, Ballons, Wasserglas und Metronom der Trainingsecke. Sie hängen vor der Scheibe, die Regeln kennen nur ihre Lage in mm. */
/** Abstand von Glas und Metronom zur Mitte. */
const STAND_X = 0.098;

export class DrillProps {
  readonly group = new THREE.Group();
  /** Ohne Fallen, Wippen und Fetzen bei „Weniger Bewegung“. */
  calm = false;
  /** Das Metronom schlägt. */
  onBeat: () => void = () => undefined;
  private readonly shapes = new Map<PartId, THREE.BufferGeometry>();
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();
  private map: THREE.Texture | null = null;
  private loading: Promise<void> | null = null;
  private view: DrillView | null = null;
  private side = -1;
  private items: Item[] = [];
  private falling: Falling[] = [];
  private stand: { root: THREE.Group; water?: THREE.Mesh; top?: THREE.Mesh; arm?: THREE.Object3D } | null = null;
  /** Wasserstand und Neigung, die Neigung schwappt nach wie an einer Feder. */
  private readonly slosh = { height: 1, x: 0, z: 0, vx: 0, vz: 0 };
  private level = 1;
  private tilt = { x: 0, z: 0 };
  private beatMs = 0;
  /** Rest vom Sprung, wenn beim Halten ein neuer Takt beginnt. */
  private jump = 0;
  private readonly scraps = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.011, 0.007), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), SCRAPS);
  private readonly scrapState = Array.from({ length: SCRAPS }, () => ({ at: new THREE.Vector3(), speed: new THREE.Vector3(), turn: 0, leftMs: 0 }));
  private nextScrap = 0;
  private readonly helper = new THREE.Object3D();

  constructor() {
    this.group.position.set(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
    this.scraps.frustumCulled = false;
    this.scraps.visible = false;
    this.scraps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(this.scraps);
  }

  /** Lädt die Requisiten vorab, damit die Uhr nicht vor leerer Wand läuft. */
  prepare(): void {
    this.loading ??= this.load();
  }

  /** Nimmt das Bild von der Grafikkarte, bis wieder geübt wird. */
  release(): void {
    this.map?.dispose();
  }

  /** Zeigt genau diesen Stand. Was fehlt, fällt herunter oder platzt. `null` räumt alles weg. */
  set(view: DrillView | null, leftHanded = false): void {
    if (view === null) return this.clear();
    this.side = leftHanded ? 1 : -1;
    this.prepare();
    this.stand?.root.position.setX(this.side * STAND_X);
    const fresh = this.view?.id !== view.id;
    if (fresh) this.clear();
    this.view = view;
    if (this.map || this.shapes.size > 0) this.build(!fresh);
  }

  private async load(): Promise<void> {
    const [gltf, map] = await Promise.all([loadGltf('uebung/requisiten.glb', 15000), loadTexture('uebung/requisiten.webp', { srgb: true, timeoutMs: 15000 })]);
    if (map) map.flipY = false;
    this.map = gltf ? map : null;
    for (const id of Object.keys(LOOKS) as PartId[]) {
      const found = gltf?.scene.getObjectByName(id);
      this.shapes.set(id, found instanceof THREE.Mesh ? (found.geometry as THREE.BufferGeometry) : spare(id));
    }
    this.build(false);
  }

  private part(id: PartId, tint?: string): THREE.Mesh {
    const key = `${id}${tint ?? ''}`;
    let material = this.materials.get(key);
    if (!material) {
      const { roughness, metalness = 0, opacity, rim, tint: shade = '#ffffff' } = LOOKS[id];
      material = new THREE.MeshStandardMaterial({ map: this.map, color: tint ?? (this.map ? shade : SPARE_COLOUR[id]), roughness, metalness, ...(id === 'spiegel' && { side: THREE.DoubleSide }), ...(opacity !== undefined && { transparent: true, opacity, depthWrite: false }) });
      if (rim !== undefined && opacity !== undefined) thicken(material, opacity, rim);
      this.materials.set(key, material);
    }
    const mesh = new THREE.Mesh(this.shapes.get(id), material);
    // Erst das Wasser, dann seine Oberfläche, dann das Glas davor.
    mesh.renderOrder = { wasser: 6, spiegel: 7, glas: 8 }[id as string] ?? 0;
    return mesh;
  }

  private build(withEffects: boolean): void {
    const { view } = this;
    if (!view) return;
    const wanted = new Set(view.spots.map(({ id }) => id));
    for (const item of this.items.filter(({ spot }) => !wanted.has(spot.id))) this.remove(item, withEffects);
    this.items = this.items.filter(({ spot }) => wanted.has(spot.id));
    for (const spot of view.spots) if (!this.items.some((item) => item.spot.id === spot.id)) this.items.push(this.place(spot));
    if (!this.stand && (view.water !== null || view.beat)) this.stand = this.placeStand(view);
    if (withEffects && view.water !== null && view.water < this.level && !this.calm) this.spill();
    this.level = view.water ?? 1;
  }

  private place(spot: Spot): Item {
    const group = new THREE.Group();
    const can = spot.kind === 'dose';
    const scale = spot.h / (can ? CAN_HALF : BALLOON_HALF);
    const body = this.part(spot.kind, can ? undefined : BALLOONS[Number(spot.id.split('-')[2]) % BALLOONS.length]);
    group.position.set(spot.x * MM, spot.y * MM, can ? 0 : 0.036);
    body.scale.setScalar(scale);
    if (can) {
      body.position.z = SHELF_HALF_DEPTH * scale + 0.004;
      const shelf = this.part('brett');
      shelf.scale.setScalar(scale);
      shelf.position.set(0, -spot.h * MM, 0.002);
      group.add(shelf);
    }
    group.add(body);
    this.group.add(group);
    return { spot, group, body, ageMs: this.calm ? 1e4 : 0 };
  }

  private remove({ spot, group, body }: Item, withEffects: boolean): void {
    this.group.remove(group);
    if (!withEffects || this.calm) return;
    if (spot.kind === 'ballon') return this.burst(group.position, 12, BALLOONS[Number(spot.id.split('-')[2]) % BALLOONS.length], 0.75);
    // Die Dose fliegt vom Brett, das Brett verschwindet mit ihr.
    body.position.add(group.position);
    this.group.add(body);
    this.falling.push({ mesh: body, speed: new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.55 + Math.random() * 0.3, 0.45), spin: new THREE.Vector3(-7 - Math.random() * 4, 0, (Math.random() - 0.5) * 14), leftMs: 1100 });
  }

  /** Glas oder Metronom auf einem Brett neben dem Bull, auf der Seite ohne Wurfhand. */
  private placeStand({ water, beat }: DrillView): NonNullable<DrillProps['stand']> {
    const root = new THREE.Group();
    root.position.set(this.side * STAND_X, -0.142, 0.002);
    // Die Kamera steht fast auf gleicher Höhe. Leicht nach vorn geneigt sieht man Glasrand und Wasserfläche.
    root.rotation.x = 0.2;
    const shelf = this.part('brett');
    const top = new THREE.Group();
    top.position.z = SHELF_HALF_DEPTH + 0.006;
    root.add(shelf, top);
    this.group.add(root);
    if (beat) {
      const arm = new THREE.Group();
      arm.position.set(PENDULUM.x, PENDULUM.y, PENDULUM.z);
      arm.rotation.x = PENDULUM.lean;
      const pendulum = this.part('pendel');
      arm.add(pendulum);
      const body = this.part('metronom');
      body.position.y = 0.006;
      top.add(body, arm);
      return { root, arm: pendulum };
    }
    const [full, surface, glass] = [this.part('wasser'), this.part('spiegel'), this.part('glas')];
    full.position.y = WATER_FLOOR;
    // Eigene Kopie, ihr oberer Rand bewegt sich mit.
    full.geometry = full.geometry.clone();
    this.level = water ?? 1;
    Object.assign(this.slosh, { height: this.level * WATER_FULL, x: 0, z: 0, vx: 0, vz: 0 });
    top.add(full, surface, glass);
    return { root, water: full, top: surface };
  }

  private spill(): void {
    if (this.stand) this.burst(new THREE.Vector3(this.stand.root.position.x, this.stand.root.position.y + 0.11, 0.05), 9, '#7fd0ea', 0.4);
  }

  private burst(at: THREE.Vector3, count: number, colour: string, power: number): void {
    const tint = new THREE.Color(colour);
    for (let n = 0; n < count; n += 1) {
      const i = this.nextScrap;
      this.nextScrap = (i + 1) % SCRAPS;
      const angle = Math.random() * Math.PI * 2;
      const scrap = this.scrapState[i];
      scrap.at.copy(at);
      scrap.speed.set(Math.cos(angle) * power * (0.4 + Math.random()), Math.sin(angle) * power * (0.4 + Math.random()) + 0.3 * power, 0.25 + Math.random() * 0.5);
      scrap.turn = Math.random() * 6;
      scrap.leftMs = 500 + Math.random() * 350;
      this.scraps.setColorAt(i, tint);
    }
    if (this.scraps.instanceColor) this.scraps.instanceColor.needsUpdate = true;
    this.scraps.visible = true;
  }

  /** Haltedauer und Schwanken aus dem laufenden Bild, `null` ohne Halten. */
  hold(holdMs: number | null, sway: PointMm): void {
    const strength = this.calm ? 0 : 1;
    this.tilt = { x: THREE.MathUtils.clamp(sway.y * 0.02, -0.4, 0.4) * strength, z: THREE.MathUtils.clamp(-sway.x * 0.02, -0.4, 0.4) * strength };
    if (holdMs !== null && this.view?.beat) this.beat(holdMs - BEAT.first);
  }

  /** `at` ist die Zeit ab einem Schlag. Bei jedem Schlag geht das Pendel durch die Mitte. */
  private beat(at: number): void {
    if (at < this.beatMs) this.jump += swing(this.beatMs) - swing(at);
    if (Math.floor(at / BEAT.every) !== Math.floor(this.beatMs / BEAT.every) && at > this.beatMs) this.onBeat();
    this.beatMs = at;
  }

  update(dtMs: number): void {
    if (!this.view) return;
    const dt = dtMs / 1000;
    for (const item of this.items) {
      item.ageMs += dtMs;
      const grow = Math.min(item.ageMs / 200, 1);
      item.group.scale.setScalar(this.calm ? 1 : grow * (2 - grow));
      if (item.spot.kind === 'ballon' && !this.calm) item.group.rotation.z = 0.05 * Math.sin(item.ageMs / 620 + item.spot.x);
    }
    this.falling = this.falling.filter((can) => {
      can.leftMs -= dtMs;
      can.speed.y -= GRAVITY * dt;
      can.mesh.position.addScaledVector(can.speed, dt);
      can.mesh.rotation.x += can.spin.x * dt;
      can.mesh.rotation.z += can.spin.z * dt;
      if (can.leftMs <= 0) this.group.remove(can.mesh);
      return can.leftMs > 0;
    });
    this.updateStand(dtMs);
    this.updateScraps(dt, dtMs);
  }

  private updateStand(dtMs: number): void {
    const { stand } = this;
    if (stand?.water && stand.top) {
      this.flow(dtMs);
      this.shapeWater(stand.water, stand.top);
    }
    this.jump *= Math.exp(-dtMs / 130);
    // Das Pendel ist die Aufgabe selbst, darum bleibt es auch bei „Weniger Bewegung“ in Gang, nur flacher.
    if (stand?.arm) stand.arm.rotation.z = (this.calm ? 0.5 : 1) * PENDULUM.swing * (swing(this.beatMs) + this.jump);
  }

  private flow(dtMs: number): void {
    const { slosh, tilt } = this;
    const dt = Math.min(dtMs, 40) / 1000;
    slosh.height += (Math.max(this.level * WATER_FULL, 0.02) - slosh.height) * Math.min(1, dtMs / 160);
    slosh.vx += ((tilt.x - slosh.x) * 170 - slosh.vx * 7) * dt;
    slosh.vz += ((tilt.z - slosh.z) * 170 - slosh.vz * 7) * dt;
    slosh.x += slosh.vx * dt;
    slosh.z += slosh.vz * dt;
  }

  /** Legt den oberen Rand des Wassers auf die geneigte Oberfläche. */
  private shapeWater(water: THREE.Mesh, top: THREE.Mesh): void {
    const { height, x: tiltX, z: tiltZ } = this.slosh;
    const spots = water.geometry.getAttribute('position');
    water.userData.edge ??= Array.from({ length: spots.count }, (_, i) => i).filter((i) => spots.getY(i) > 0.05);
    for (const i of water.userData.edge as number[]) spots.setY(i, Math.max(0.1 * height + spots.getX(i) * Math.tan(tiltZ) - spots.getZ(i) * Math.tan(tiltX), 0.001));
    spots.needsUpdate = true;
    top.position.y = WATER_FLOOR + 0.1 * height;
    top.rotation.set(tiltX, 0, tiltZ);
  }

  /** Ohne Halten läuft das Metronom von selbst weiter. */
  idle(dtMs: number): void {
    if (this.view?.beat) this.beat(this.beatMs + dtMs);
  }

  private updateScraps(dt: number, dtMs: number): void {
    if (!this.scraps.visible) return;
    let alive = false;
    this.scrapState.forEach((scrap, i) => {
      scrap.leftMs -= dtMs;
      scrap.speed.y -= 3.2 * dt;
      scrap.at.addScaledVector(scrap.speed, dt);
      scrap.turn += 9 * dt;
      const on = scrap.leftMs > 0;
      alive ||= on;
      this.helper.position.copy(scrap.at);
      this.helper.rotation.set(scrap.turn, scrap.turn * 0.7, scrap.turn * 1.3);
      this.helper.scale.setScalar(on ? Math.min(1, scrap.leftMs / 200) : 0);
      this.helper.updateMatrix();
      this.scraps.setMatrixAt(i, this.helper.matrix);
    });
    this.scraps.instanceMatrix.needsUpdate = true;
    this.scraps.visible = alive;
  }

  private clear(): void {
    this.view = null;
    for (const { group } of this.items) this.group.remove(group);
    for (const { mesh } of this.falling) this.group.remove(mesh);
    if (this.stand) this.group.remove(this.stand.root);
    this.stand?.water?.geometry.dispose();
    [this.items, this.falling, this.stand, this.level, this.beatMs] = [[], [], null, 1, 0];
    this.scrapState.forEach((scrap) => void (scrap.leftMs = 0));
    this.scraps.visible = false;
  }
}
