import * as THREE from 'three';
import { fovOf } from '../bar/camera';
import { PUB, untilWall, type FloorPlan, type Spot } from '../bar/floor';
import { KALLE, PLACES, footprint, type Place } from '../bar/guests';
import { BAR_PLACES, inReach, isPlace, type TargetId } from '../bar/places';
import type { Sign } from '../bar/signs';
import { NO_KEYS, Stroll, type Steering } from '../bar/Stroll';
import { pickTarget, type Pixel, type Target } from '../bar/TapGesture';
import type { Gait } from '../bar/Walker';
import type { CharacterLibrary } from '../characters/CharacterLibrary';
import { FIGURES, type FigureId } from '../characters/figures';
import { walkPace } from '../characters/timing';
import type { CharacterView, ClipId, FigureSpec } from '../characters/types';
import type { Tier } from '../systems/QualityGovernor';
import { Guest } from './BarGuest';
import { BarTrophies, type Honours } from './BarTrophies';
import { createFootShadow } from './room';

/** Kalle eingerechnet. */
const GUEST_COUNT: Record<Tier, number> = { low: 3, medium: 5, high: 5 };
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

/** Namen stehen nur über Gästen in der Nähe, sonst hinge der Raum voller Schilder. */
const NAME_M = 4.6;
const NAME_UP = 0.36;

/** Wer heute da ist, auch wenn die Figur noch lädt. */
interface Company {
  id: FigureId;
  place: Place;
}

/** Die begehbare Kneipe: eigene Figur, Gäste, Licht und Kamera in der Szene des Spiels. */
export class BarStage {
  /** Statt durch den Raum zu gehen, ist man gleich da. Der Bildschirm blendet dabei über. */
  calm = false;
  onJump: (run: () => void) => void = (run) => run();
  /** Man steht vor dem Ort oder Gast, zu dem man wollte. */
  onArrive: (id: TargetId) => void = () => undefined;
  private readonly group = new THREE.Group();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.06, 20);
  private readonly stroll = new Stroll(PUB, START.at, START.heading);
  private readonly walker = this.stroll.walker;
  private readonly look = this.stroll.look;
  private readonly shadow = createFootShadow();
  private readonly lamp = new THREE.DirectionalLight('#ffdcb0', 1.35);
  private readonly trophies = new BarTrophies();
  private readonly mark: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private self: CharacterView | null = null;
  private guests: Guest[] = [];
  private company: Company[] = [];
  /** So viele Gäste sind bei diesem Besuch vorgesehen, auch wenn sie noch laden. */
  private planned = 0;
  private visit = 0;
  private frames = 0;
  private readonly shiftTo = new THREE.Vector2();
  private readonly shifted = new THREE.Vector2();
  private markMs = 0;
  private wanted: TargetId | null = null;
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
    this.group.add(new THREE.HemisphereLight('#ffdcae', '#4a2c18', 1.15), this.lamp, this.lamp.target, this.shadow, this.mark, this.trophies.group);
  }

  get isOpen(): boolean {
    return this.group.parent !== null;
  }

  /** Niemand geht oder dreht gerade den Blick. Nur dann darf sich die Bildschärfe ändern. */
  get isResting(): boolean {
    return this.stroll.idleMs > 500;
  }

  /** Öffnet die Bar. Wer schon da war, steht noch an derselben Stelle. Gäste kommen erst, wenn der alte Raum seinen Bildspeicher freigegeben hat. */
  async enter(spec: FigureSpec, tier: Tier, regulars: readonly FigureId[], honours: Honours, room: Promise<void>): Promise<void> {
    this.planned = GUEST_COUNT[tier];
    this.company = [{ id: 'kalle' as FigureId, place: KALLE }, ...regulars.slice(0, PLACES.length).map((id, i) => ({ id, place: PLACES[i] }))];
    this.trophies.show(honours);
    this.visit += 1;
    const { visit } = this;
    this.scene.add(this.group);
    this.stroll.keys = NO_KEYS;
    this.replan();
    const self = await this.library.create(spec, {}, 'self');
    if (visit !== this.visit) return this.drop(self);
    this.self = self;
    this.group.add(self.root);
    this.play(self, 'idle');
    await room;
    if (visit !== this.visit) return;
    // Einer nach dem anderen, sonst stockt das Bild beim Hochladen aller Bilder auf einmal.
    for (const [i, { id, place }] of this.company.entries()) {
      if (i >= this.planned) return;
      const view = await this.library.create(FIGURES[id], {}, 'guest');
      // Während des Ladens kann man gegangen oder das Gerät als zu langsam aufgefallen sein.
      if (visit !== this.visit || i >= this.planned) return this.drop(view);
      const guest = new Guest(id, place, view, this.shadow.clone(), Math.random);
      this.guests.push(guest);
      this.group.add(view.root, guest.shadow);
    }
  }

  private drop(view: CharacterView): void {
    view.dispose();
    void this.library.trim();
  }

  leave(): void {
    if (!this.isOpen) return;
    this.visit += 1;
    this.walker.stop();
    this.self?.dispose();
    this.self = null;
    this.keepGuests(0);
    this.wanted = null;
    this.shiftTo.set(0, 0);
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

  /** Tipp an einer Stelle des Bildes, gemessen von links oben. */
  tap(at: Pixel): void {
    const target = pickTarget(this.targets(), at);
    if (target) return this.walkTo(target);
    this.forget();
    const spot = this.floorAt(at);
    if (spot) this.go(spot, null);
  }

  /** Geht zu einem Ort oder Gast. Mit `now` steht man sofort dort. */
  walkTo(id: TargetId, now = false): void {
    this.forget();
    const goal = this.goalOf(id);
    if (!goal) return;
    this.wanted = id;
    this.look.talking = goal.aside;
    // Ist der Platz verstellt, steht man woanders und schaut trotzdem hin.
    this.go(goal.stand, goal.at, now);
  }

  /** Schiebt das Bild nach links und oben, damit die Karte nicht verdeckt, worum es geht. */
  shift(left: number, up: number): void {
    this.shiftTo.set(left, up);
  }

  /** Wer heute da ist, Kalle zuerst. */
  get present(): FigureId[] {
    return this.company.slice(0, this.planned).map(({ id }) => id);
  }

  /** Was man gerade vor sich hat. */
  get near(): TargetId | null {
    if (this.walker.isBusy) return null;
    const goals = [...BAR_PLACES.map(({ id }) => id), ...this.present].flatMap((id) => {
      const goal = this.goalOf(id);
      return goal ? [{ id: id as TargetId, ...goal }] : [];
    });
    return inReach(goals, this.walker.at, this.look.yaw);
  }

  /** Schilder über Orten und nahen Gästen, in Bildpunkten. */
  signs(): Sign[] {
    const list: [TargetId, number, number, number][] = BAR_PLACES.map(({ id, at, sign }) => [id, at.x, sign, at.z]);
    for (const guest of this.guests) if (guest.view.root.visible) list.push([guest.id, guest.place.x, guest.headY + NAME_UP, guest.place.z]);
    return list.flatMap(([id, x, y, z]) => {
      const spot = this.project(x, y, z);
      return spot && (isPlace(id) || spot.far < NAME_M) ? [{ id, ...spot }] : [];
    });
  }

  private goalOf(id: TargetId): { at: Spot; stand: Spot; aside: boolean } | null {
    const place = BAR_PLACES.find((entry) => entry.id === id);
    if (place) return { at: place.at, stand: place.stand, aside: place.low ?? false };
    const guest = this.company.slice(0, this.planned).find((entry) => entry.id === id);
    return guest ? { at: guest.place, stand: guest.place.meet, aside: true } : null;
  }

  private forget(): void {
    this.wanted = null;
    this.look.talking = false;
  }

  /** Einmal je Bild, `dtMs` ist Spielzeit. */
  update(dtMs: number): void {
    const { walker } = this;
    this.frames += 1;
    const { ahead, side } = this.stroll.keys;
    if (ahead !== 0 || side !== 0) this.wanted = null;
    if (this.stroll.step(dtMs, this.calm)) this.arrive();
    this.moveSelf(dtMs);
    this.moveGuests(dtMs);
    this.markMs = Math.max(this.markMs - dtMs, 0);
    this.mark.visible = this.markMs > 0 || walker.goal !== null;
    this.mark.material.opacity = walker.goal ? 0.85 : 0.85 * (this.markMs / MARK_MS);
    this.slide(dtMs);
    this.placeCamera(dtMs);
  }

  private slide(dtMs: number): void {
    const { shifted, shiftTo } = this;
    if (shifted.equals(shiftTo)) return;
    shifted.lerp(shiftTo, this.calm ? 1 : 1 - Math.exp((-7 * dtMs) / 1000));
    if (shifted.distanceTo(shiftTo) < 0.5) shifted.copy(shiftTo);
    this.frame();
  }

  private frame(): void {
    const { camera, shifted, size } = this;
    if (shifted.x === 0 && shifted.y === 0) camera.clearViewOffset();
    else camera.setViewOffset(size.w, size.h, shifted.x, shifted.y, size.w, size.h);
  }

  render(renderer: THREE.WebGLRenderer): void {
    const { x: w, y: h } = renderer.getSize(new THREE.Vector2());
    if (w !== this.size.w || h !== this.size.h) {
      this.size = { w, h };
      this.camera.aspect = w / h;
      this.camera.fov = fovOf(w / h);
      this.frame();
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

  private go(to: Spot, face: Spot | null, now = this.calm): void {
    const show = (goal: Spot): void => {
      this.mark.position.x = goal.x;
      this.mark.position.z = goal.z;
      this.markMs = MARK_MS;
    };
    if (now) {
      this.onJump(() => {
        if (!this.isOpen) return;
        this.stroll.jumpTo(to, face);
        this.arrive();
      });
      return;
    }
    show(this.stroll.goTo(to, face) ?? this.walker.at);
  }

  /** Angekommen: Ein Gast grüßt, dann geht seine Karte auf. */
  private arrive(): void {
    const id = this.wanted;
    this.wanted = null;
    const goal = id && this.goalOf(id);
    if (!id || !goal) return;
    const { at } = this.walker;
    if (!isPlace(id)) {
      if (Math.hypot(at.x - goal.at.x, at.z - goal.at.z) > GREET_M) return;
      this.guests.find((guest) => guest.id === id)?.greet();
    }
    this.onArrive(id);
  }

  /** Plätze zählen schon, bevor der Gast geladen ist. Sonst erschiene er mitten in der eigenen Figur. */
  private replan(): void {
    const pillars = [...PUB.pillars, ...PLACES.slice(0, Math.max(this.planned - 1, 0)).map(footprint)];
    const plan: FloorPlan = { ...PUB, pillars };
    this.walker.setPlan(plan);
  }

  private keepGuests(count: number): void {
    for (const guest of this.guests.splice(count)) guest.dispose();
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
      guest.tick(dtMs, this.wanted === guest.id);
      const far = Math.hypot(eye.x - place.x, eye.z - place.z);
      const blocks = far <= TOO_CLOSE_M || toLine(place, eye, at) < IN_LINE_M;
      const seen = !blocks && this.frustum.intersectsSphere(sphere.set(point.set(place.x, 0.9, place.z), 1.05));
      view.root.visible = seen;
      guest.shadow.visible = seen && !place.up;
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
      .map((guest) => [guest.id, guest.place.x, guest.headY - 0.28, guest.place.z, 0.42]);
    for (const { id, at, r, sign } of BAR_PLACES) list.push([id, at.x, at.y, at.z, r], [id, at.x, sign, at.z, 0.12]);
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    return list.flatMap(([id, x, y, z, r]) => {
      const spot = this.project(x, y, z);
      return spot ? [{ id, ...spot, r: ((r / spot.far / half) * this.size.h) / 2 }] : [];
    });
  }

  /** Bildpunkt einer Stelle im Raum, `null` hinter der Kamera. */
  private project(x: number, y: number, z: number): (Pixel & { far: number }) | null {
    const far = this.camera.position.distanceTo(point.set(x, y, z));
    point.project(this.camera);
    return point.z > 1 ? null : { x: ((point.x + 1) / 2) * this.size.w, y: ((1 - point.y) / 2) * this.size.h, far };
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
