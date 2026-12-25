import * as THREE from 'three';
import { fovOf } from '../bar/camera';
import { PUB, pushOut, untilWall, type FloorPlan, type Spot } from '../bar/floor';
import { withDecor, type Decor, type Solid } from '../bar/decor';
import { Chatter, type Talk } from '../bar/Chatter';
import { Footfall } from '../bar/Footfall';
import { KALLE, PLACES, footprint, type Place } from '../bar/guests';
import { BAR_PLACES, inReach, isPlace, type CardId, type TargetId } from '../bar/places';
import type { Sign } from '../bar/signs';
import { NO_KEYS, Stroll, type Steering } from '../bar/Stroll';
import { pickTarget, type Pixel, type Target } from '../bar/TapGesture';
import { Walker, type Gait } from '../bar/Walker';
import type { CharacterLibrary } from '../characters/CharacterLibrary';
import { FIGURES, type FigureId } from '../characters/figures';
import { walkPace } from '../characters/timing';
import type { CharacterView, ClipId, FigureSpec } from '../characters/types';
import type { Tier } from '../systems/QualityGovernor';
import { Guest } from './BarGuest';
import { BarDecor } from './BarDecor';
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

/** Vor der Scheibe: man selbst an der Wurflinie, der Gegner rechts davor, wo ihn auch ein hochkant gehaltenes Handy zeigt. */
const DUEL = { self: { x: 0, z: 2.57 }, rival: { x: 0.72, z: 1.5 } };
/** Der Gegner geht einen Augenblick später los, sonst liefen beide ineinander. */
const FOLLOW_MS = 450;
const DUEL_REST_MS = 900;
/** Länger dauert der Weg nie, dann geht es ohne Ankunft los. */
const DUEL_MOST_MS = 6500;
/** Von der Wand löst er sich weich, statt zu springen. */
const PUSH_OFF_MS = 350;
const JUKEBOX = { x: 2.15, z: 0.45 };

/** Gemeinsamer Weg zur Scheibe nach dem Herausfordern. */
interface Duel {
  guest: Guest;
  walker: Walker;
  steps: Footfall;
  /** Abstand vom Platz bis dahin, wo Gehen möglich ist. */
  from: Spot;
  ms: number;
  restMs: number;
  done: () => void;
}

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
  /** Wessen Karte gerade offen ist, oder die Liste. Solange bleiben alle Gäste da. */
  host: CardId | null = null;
  /** Man steht vor dem Ort oder Gast, zu dem man wollte. */
  onArrive: (id: TargetId) => void = () => undefined;
  /** Ein Fuß setzt auf, eigene Schritte sind lauter. */
  onStep: (gain: number, pan: number) => void = () => undefined;
  /** Zwei Gäste stoßen an. */
  onToast: () => void = () => undefined;
  private readonly group = new THREE.Group();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.06, 20);
  private readonly stroll = new Stroll(PUB, START.at, START.heading);
  private readonly walker = this.stroll.walker;
  private readonly look = this.stroll.look;
  private readonly shadow = createFootShadow();
  private readonly lamp = new THREE.DirectionalLight('#ffdcb0', 1.35);
  private readonly trophies = new BarTrophies();
  private readonly decor = new BarDecor(this.shadow);
  /** Grundriss samt Einrichtung, noch ohne Gäste. */
  private floor: FloorPlan = PUB;
  private readonly mark: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private self: CharacterView | null = null;
  private guests: Guest[] = [];
  private company: Company[] = [];
  /** So viele Gäste sind bei diesem Besuch vorgesehen, auch wenn sie noch laden. */
  private planned = 0;
  private visit = 0;
  private frames = 0;
  private readonly steps = new Footfall();
  private chatter: Chatter | null = null;
  private speech: { id: FigureId; text: string; ms: number } | null = null;
  private duel: Duel | null = null;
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
    this.group.add(new THREE.HemisphereLight('#ffdcae', '#4a2c18', 1.15), this.lamp, this.lamp.target, this.shadow, this.mark, this.trophies.group, this.decor.group);
  }

  get isOpen(): boolean {
    return this.group.parent !== null;
  }

  /** Niemand geht, dreht den Blick oder redet gerade mit einem Gast. Nur dann dürfen sich Bildschärfe und Gästezahl ändern. */
  get isResting(): boolean {
    return this.stroll.idleMs > 500 && this.host === null && !this.duel;
  }

  /** Öffnet die Bar. Wer schon da war, steht noch an derselben Stelle. Gäste kommen erst, wenn der alte Raum seinen Bildspeicher freigegeben hat. */
  async enter(spec: FigureSpec, tier: Tier, regulars: readonly FigureId[], honours: Honours, decor: readonly Decor[], talks: readonly Talk[], room: Promise<void>): Promise<void> {
    this.planned = GUEST_COUNT[tier];
    this.company = [{ id: 'kalle' as FigureId, place: KALLE }, ...regulars.slice(0, PLACES.length).map((id, i) => ({ id, place: PLACES[i] }))];
    this.trophies.show(honours);
    this.chatter = new Chatter(talks, Math.random);
    this.speech = null;
    this.visit += 1;
    const { visit } = this;
    this.scene.add(this.group);
    this.stroll.keys = NO_KEYS;
    // Hindernisse gelten sofort, zu sehen ist die Einrichtung erst mit dem Raum.
    this.floor = withDecor(PUB, decor);
    this.look.furnish(solidsOf(decor));
    this.replan();
    const self = await this.library.create(spec, {}, 'self');
    if (visit !== this.visit) return this.drop(self);
    this.self = self;
    this.group.add(self.root);
    this.play(self, 'idle');
    await room;
    if (visit !== this.visit) return;
    await this.decor.show(decor);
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
    this.duel = null;
    this.speech = null;
    this.shiftTo.set(0, 0);
    this.decor.clear();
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
    if (this.duel) return this.hurry();
    const target = pickTarget(this.targets(), at);
    if (target) return this.walkTo(target);
    this.forget();
    const spot = this.floorAt(at);
    if (spot) this.go(spot, null, null);
  }

  /** Etwas Neues steht in der Bar, und man schaut es sich gleich an. */
  furnish(decor: readonly Decor[], fresh: Decor): void {
    this.floor = withDecor(PUB, decor);
    this.look.furnish(solidsOf(decor));
    this.replan();
    void this.decor.show(decor);
    this.forget();
    this.look.talking = fresh.low ?? false;
    this.go(fresh.stand, fresh.at, null, true);
  }

  /** Bleibt stehen und will nirgends mehr hin. */
  halt(): void {
    if (this.duel) return;
    this.forget();
    this.walker.stop();
  }

  /** Geht zu einem Ort oder Gast. Mit `now` steht man sofort dort. */
  walkTo(id: TargetId, now = false): void {
    this.forget();
    const goal = this.goalOf(id);
    if (!goal) return;
    this.look.talking = goal.aside;
    // Ist der Platz verstellt, steht man woanders und schaut trotzdem hin.
    this.go(goal.stand, goal.at, id, now);
  }

  /** Ein stehender Gast kommt mit zur Scheibe. Liefert `false`, wenn es gleich losgehen kann. */
  walkToBoard(id: FigureId, done: () => void): boolean {
    const guest = this.guests.find((entry) => entry.id === id);
    if (this.calm || this.duel || !guest?.isStanding) return false;
    this.forget();
    this.endTalk();
    const others = this.company.slice(0, this.planned).filter((entry) => entry.id !== id && entry.id !== 'kalle');
    const plan: FloorPlan = { ...this.floor, pillars: [...this.floor.pillars, ...others.map(({ place }) => footprint(place))] };
    const at = pushOut(plan, guest.at);
    this.duel = { guest, walker: new Walker(plan, at, guest.place.heading), steps: new Footfall(), from: { x: guest.at.x - at.x, z: guest.at.z - at.z }, ms: 0, restMs: 0, done };
    this.go(DUEL.self, { x: 0, z: 0 }, null);
    return true;
  }

  /** Den Weg überspringen. */
  hurry(): void {
    const { duel } = this;
    this.duel = null;
    duel?.done();
  }

  /** Doch nicht: Der Gast geht zurück an seinen Platz. */
  stay(): void {
    const { duel } = this;
    this.duel = null;
    if (!duel) return;
    duel.guest.settle();
    this.walker.stop();
  }

  /** Stimmen und Musik je nach Standort, 1 ist die übliche Lautstärke. */
  get hearing(): { voices: number; music: number } {
    const { x, z } = this.walker.at;
    const toBox = Math.hypot(x - JUKEBOX.x, z - JUKEBOX.z);
    return { voices: THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(z, 0.8, 4.4), 0.8, 4.4, 0.6, 1.7), music: 1 + 0.7 * Math.max(1 - toBox / 3.2, 0) };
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
    if (this.walker.isBusy || this.duel) return null;
    const goals = [...BAR_PLACES.map(({ id }) => id), ...this.present].flatMap((id) => {
      const goal = this.goalOf(id);
      return goal ? [{ id: id as TargetId, ...goal }] : [];
    });
    return inReach(goals, this.walker.at, this.look.yaw);
  }

  /** Schilder über Orten und nahen Gästen, in Bildpunkten. */
  signs(): Sign[] {
    const list: [TargetId, number, number, number][] = BAR_PLACES.map(({ id, at, sign }) => [id, at.x, sign, at.z]);
    for (const guest of this.guests) if (guest.view.root.visible) list.push([guest.id, guest.at.x, guest.headY + NAME_UP, guest.at.z]);
    return list.flatMap(([id, x, y, z]) => {
      const spot = this.project(x, y, z);
      if (!spot) return [];
      if (this.speech?.id === id) return [{ id, ...spot, says: this.speech.text }];
      return isPlace(id) || spot.far < NAME_M ? [{ id, ...spot }] : [];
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
    if (ahead !== 0 || side !== 0) {
      this.wanted = null;
      if (this.duel) return this.hurry();
    }
    if (this.stroll.step(dtMs, this.calm)) this.arrive();
    this.moveSelf(dtMs);
    this.moveDuel(dtMs);
    this.gossip(dtMs);
    this.moveGuests(dtMs);
    this.decor.update(dtMs, this.calm);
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

  /** `wanted` ist der Ort oder Gast, dessen Karte bei der Ankunft aufgeht. */
  private go(to: Spot, face: Spot | null, wanted: TargetId | null, now = this.calm): void {
    const show = (goal: Spot): void => {
      this.mark.position.x = goal.x;
      this.mark.position.z = goal.z;
      this.markMs = MARK_MS;
    };
    if (now) {
      // Sonst käme er während der Blende noch am alten Ziel an.
      this.walker.stop();
      this.onJump(() => {
        if (!this.isOpen) return;
        this.wanted = wanted;
        this.stroll.jumpTo(to, face);
        this.arrive();
      });
      return;
    }
    this.wanted = wanted;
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
    const { floor } = this;
    this.walker.setPlan({ ...floor, pillars: [...floor.pillars, ...PLACES.slice(0, Math.max(this.planned - 1, 0)).map(footprint)] });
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
    const pace = walker.gait === 'walk' ? Math.max(walkPace(walker.speed, self.spec.legScale), 0.45) : null;
    if (pace !== null) self.pace(pace);
    if (this.steps.step(dtMs, pace)) this.onStep(1, 0);
    self.update(dtMs);
  }

  private moveDuel(dtMs: number): void {
    const { duel } = this;
    if (!duel) return;
    const { guest, walker, from } = duel;
    if (duel.ms < FOLLOW_MS && duel.ms + dtMs >= FOLLOW_MS) walker.goTo(DUEL.rival, DUEL.self);
    duel.ms += dtMs;
    walker.step(dtMs);
    const left = Math.max(1 - duel.ms / PUSH_OFF_MS, 0);
    guest.moveTo({ x: walker.at.x + from.x * left, z: walker.at.z + from.z * left }, walker.heading);
    guest.view.play(CLIP[walker.gait], { fadeMs: 200 });
    const pace = walker.gait === 'walk' ? Math.max(walkPace(walker.speed, guest.view.spec.legScale), 0.45) : null;
    if (pace !== null) guest.view.pace(pace);
    if (duel.steps.step(dtMs, pace)) this.onStep(0.5, THREE.MathUtils.clamp((this.walker.at.x - walker.at.x) * Math.cos(this.look.yaw) * 0.5, -0.8, 0.8));
    const there = duel.ms > FOLLOW_MS && !walker.isBusy && !this.walker.isBusy;
    duel.restMs = there ? duel.restMs + dtMs : 0;
    if (duel.restMs >= DUEL_REST_MS || duel.ms >= DUEL_MOST_MS) this.hurry();
  }

  /** Gespräche unter den Gästen. Wer mit dem Spieler zu tun hat, redet nicht nebenher. */
  private gossip(dtMs: number): void {
    if (this.speech && (this.speech.ms -= dtMs) <= 0) this.speech = null;
    const free = this.duel ? [] : this.guests.filter(({ id }) => id !== this.wanted && id !== this.host);
    const event = this.chatter?.step(dtMs, free.map(({ id }) => id));
    if (!event) return;
    if (event.t === 'line') {
      const [speaker, listener] = [event.speaker, event.listener].map((id) => this.guests.find((guest) => guest.id === id));
      if (!speaker || !listener) return;
      speaker.focus = new THREE.Vector3(listener.at.x, listener.headY, listener.at.z);
      listener.focus = new THREE.Vector3(speaker.at.x, speaker.headY, speaker.at.z);
      speaker.say(event.ms - 700);
      listener.view.setExpression('smile', event.ms);
      this.speech = { id: event.speaker, text: event.text, ms: event.ms };
      return;
    }
    const pair = this.guests.filter(({ id }) => event.who.includes(id));
    if (event.t === 'end') {
      for (const guest of pair) guest.focus = null;
      this.speech = null;
      return;
    }
    pair.forEach((guest) => guest.sip());
    this.onToast();
  }

  private endTalk(): void {
    this.speech = null;
    for (const guest of this.guests) guest.focus = null;
  }

  private moveGuests(dtMs: number): void {
    const { at } = this.walker;
    const eye = this.camera.position;
    this.frustum.setFromProjectionMatrix(matrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    this.guests.forEach((guest, i) => {
      const { place, at: spot, view } = guest;
      guest.owedMs += dtMs;
      const walks = this.duel?.guest === guest;
      guest.tick(dtMs, walks || this.wanted === guest.id);
      const far = Math.hypot(eye.x - spot.x, eye.z - spot.z);
      const blocks = far <= TOO_CLOSE_M || toLine(spot, eye, at) < IN_LINE_M;
      const seen = !blocks && this.frustum.intersectsSphere(sphere.set(point.set(spot.x, 0.9, spot.z), 1.05));
      view.root.visible = seen;
      guest.shadow.visible = seen && !place.up;
      if (!seen || (!walks && far > FAR_M && (this.frames + i) % FAR_EVERY !== 0)) return;
      const near = Math.hypot(at.x - spot.x, at.z - spot.z) < NOTICE_M;
      // Wer unterwegs ist, schaut nach vorn.
      view.lookAt(guest.focus ?? (near && !walks ? point.set(at.x, this.headY, at.z) : null));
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
      .map((guest) => [guest.id, guest.at.x, guest.headY - 0.28, guest.at.z, 0.42]);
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

const solidsOf = (decor: readonly Decor[]): Solid[] => decor.flatMap(({ solid }) => (solid ? [solid] : []));

const matrix = new THREE.Matrix4();
const point = new THREE.Vector3();
const sphere = new THREE.Sphere();
