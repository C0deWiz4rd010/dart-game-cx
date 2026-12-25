import * as THREE from 'three';
import { fovOf, type ViewKind } from '../bar/camera';
import { PUB, untilWall, type FloorPlan, type Pillar, type Spot } from '../bar/floor';
import { NO_KEYS, Stroll, type Steering } from '../bar/Stroll';
import { pickTarget, type Pixel, type Target } from '../bar/TapGesture';
import type { Gait } from '../bar/Walker';
import type { CharacterLibrary } from '../characters/CharacterLibrary';
import { FIGURES, type FigureId } from '../characters/figures';
import { walkPace } from '../characters/timing';
import type { CharacterView, ClipId, FigureSpec } from '../characters/types';
import type { Tier } from '../systems/QualityGovernor';
import { createFootShadow } from './room';
import { BULL_WORLD, OCHE_Z } from './units';

/** Wo ein Gast steht und wo man sich hinstellt, um mit ihm zu reden. */
interface Place extends Spot {
  id: FigureId;
  heading: number;
  meet?: Spot;
  /** Hinter der Theke liegt ein Podest, sonst schaute Kalle kaum darüber. */
  up?: number;
}

/** Zum Messen: Kalle hinter der Theke, vier Gäste im Raum. Wer vorn steht, bleibt auch auf schwachen Geräten. */
const GUESTS: readonly Place[] = [
  { id: 'kalle', x: 0.02, z: 5.74, heading: Math.PI, meet: { x: 0.02, z: 4.36 }, up: 0.2 },
  { id: 'heinz', x: -2.12, z: 3.3, heading: -2.4 },
  { id: 'mia', x: 2.1, z: 3.28, heading: 2.5 },
  { id: 'selma', x: -3.4, z: 2.75, heading: 0.9 },
  { id: 'bruno', x: 3.42, z: 2.7, heading: -0.95 }
];
const GUEST_COUNT: Record<Tier, number> = { low: 3, medium: 5, high: 5 };
const GUEST_R = 0.27;
/** Abstand beim Reden. */
const TALK_M = 0.95;
/** So nah muss man sein, damit ein Gast herschaut. */
const NOTICE_M = 2.6;
/** Entfernte Gäste bewegen sich nur in jedem so vielten Bild. */
const FAR_M = 3.6;
const FAR_EVERY = 3;
/** So nah an der Kamera oder an ihrer Sichtlinie zur eigenen Figur würde ein Gast das Bild verstellen. */
const TOO_CLOSE_M = 0.5;
const IN_LINE_M = 0.42;
/** Weiter weg grüßt niemand, etwa wenn der Weg versperrt war. */
const GREET_M = 1.7;
const MARK_MS = 700;
const CLIP: Record<Gait, ClipId> = { stand: 'idle', turn: 'turn', walk: 'walk' };
const EYE_SHARE = 0.86;
/** Man steht vor der Scheibe und schaut in die Kneipe. */
const START = { at: { x: 0.55, z: 2.45 }, heading: -0.12 };

interface Guest {
  place: Place;
  view: CharacterView;
  shadow: THREE.Object3D;
  /** Zeit, die noch nicht in der Bewegung steckt. */
  owedMs: number;
}

type TargetId = FigureId | 'scheibe';

/** Die begehbare Kneipe: eigene Figur, Gäste, Licht und Kamera in der Szene des Spiels. */
export class BarStage {
  /** Statt durch den Raum zu gehen, ist man gleich da. Der Bildschirm blendet dabei über. */
  calm = false;
  onJump: (run: () => void) => void = (run) => run();
  private readonly group = new THREE.Group();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.06, 20);
  private readonly stroll = new Stroll(PUB, START.at, START.heading);
  private readonly walker = this.stroll.walker;
  private readonly look = this.stroll.look;
  private readonly shadow = createFootShadow();
  private readonly lamp = new THREE.DirectionalLight('#ffdcb0', 1.35);
  private readonly mark: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private self: CharacterView | null = null;
  private guests: Guest[] = [];
  /** So viele Gäste sind bei diesem Besuch vorgesehen, auch wenn sie noch laden. */
  private planned = 0;
  private visit = 0;
  private frames = 0;
  private markMs = 0;
  private talkTo: FigureId | null = null;
  private size = { w: 1, h: 1 };
  private readonly ray = new THREE.Raycaster();
  private readonly frustum = new THREE.Frustum();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly library: CharacterLibrary
  ) {
    this.mark = new THREE.Mesh(
      new THREE.RingGeometry(0.15, 0.19, 28),
      new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
    );
    this.mark.rotation.x = -Math.PI / 2;
    this.mark.position.y = 0.012;
    // Das gebackene Licht der Kneipe erreicht Figuren nicht. Warm von oben, dunkel vom Holzboden, dazu eine Lampe hinter der Kamera.
    this.group.add(new THREE.HemisphereLight('#ffdcae', '#4a2c18', 1.15), this.lamp, this.lamp.target, this.shadow, this.mark);
  }

  get isOpen(): boolean {
    return this.group.parent !== null;
  }

  /** Niemand geht oder dreht gerade den Blick. Nur dann darf sich die Bildschärfe ändern. */
  get isResting(): boolean {
    return this.stroll.idleMs > 500;
  }

  get view(): ViewKind {
    return this.look.kind;
  }

  /** Öffnet die Bar. Wer schon da war, steht noch an derselben Stelle. */
  async enter(spec: FigureSpec, tier: Tier): Promise<void> {
    this.planned = GUEST_COUNT[tier];
    this.visit += 1;
    const { visit } = this;
    this.scene.add(this.group);
    this.stroll.keys = NO_KEYS;
    this.replan();
    const self = await this.library.create(spec, {}, 'self');
    if (visit !== this.visit) return self.dispose();
    this.self = self;
    this.group.add(self.root);
    this.play(self, 'idle');
    // Einer nach dem anderen, sonst stockt das Bild beim Hochladen aller Bilder auf einmal.
    for (const [i, place] of GUESTS.entries()) {
      if (i >= this.planned) return;
      const view = await this.library.create(FIGURES[place.id], {}, 'guest');
      if (visit !== this.visit) return view.dispose();
      // Während des Ladens kann das Gerät als zu langsam aufgefallen sein.
      if (i >= this.planned) {
        view.dispose();
        return void this.library.trim();
      }
      this.seat(place, view);
    }
  }

  leave(): void {
    if (!this.isOpen) return;
    this.visit += 1;
    this.walker.stop();
    this.self?.dispose();
    this.self = null;
    this.keepGuests(0);
    this.talkTo = null;
    this.group.removeFromParent();
    void this.library.trim();
  }

  /** Schwache Geräte bekommen weniger Gäste. Wer schon weg ist, kommt erst beim nächsten Besuch wieder. */
  setTier(tier: Tier): void {
    if (this.planned <= GUEST_COUNT[tier]) return;
    this.planned = GUEST_COUNT[tier];
    this.keepGuests(this.planned);
    this.replan();
    void this.library.trim();
  }

  steer(steering: Steering): void {
    this.stroll.keys = steering;
    this.stroll.idleMs = 0;
  }

  /** Blick drehen, Winkel im Bogenmaß. */
  turn(yaw: number, pitch: number): void {
    this.look.turn(yaw, pitch);
    this.stroll.idleMs = 0;
  }

  /** Wechselt zwischen Schulterblick und eigenen Augen. */
  toggleView(): ViewKind {
    return this.look.toggle();
  }

  /** Tipp an einer Stelle des Bildes, gemessen von links oben. */
  tap(at: Pixel): void {
    const target = pickTarget(this.targets(), at);
    this.look.talking = false;
    this.talkTo = null;
    if (target === 'scheibe') return this.go({ x: 0, z: OCHE_Z + 0.2 }, Math.PI);
    const guest = this.guests.find(({ place }) => place.id === target);
    if (guest) return this.approach(guest);
    const spot = this.floorAt(at);
    if (spot) this.go(spot, null);
  }

  /** Einmal je Bild, `dtMs` ist Spielzeit. */
  update(dtMs: number): void {
    const { walker } = this;
    this.frames += 1;
    const { ahead, side } = this.stroll.keys;
    if (ahead !== 0 || side !== 0) this.talkTo = null;
    if (this.stroll.step(dtMs, this.calm)) this.greet();
    this.moveSelf(dtMs);
    this.moveGuests(dtMs);
    this.markMs = Math.max(this.markMs - dtMs, 0);
    this.mark.visible = this.markMs > 0 || walker.goal !== null;
    this.mark.material.opacity = walker.goal ? 0.85 : 0.85 * (this.markMs / MARK_MS);
    this.placeCamera(dtMs);
  }

  render(renderer: THREE.WebGLRenderer): void {
    const { x: w, y: h } = renderer.getSize(new THREE.Vector2());
    if (w !== this.size.w || h !== this.size.h) {
      this.size = { w, h };
      this.camera.aspect = w / h;
      this.camera.fov = fovOf(w / h);
      this.camera.updateProjectionMatrix();
      this.placeCamera(0);
    }
    renderer.render(this.scene, this.camera);
  }

  private get headY(): number {
    return (this.self?.spec.height ?? 1.6) * EYE_SHARE;
  }

  private play(view: CharacterView, clip: ClipId): void {
    view.play(clip, { fadeMs: 170 });
  }

  private go(to: Spot, face: number | Spot | null): void {
    const show = (goal: Spot): void => {
      this.mark.position.x = goal.x;
      this.mark.position.z = goal.z;
      this.markMs = MARK_MS;
    };
    if (this.calm) {
      this.onJump(() => {
        this.stroll.jumpTo(to, face);
        this.greet();
      });
      return;
    }
    show(this.stroll.goTo(to, face) ?? this.walker.at);
  }

  private approach({ place }: Guest): void {
    const { at } = this.walker;
    this.talkTo = place.id;
    this.look.talking = true;
    const far = Math.max(Math.hypot(at.x - place.x, at.z - place.z), 0.01);
    const meet = place.meet ?? { x: place.x + ((at.x - place.x) / far) * TALK_M, z: place.z + ((at.z - place.z) / far) * TALK_M };
    // Ist der Platz verstellt, steht man woanders und schaut trotzdem den Gast an.
    this.go(meet, { x: place.x, z: place.z });
  }

  /** Angekommen: Der Gast, zu dem man wollte, grüßt. */
  private greet(): void {
    const guest = this.guests.find(({ place }) => place.id === this.talkTo);
    if (!guest) return;
    this.talkTo = null;
    const { at } = this.walker;
    if (Math.hypot(at.x - guest.place.x, at.z - guest.place.z) > GREET_M) return;
    guest.view.setExpression('smile', 2600);
    guest.view.talk(1100);
  }

  /** Plätze zählen schon, bevor der Gast geladen ist. Sonst erschiene er mitten in der eigenen Figur. */
  private replan(): void {
    const pillars: Pillar[] = [...PUB.pillars, ...GUESTS.slice(0, this.planned).map(({ x, z }) => ({ x, z, r: GUEST_R }))];
    const plan: FloorPlan = { ...PUB, pillars };
    this.walker.setPlan(plan);
  }

  private seat(place: Place, view: CharacterView): void {
    view.root.position.set(place.x, place.up ?? 0, place.z);
    view.root.rotation.y = place.heading;
    view.play(place.id === 'selma' || place.id === 'bruno' ? 'watch' : 'idle', { fadeMs: 0 });
    // Sonst atmen alle im Gleichschritt.
    view.update(700 * this.guests.length);
    const shadow = this.shadow.clone();
    shadow.position.set(place.x, 0.008, place.z);
    this.guests.push({ place, view, shadow, owedMs: 0 });
    this.group.add(view.root, shadow);
  }

  private keepGuests(count: number): void {
    for (const { view, shadow } of this.guests.splice(count)) {
      view.dispose();
      shadow.removeFromParent();
    }
  }

  private moveSelf(dtMs: number): void {
    const { self, walker } = this;
    if (!self) return;
    self.root.position.set(walker.at.x, 0, walker.at.z);
    self.root.rotation.y = walker.heading;
    this.shadow.position.set(walker.at.x, 0.008, walker.at.z);
    this.play(self, CLIP[walker.gait]);
    if (walker.gait === 'walk') self.pace(Math.max(walkPace(walker.speed, self.spec.legScale), 0.45));
    self.update(dtMs);
  }

  private moveGuests(dtMs: number): void {
    const { at } = this.walker;
    const eye = this.camera.position;
    this.frustum.setFromProjectionMatrix(matrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    this.guests.forEach((guest, i) => {
      const { place, view } = guest;
      guest.owedMs += dtMs;
      const far = Math.hypot(eye.x - place.x, eye.z - place.z);
      const blocks = far <= TOO_CLOSE_M || (this.look.kind === 'shoulder' && toLine(place, eye, at) < IN_LINE_M);
      const seen = !blocks && this.frustum.intersectsSphere(sphere.set(point.set(place.x, 0.9, place.z), 1.05));
      view.root.visible = guest.shadow.visible = seen;
      if (!seen || (far > FAR_M && (this.frames + i) % FAR_EVERY !== 0)) return;
      const near = Math.hypot(at.x - place.x, at.z - place.z) < NOTICE_M;
      view.lookAt(near ? point.set(at.x, this.headY, at.z) : null);
      view.update(Math.min(guest.owedMs, 400));
      guest.owedMs = 0;
    });
  }

  private placeCamera(dtMs: number): void {
    const { camera, walker } = this;
    const { eye, target, showsSelf } = this.look.place(walker.at, this.headY, camera.aspect, dtMs);
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(target.x, target.y, target.z);
    camera.updateMatrixWorld();
    if (this.self) this.self.root.visible = showsSelf;
    this.shadow.visible = showsSelf;
    // Die Lampe steht schräg über der Kamera, damit Gesichter Form behalten.
    const [dx, dz] = [target.x - eye.x, target.z - eye.z];
    this.lamp.position.set(eye.x + dz * 1.4, eye.y + 1.7, eye.z - dx * 1.4);
    this.lamp.target.position.set(eye.x + dx * 2.4, 0.9, eye.z + dz * 2.4);
  }

  private targets(): Target<TargetId>[] {
    const list: [TargetId, number, number, number, number][] = this.guests
      .filter(({ view }) => view.root.visible)
      .map(({ place, view }) => [place.id, place.x, view.spec.height * 0.68 + (place.up ?? 0), place.z, 0.42]);
    list.push(['scheibe', BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z, 0.3]);
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    return list.flatMap(([id, x, y, z, r]) => {
      const far = this.camera.position.distanceTo(point.set(x, y, z));
      point.project(this.camera);
      if (point.z > 1) return [];
      return [{ id, x: ((point.x + 1) / 2) * this.size.w, y: ((1 - point.y) / 2) * this.size.h, r: ((r / far / half) * this.size.h) / 2, far }];
    });
  }

  /** Die Stelle am Boden unter einem Bildpunkt. Über dem Horizont geht es in diese Richtung bis zur Wand. */
  private floorAt({ x, y }: Pixel): Spot | null {
    this.ray.setFromCamera(new THREE.Vector2((x / this.size.w) * 2 - 1, 1 - (y / this.size.h) * 2), this.camera);
    const { origin, direction } = this.ray.ray;
    const flat = Math.hypot(direction.x, direction.z);
    if (flat < 1e-3) return null;
    const far = direction.y < -1e-3 ? (-origin.y / direction.y) * flat : Infinity;
    return untilWall(PUB, origin, Math.atan2(direction.x, direction.z), far);
  }
}

/** Abstand eines Gasts von der Strecke zwischen Kamera und eigener Figur, von oben gesehen. */
const toLine = (guest: Spot, eye: Spot, self: Spot): number => {
  const [dx, dz] = [self.x - eye.x, self.z - eye.z];
  const share = THREE.MathUtils.clamp(((guest.x - eye.x) * dx + (guest.z - eye.z) * dz) / Math.max(dx * dx + dz * dz, 1e-6), 0, 1);
  return Math.hypot(guest.x - eye.x - dx * share, guest.z - eye.z - dz * share);
};

const matrix = new THREE.Matrix4();
const point = new THREE.Vector3();
const sphere = new THREE.Sphere();
