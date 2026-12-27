import * as THREE from 'three';
import type { Game } from '../../arcade/core';
import { GOALS, type Hockey, type HockeyNews, type Mallet } from '../../arcade/hockey';
import { TABLE } from '../../arcade/hockeyRivals';
import type { ClipId, CharacterView, Expression } from '../../characters/types';
import { loadGltf, loadTexture } from '../assets';
import { blurredHall, cover, fitDevice, softDot, type DeviceView, type Frame } from './stage';

const WAIT_MS = 20000;
/** Höhe der Spielfläche über dem Boden. */
const FLOOR = -84;
/** Hier stehen die Füße der Figur hinter dem Tisch. */
const FEET = -TABLE.z - 44;
const EDGE = 9;
const RIM = 5.2;
const LAMPS = GOALS * 4;
const SPARKS = 6;

/** Wie sich jemand über ein eigenes und ein fremdes Tor äußert. */
const MOODS: Record<string, { cheer: ClipId; joy: Expression; hurt: ClipId; pain: Expression }> = {
  heinz: { cheer: 'bellyPat', joy: 'smile', hurt: 'rub', pain: 'relief' },
  kalle: { cheer: 'good', joy: 'smile', hurt: 'shake', pain: 'sad' },
  bruno: { cheer: 'flex', joy: 'grin', hurt: 'bust', pain: 'angry' },
  mia: { cheer: 'c180', joy: 'cheer', hurt: 'miss', pain: 'shocked' },
  rex: { cheer: 'airGuitar', joy: 'smug', hurt: 'bust', pain: 'angry' },
  selma: { cheer: 'glasses', joy: 'smug', hurt: 'shake', pain: 'squint' },
  lotte: { cheer: 'clap', joy: 'grin', hurt: 'miss', pain: 'shocked' }
};

const box = (x: number, y0: number, y1: number, z0: number, z1: number): THREE.Vector3[] => [-x, x].flatMap((a) => [new THREE.Vector3(a, y0, z1), new THREE.Vector3(a, y1, z0)]);

/** Lufthockeytisch „Luftnummer“. Zeigt, was `Hockey` rechnet, und wer dahinter steht. */
export class HockeyView implements DeviceView {
  private readonly held: { dispose(): void }[] = [];
  private readonly hall = this.keep(blurredHall());
  private readonly dot = this.keep(softDot());
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
  private readonly things = new Map<string, THREE.Mesh>();
  private readonly pucks: THREE.Group[] = [];
  private readonly trails: THREE.Mesh[] = [];
  private readonly shadows: THREE.Mesh[] = [];
  private readonly sparks: { mesh: THREE.Mesh; age: number }[] = [];
  private readonly lamps: THREE.InstancedMesh;
  private readonly burst: THREE.Mesh;
  private readonly halo: THREE.Mesh;
  private readonly flat = this.keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
  private room: Frame | null = null;
  private person: CharacterView | null = null;
  private wanted: string | null = null;
  private shape = '';
  private cheer = 0;
  private shake = 0;
  private lean = 0.2;
  private ms = 0;
  private flashes = 0;
  calm = false;

  private constructor() {
    this.scene.background = this.hall;
    // Warmes Licht von oben vorn, dazu die Röhren der Halle von beiden Seiten.
    const key = new THREE.DirectionalLight('#fff2dc', 2.1);
    key.position.set(-60, 170, 160);
    const [cyan, pink] = [new THREE.DirectionalLight('#5fd0ff', 1.3), new THREE.DirectionalLight('#ff6fc0', 1.5)];
    cyan.position.set(-200, 60, -90);
    pink.position.set(200, 60, -90);
    this.scene.add(key, cyan, pink, new THREE.HemisphereLight('#cfd8ff', '#8fb4e8', 1.5));
    this.lamps = this.keep(new THREE.InstancedMesh(this.flat, this.shine('#ffffff', 1), LAMPS));
    this.lamps.frustumCulled = false;
    this.lamps.renderOrder = 3;
    this.burst = new THREE.Mesh(this.flat, this.shine('#ffd35a', 0));
    this.burst.renderOrder = 4;
    // Leuchtender Vorhang hinter der Figur, sonst verschwindet sie im dunklen Raum.
    this.halo = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(2, 2)), this.shine('#7a4bff', 0.5));
    this.halo.position.set(0, 20, FEET - 60);
    this.halo.scale.set(150, 110, 1);
    this.halo.renderOrder = -1;
    this.scene.add(this.lamps, this.burst, this.halo);
    for (let i = 0; i < SPARKS; i += 1) {
      const mesh = new THREE.Mesh(this.flat, this.shine('#fff6d8', 0));
      mesh.renderOrder = 4;
      this.sparks.push({ mesh, age: 1 });
      this.scene.add(mesh);
    }
    for (let i = 0; i < 4; i += 1) {
      const mesh = new THREE.Mesh(this.flat, this.keep(new THREE.MeshBasicMaterial({ map: this.dot, color: '#1a2a5c', transparent: true, opacity: 0.42, depthWrite: false })));
      mesh.renderOrder = 1;
      this.shadows.push(mesh);
      this.scene.add(mesh);
    }
  }

  private keep<T extends { dispose(): void }>(thing: T): T {
    this.held.push(thing);
    return thing;
  }

  private shine(color: string, opacity: number): THREE.MeshBasicMaterial {
    return this.keep(new THREE.MeshBasicMaterial({ map: this.dot, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  }

  static async load(): Promise<HockeyView | null> {
    const [model, ...maps] = await Promise.all([
      loadGltf('arcade/hockey.glb', WAIT_MS), ...['feld', 'bande', 'teile'].map((name) => loadTexture(`arcade/hockey-${name}.webp`, { srgb: true, anisotropy: 8, timeoutMs: WAIT_MS }))
    ]);
    if (!model || maps.some((map) => !map)) {
      for (const map of maps) map?.dispose();
      return null;
    }
    const view = new HockeyView();
    view.build(model.scene, maps as THREE.Texture[]);
    return view;
  }

  private build(model: THREE.Object3D, maps: THREE.Texture[]): void {
    const [feld, bild, teile] = maps.map((map) => {
      this.keep(map).flipY = false;
      return this.keep(new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    });
    const looks: Record<string, THREE.Material> = { feld, bild, teile };
    model.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      this.keep(node.geometry as THREE.BufferGeometry);
      this.things.set(node.name, new THREE.Mesh(node.geometry as THREE.BufferGeometry, looks[(node.material as THREE.Material).name] ?? bild));
    });
    for (const name of ['feld', 'tisch', 'eigen', 'fremd']) {
      const thing = this.things.get(name);
      if (thing) this.scene.add(thing);
    }
    const puck = this.things.get('puck');
    for (let i = 0; i < 2 && puck; i += 1) {
      const group = new THREE.Group();
      const trail = new THREE.Mesh(this.flat, this.shine('#ff9a3c', 0));
      trail.renderOrder = 2;
      group.add(new THREE.Mesh(puck.geometry, puck.material));
      group.visible = trail.visible = false;
      this.pucks.push(group);
      this.trails.push(trail);
      this.scene.add(group, trail);
    }
  }

  /** Stellt eine Figur hinter den Tisch. `null` macht Platz, etwa wenn dort jemand Echtes steht. */
  async invite(key: string | null, make: () => Promise<CharacterView>): Promise<void> {
    if (key === this.wanted) return;
    this.wanted = key;
    this.person?.dispose();
    this.person = null;
    this.halo.visible = key !== null;
    if (key === null) return;
    const view = await make();
    if (key !== this.wanted) return view.dispose();
    this.person = view;
    view.root.scale.setScalar(100);
    view.root.position.set(0, FLOOR, FEET);
    view.play('watch', { fadeMs: 0 });
    this.scene.add(view.root);
  }

  frame(frame: Frame): void {
    this.room = frame;
    cover(this.hall, frame);
    this.shape = '';
  }

  private fit(isDuo: boolean): void {
    const { room } = this;
    if (!room) return;
    const [w, h] = [room.right - room.left, room.bottom - room.top];
    const isWide = w > h;
    const shape = `${isDuo}${w}${h}`;
    if (shape === this.shape) return;
    this.shape = shape;
    const [x, z] = [TABLE.x + EDGE, TABLE.z + EDGE];
    // Zu zweit schaut man genau von oben, und quer sitzt man links und rechts.
    if (isDuo) return fitDevice(this.camera, box(x, 0, RIM, -z, z), room, 88.5, isWide ? Math.PI / 2 : 0);
    // Von schräg oben, hochkant steiler, damit der Tisch den Platz füllt.
    const pitch = isWide ? 31 : THREE.MathUtils.clamp(30 + (h / w) * 12, 40, 52);
    fitDevice(this.camera, [...box(x, -4, RIM, -z, z), new THREE.Vector3(0, isWide ? 60 : 78, FEET + 40)], room, pitch);
  }

  /** Stelle auf dem Tisch unter einem Bildpunkt der Seite. */
  at(px: number, py: number): { x: number; y: number } | null {
    const { room } = this;
    if (!room) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((px / room.w) * 2 - 1, 1 - (py / room.h) * 2), this.camera);
    const spot = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -1), new THREE.Vector3());
    return spot && { x: spot.x, y: spot.z };
  }

  tell(news: HockeyNews): void {
    const { person } = this;
    const mood = MOODS[this.wanted ?? ''] ?? MOODS.kalle;
    if (news.id === 'goal') {
      const isMine = news.by === 'du';
      this.flashes = 1;
      this.shake = this.calm ? 0 : 1;
      (this.burst.material as THREE.MeshBasicMaterial).color.set(isMine ? '#7dffd0' : '#ff7a8a');
      this.burst.position.set(0, 3, isMine ? -TABLE.z : TABLE.z);
      this.cheer = 1150;
      person?.reach(null);
      person?.play(isMine ? mood.hurt : mood.cheer);
      person?.setExpression(isMine ? mood.pain : mood.joy, 1500);
    } else if (news.id === 'end') {
      this.cheer = 6000;
      person?.reach(null);
      person?.play(news.by === 'du' ? 'lose' : 'win');
      person?.setExpression(news.by === 'du' ? 'sad' : 'cheer', 5000);
    } else if (news.id === 'save') person?.setExpression(news.by === 'du' ? 'nervous' : 'smug', 700);
    else if (news.id === 'double') person?.setExpression('shocked', 1200);
  }

  update(one: Game, dtMs: number, ahead: number): void {
    const game = one as Hockey;
    const dt = Math.min(dtMs, 60) / 1000;
    this.ms += dtMs;
    this.fit(game.forTwo);
    const later = game.pause > 0 ? 0 : ahead;
    const seat = (name: string, hand: Mallet, shadow: THREE.Mesh): void => {
      const thing = this.things.get(name);
      const [x, z] = [hand.x + hand.vx * ahead, hand.z + hand.vz * ahead];
      thing?.position.set(x, 0.1, z);
      shadow.position.set(x + 1, 0.08, z + 1.4);
      shadow.scale.setScalar(TABLE.mallet * 1.75);
    };
    seat('eigen', game.own, this.shadows[0]);
    seat('fremd', game.rival, this.shadows[1]);
    this.pucks.forEach((group, i) => {
      const puck = game.pucks[i];
      const [trail, shadow] = [this.trails[i], this.shadows[2 + i]];
      group.visible = trail.visible = shadow.visible = puck !== undefined;
      if (!puck) return;
      const [x, z] = [puck.x + puck.vx * later, puck.z + puck.vz * later];
      const speed = Math.hypot(puck.vx, puck.vz);
      // Vor dem Anstoß schwebt er ein und dreht sich.
      const drop = this.calm ? 0 : Math.max(game.pause - 0.5, 0) * 14;
      group.position.set(x, 0.35 + drop, z);
      group.rotation.y += dt * (2 + speed * 0.03);
      shadow.position.set(x + 0.6 + drop * 0.2, 0.07, z + 0.9 + drop * 0.2);
      shadow.scale.setScalar(TABLE.puck * 1.6);
      const long = Math.min(speed * 0.1, 34);
      const [dx, dz] = speed > 1 ? [puck.vx / speed, puck.vz / speed] : [0, 1];
      trail.position.set(x - dx * long * 0.45, 0.3, z - dz * long * 0.45);
      trail.rotation.y = Math.atan2(dx, dz);
      trail.scale.set(TABLE.puck * 1.5, 1, TABLE.puck * 1.5 + long * 0.7);
      const heat = trail.material as THREE.MeshBasicMaterial;
      heat.opacity = Math.min(speed / 420, 1) * 0.75 + puck.flash * 0.25;
      heat.color.setRGB(1, 0.62 - Math.min(speed / 430, 1) * 0.3, 0.2);
      if (puck.flash > 0.95) this.spark(x, z);
    });
    for (const spark of this.sparks) {
      spark.age = Math.min(spark.age + dt * 4.5, 1);
      spark.mesh.visible = spark.age < 1;
      spark.mesh.scale.setScalar(5 + spark.age * 10);
      (spark.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - spark.age) * 0.8;
    }
    this.light(game, dt);
    this.act(game, dtMs);
    this.shake = Math.max(this.shake - dt * 2.6, 0);
    this.scene.position.set(Math.sin(this.ms / 19) * this.shake * 0.9, 0, Math.cos(this.ms / 23) * this.shake * 0.9);
  }

  private spark(x: number, z: number): void {
    const free = this.sparks.find(({ age }) => age >= 1);
    if (!free) return;
    free.age = 0;
    free.mesh.position.set(x, 1.6, z);
  }

  private readonly matrix = new THREE.Matrix4();
  private readonly tint = new THREE.Color();

  /** Eine Lampe je Tor auf beiden Banden, jede Seite zählt in ihrer Farbe von der Mitte nach außen. */
  private light(game: Hockey, dt: number): void {
    this.flashes = Math.max(this.flashes - dt * 0.8, 0);
    let i = 0;
    for (const [side, goals, color] of [[1, game.mine, '#5dffc8'], [-1, game.theirs, '#ff5a6e']] as const) {
      for (let k = 0; k < GOALS; k += 1) for (const x of [-1, 1]) {
        const isOn = k < goals;
        const chase = !this.calm && this.flashes > 0 && Math.floor(this.ms / 70 + k) % 3 === 0;
        const power = isOn ? 1 + (k === goals - 1 ? this.flashes * 0.8 : 0) : chase ? 0.7 : 0.06;
        this.lamps.setMatrixAt(i, this.matrix.makeScale(3.4, 1, 3.4).setPosition(x * (TABLE.x + 4), RIM + 0.7, side * (12 + k * 8.2)));
        this.lamps.setColorAt(i, this.tint.set(color).multiplyScalar(power));
        i += 1;
      }
    }
    this.lamps.instanceMatrix.needsUpdate = true;
    if (this.lamps.instanceColor) this.lamps.instanceColor.needsUpdate = true;
    this.burst.visible = this.flashes > 0;
    this.burst.scale.set(46, 1, 22 + (1 - this.flashes) * 40);
    (this.burst.material as THREE.MeshBasicMaterial).opacity = this.flashes ** 2 * 0.9;
  }

  private readonly look = new THREE.Vector3();

  /** Die Figur beugt sich so weit vor, wie ihre Hand reichen muss. */
  private act(game: Hockey, dtMs: number): void {
    const { person, look } = this;
    if (!person) return;
    const hand = game.rival;
    this.cheer = Math.max(this.cheer - dtMs, 0);
    const isBusy = this.cheer > 0;
    const far = isBusy ? 0.05 : THREE.MathUtils.clamp(0.16 + (hand.z + TABLE.z - 6) * 0.0098, 0.14, 0.7);
    this.lean = THREE.MathUtils.damp(this.lean, far, 9, dtMs / 1000);
    person.root.position.x = THREE.MathUtils.damp(person.root.position.x, isBusy ? 0 : hand.x * 0.55, 7, dtMs / 1000);
    person.lean({ forward: this.lean, side: 0 });
    if (isBusy) person.lookAt(look.set(0, 40, 200));
    else {
      const puck = game.pucks[0];
      person.lookAt(puck ? look.set(puck.x, 2, puck.z) : null);
      if (game.isNapping) person.setExpression('blink', 300);
      else if (person.expression === 'neutral') person.setExpression('focus', 900);
      const flip = person.spec.hand === 'left' ? -1 : 1;
      person.reach({ side: 'R', touch: 'palm', of: 'world', at: new THREE.Vector3(hand.x, 8.4, hand.z - 1), along: new THREE.Vector3(0, -0.42, 1), thumb: new THREE.Vector3(flip, 0, 0.25), curl: 0.62 });
    }
    person.update(dtMs);
    if (!isBusy) return;
    // Nach dem Jubel geht die Hand zurück an den Schläger.
    if (this.cheer - dtMs <= 0) person.play('watch', { fadeMs: 260 });
  }

  render(renderer: THREE.WebGLRenderer): void {
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.wanted = null;
    this.person?.dispose();
    this.person = null;
    for (const thing of this.held) thing.dispose();
  }
}
