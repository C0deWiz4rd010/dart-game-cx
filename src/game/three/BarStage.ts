import type { Clue } from '../tale/clues';
import * as THREE from 'three';
import { releaseMaps } from './programs';
import { fovOf } from '../bar/camera';
import { WindowGaze, windowDistance } from '../bar/gaze';
import { PUB, untilWall, type FloorPlan, type Pillar, type Spot } from '../bar/floor';
import { withDecor, type Prop, type Solid } from '../bar/decor';
import { Chatter, type Talk } from '../bar/Chatter';
import { Footfall } from '../bar/Footfall';
import { Momentum, UPRIGHT } from '../characters/posture';
import { footprint, type Place } from '../bar/guests';
import { BOARD, DUEL } from '../bar/oche';
import { inReach, isPlace, type BarPlace, type CardId, type PlaceId, type TargetId } from '../bar/places';
import { PRESS_PLACE } from '../bar/pressWall';
import { SCENE_SITES, SITES, type Site, type VenueId } from '../bar/sites';
import type { Sign } from '../bar/signs';
import { NO_KEYS, Stroll, type Steering } from '../bar/Stroll';
import { headingTo } from '../bar/Walker';
import { pickTarget, type Pixel, type Target } from '../bar/TapGesture';
import type { CharacterLibrary } from '../characters/CharacterLibrary';
import { FIGURES, type FigureId } from '../characters/figures';
import { walkPace } from '../characters/timing';
import type { CharacterView, ClipId, FigureSpec } from '../characters/types';
import type { PubDart } from '../bar/PubGame';
import type { DartSet } from '../darts/catalogue';
import type { Tier } from '../systems/QualityGovernor';
import { ArcadeDecor } from './ArcadeDecor';
import type { PlushId } from '../arcade/plush';
import { BarCat } from './BarCat';
import { BarDecor } from './BarDecor';
import { BarFinds } from './BarFinds';
import { EveningProps } from './EveningProps';
import { EVENING_PLACES, type Evening } from '../bar/evenings';
import { BarGame, type PubLines } from './BarGame';
import { Guest } from './BarGuest';
import { BarTrophies, type Honours } from './BarTrophies';
import { PressWall, type PressNotice } from './PressWall';
import { CupBoard, type CupNotice } from './CupBoard';
import type { DartModelCache } from './dartFactory';
import { BarToast } from './BarToast';
import { GAIT_CLIP, GuestWalk } from './GuestWalk';
import { MedalCase } from './MedalCase';
import { PlushGuests } from './PlushGuests';
import { createFootShadow } from './room';
import { SceneDirector } from './SceneDirector';
import { ScoreBoard, type ScoreNotice } from './ScoreBoard';
import type { Say, SceneSet, Who } from '../tale/script';

/** Kalle eingerechnet. */
export const GUEST_COUNT: Record<Tier, number> = { low: 3, medium: 5, high: 5 };
/** So nah muss man sein, damit ein Gast herschaut. */
const NOTICE_M = 2.6;
/** So nah kommt man vorbei, damit jemand etwas sagt, und höchstens so oft. */
const REMARK_M = 1.9;
const REMARK_MS = 40000;
/** Entfernte Gäste bewegen sich nur in jedem so vielten Bild. */
const FAR_M = 3.6;
const FAR_EVERY = 3;
/** So nah an der Kamera oder an ihrer Sichtlinie zur eigenen Figur würde ein Gast das Bild verstellen. */
const TOO_CLOSE_M = 0.5;
/** Tiefer reicht der Arm im Stehen nicht. */
const REACH_LOW = 0.6;
const REACH_MS = 420;
const IN_LINE_M = 0.42;
/** Weiter weg grüßt niemand, etwa wenn der Weg versperrt war. */
const GREET_M = 1.7;
const MARK_MS = 700;
const EYE_SHARE = 0.86;
const LAMP_POWER = 1.35;
/** Man steht vor der Scheibe und schaut in die Kneipe. */
/** Hinteres Ende des Laufstegs im Palast. */
const PARADE = { x: 0, z: 10 };
const START = { at: { x: 0.55, z: 2.45 }, heading: -0.12 };

/** Namen stehen nur über Gästen in der Nähe, sonst hinge der Raum voller Schilder. */
const NAME_M = 4.6;
const NAME_UP = 0.36;

/** Der Gegner geht einen Augenblick später los, sonst liefen beide ineinander. */
const FOLLOW_MS = 450;
const DUEL_REST_MS = 900;
/** Länger dauert der Weg nie, dann geht es ohne Ankunft los. */
const DUEL_MOST_MS = 6500;
/** So weit steht man vor einem Gast, der gerade nicht an seinem Platz ist. */
const TALK_M = 0.95;
/** Näher als so gilt der Platz eines Spielers noch nicht als verstellt, sonst schöbe er den eigenen Spieler weg. */
const ROOM_M = 0.56;
const GESTURE_MS = 2600;
const NO_LINES: PubLines = { ask: [], lane: [], room: [], win: [] };
const JUKEBOX = { x: 2.15, z: 0.45 };

/** Gemeinsamer Weg zur Scheibe nach dem Herausfordern. */
interface Duel {
  walk: GuestWalk;
  ms: number;
  restMs: number;
  done: () => void;
}

/** Ein Gast. In der Halle tragen Figuren auch die Farben anderer Turniergegner. */
export interface Visitor {
  id: FigureId;
  spec: FigureSpec;
}

/** Was es bei diesem Besuch zu sehen und zu hören gibt. */
export interface BarCall {
  guests: readonly Visitor[];
  /** Der Wirt, falls er heute anders angezogen ist. */
  host?: FigureSpec;
  talks: readonly Talk[];
  /** Was jemand im Vorbeigehen sagt, `null` für nichts. */
  remark(id: FigureId): string | null;
  /** Wer beim Betreten gleich etwas zum letzten Match sagt. */
  welcome: FigureId | null;
  /** Sprüche zur Partie der Gäste, `null`, wenn hier nur der Spieler wirft. */
  game: PubLines | null;
  honours: Honours | null;
  /** Eigene Orden für die Vitrine, nur in der Kneipe. */
  medals: readonly string[];
  /** Bierdeckel, die hier noch versteckt liegen. */
  finds: readonly string[];
  /** Was hier für die Geschichte gesucht wird. */
  clues?: readonly Clue[];
  decor: readonly Prop[];
  /** Turnierplan an der Wand der Halle. */
  cup: CupNotice | null;
  /** Bestenliste an der Wand der Spielhalle. */
  scores: ScoreNotice | null;
  /** Was heute Besonderes los ist, nur in der Kneipe. */
  evening?: Evening | null;
  /** Statt eines Besuchs spielt hier eine Szene der Geschichte. Die Gäste sind dann ihre Besetzung. */
  scene?: SceneSet;
  /** Zeitungsseiten und Fotos für Kalles Pressewand, `null`, solange es nichts zu zeigen gibt. */
  press?: PressNotice | null;
}

/** Wer heute da ist, auch wenn die Figur noch lädt. */
interface Company extends Visitor {
  place: Place;
}

/** Die begehbare Kneipe und die Bühne der Halle: eigene Figur, Gäste, Licht und Kamera in der Szene des Spiels. */
export class BarStage {
  /** Statt durch den Raum zu gehen, ist man gleich da. Der Bildschirm blendet dabei über. */
  calm = false;
  onJump: (run: () => void) => void = (run) => run();
  /** Steht auf dem Leuchtschild der Spielhalle. */
  ownName = '';
  /** Plüschtiere, die in der Kneipe wohnen dürfen. */
  toys: readonly PlushId[] = [];
  private readonly plush = new PlushGuests();
  /** Wessen Karte gerade offen ist, oder die Liste. Solange bleiben alle Gäste da. */
  host: CardId | null = null;
  /** Neigung im Seegang, im Bogenmaß. */
  roll = 0;
  /** Man steht vor dem Ort oder Gast, zu dem man wollte. */
  onArrive: (id: TargetId) => void = () => undefined;
  /** Ein Fuß setzt auf, eigene Schritte sind lauter. */
  onStep: (gain: number, pan: number) => void = () => undefined;
  /** Zwei Gäste stoßen an. */
  onToast: () => void = () => undefined;
  /** Ein Gast trifft die Scheibe, so weit weg vom Spieler. */
  onHit: (dart: PubDart, set: DartSet, gain: number, pan: number) => void = () => undefined;
  readonly group = new THREE.Group();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.06, 20);
  private readonly stroll = new Stroll(SITES.kneipe.plan, START.at, START.heading);
  private readonly walker = this.stroll.walker;
  private readonly look = this.stroll.look;
  private readonly gaze = new WindowGaze();
  private readonly shadow = createFootShadow();
  private readonly lamp = new THREE.DirectionalLight('#ffffff', LAMP_POWER);
  private readonly sky = new THREE.HemisphereLight();
  private readonly cupBoard = new CupBoard();
  private readonly scoreBoard = new ScoreBoard();
  readonly finds = new BarFinds();
  private readonly medals = new MedalCase();
  private readonly trophies = new BarTrophies();
  private readonly press = new PressWall();
  private readonly decor = new BarDecor(this.shadow);
  private readonly neon = new ArcadeDecor();
  /** Der Boden, wie er gerade ist, mit allen Gästen. */
  private ground: FloorPlan = PUB;
  /** Kater Triple, nur in der Kneipe. */
  readonly cat = new BarCat(createFootShadow());
  readonly evening = new EveningProps();
  /** Was heute los ist. Die Requisiten dazu kommen nach. */
  special: Evening | null = null;
  /** Man beugt sich gerade zu ihm. */
  private isPetting = false;
  /** Jemand hat ihn gestreichelt. */
  onPet: () => void = () => undefined;
  private readonly game: BarGame;
  private readonly toast = new BarToast();
  private lines: PubLines | null = null;
  private site: Site = SITES.kneipe;
  /** Orte des Raums, dazu der des besonderen Abends. */
  private spots: readonly BarPlace[] = SITES.kneipe.places;
  /** Wo gerade Gäste im Weg stehen. Nur bei einer Änderung rechnet die Wegsuche neu. */
  private crowd = '';
  private owned: readonly Prop[] = [];
  /** Grundriss samt Einrichtung, noch ohne Gäste. */
  private floor: FloorPlan = this.site.plan;
  private readonly mark: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private self: CharacterView | null = null;
  private guests: Guest[] = [];
  private company: Company[] = [];
  /** So viele Gäste sind bei diesem Besuch vorgesehen, auch wenn sie noch laden. */
  private planned = 0;
  private visit = 0;
  private frames = 0;
  private readonly steps = new Footfall();
  private readonly momentum = new Momentum();
  private chatter: Chatter | null = null;
  private remark: BarCall['remark'] = () => null;
  private welcome: FigureId | null = null;
  /** Solange etwas verliehen wird, sagt niemand nebenher etwas zum Spieler. */
  hushed = false;
  /** So lange sagt im Vorbeigehen niemand etwas. */
  private remarkMs = REMARK_MS;
  /** Neben wem man schon steht. Er redet erst, wenn man wiederkommt. */
  private readonly beside = new Set<FigureId>();
  private speech: { id: FigureId; text: string; ms: number; isChat: boolean } | null = null;
  private duel: Duel | null = null;
  private director: SceneDirector | null = null;
  /** Wie hell die Lampen gerade sind. */
  lamps = 1;
  private readonly shiftTo = new THREE.Vector2();
  private readonly shifted = new THREE.Vector2();
  private markMs = 0;
  /** So lange jubelt die eigene Figur noch. */
  private gestureMs = 0;
  private reachMs = 0;
  private wanted: TargetId | null = null;
  private size = { w: 1, h: 1 };
  private readonly ray = new THREE.Raycaster();
  private readonly frustum = new THREE.Frustum();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly library: CharacterLibrary,
    darts: DartModelCache,
    /** Bereitet ein Modell für die Grafikkarte vor, bevor es zu sehen ist. */
    private readonly prepare: (root: THREE.Object3D) => Promise<void>
  ) {
    this.mark = new THREE.Mesh(
      new THREE.RingGeometry(0.15, 0.19, 28),
      new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
    );
    this.mark.rotation.x = -Math.PI / 2;
    this.mark.position.y = 0.012;
    // Das gebackene Licht der Räume erreicht Figuren nicht. Von oben hell, vom Boden dunkel, dazu eine Lampe hinter der Kamera.
    this.group.add(this.sky, this.lamp, this.lamp.target, this.shadow, this.mark, this.trophies.group, this.press.group, this.medals.group, this.finds.group, this.cat.group, this.evening.group, this.decor.group, this.plush.group, this.neon.group, this.cupBoard.object, this.scoreBoard.object);
    this.light();
    this.game = new BarGame(this.group, darts, () => this.lines ?? NO_LINES);
    this.toast.onClink = () => this.onToast();
    this.toast.onStep = (at) => {
      const { gain, pan } = this.ear(at);
      this.onStep(gain * 0.6, pan);
    };
    this.game.onSay = (id, text) => this.say(id, text, 1400 + text.length * 50);
    this.game.onStep = (at) => {
      const { gain, pan } = this.ear(at);
      this.onStep(gain * 0.6, pan);
    };
    this.game.onHit = (dart, set) => {
      const { gain, pan } = this.ear(BOARD);
      this.onHit(dart, set, gain, pan);
    };
  }

  get isOpen(): boolean {
    return this.group.parent !== null;
  }

  /** Es geht jemand, oder der Blick dreht sich noch. */
  get isMoving(): boolean {
    return this.stroll.idleMs < 700 || this.duel !== null;
  }

  /** Niemand geht, dreht den Blick oder redet gerade mit einem Gast. Nur dann dürfen sich Bildschärfe und Gästezahl ändern. */
  get isResting(): boolean {
    return this.stroll.idleMs > 500 && this.host === null && !this.duel;
  }

  /** Öffnet die Bar. Wer schon da war, steht noch an derselben Stelle. Gäste kommen erst, wenn der alte Raum seinen Bildspeicher freigegeben hat. */
  async enter(where: VenueId, spec: FigureSpec, tier: Tier, { guests, host: hostSpec, talks, remark, welcome, game, honours, medals, finds, clues, decor, cup, scores, scene, evening = null, press = null }: BarCall, room: Promise<void>): Promise<void> {
    const site = where === 'zelt' ? SCENE_SITES.zelt : SITES[where];
    const { host, seats, door } = scene ? { host: null, seats: scene.cast.map((mark) => placeOf(mark, scene)), door: { at: scene.self, heading: scene.self.heading } } : site;
    this.director = scene ? new SceneDirector(scene, SCENE_SITES[where].view, () => this.self, () => this.guests) : null;
    // Szenen haben ihren eigenen Bildwinkel, danach gilt wieder der übliche.
    this.size = { w: 0, h: 0 };
    const moved = site !== this.site;
    this.site = site;
    this.spots = [...site.places, ...(press ? [PRESS_PLACE] : []), ...(evening ? [EVENING_PLACES[evening.id]] : [])];
    if (!press) this.press.hide();
    this.light();
    this.planned = scene ? seats.length : GUEST_COUNT[tier];
    this.company = [...(host ? [{ id: host.who, spec: hostSpec ?? FIGURES[host.who], place: host }] : []), ...guests.slice(0, seats.length).map((guest, i) => ({ ...guest, place: seats[i] }))];
    this.trophies.group.visible = honours !== null;
    if (honours) this.trophies.show(honours);
    this.medals.show(medals);
    this.finds.show(finds, clues);
    if (cup && (where === 'halle' || where === 'palast')) this.cupBoard.show(cup, where);
    else this.cupBoard.clear();
    if (scores) this.scoreBoard.show(scores);
    else this.scoreBoard.clear();
    this.chatter = new Chatter(talks, Math.random);
    this.remark = remark;
    this.welcome = welcome;
    // Wer gerade erst hereinkommt, wird nicht sofort von allen angesprochen.
    this.remarkMs = REMARK_MS / 4;
    this.lines = game;
    this.game.reset();
    this.speech = null;
    this.visit += 1;
    const { visit } = this;
    this.scene.add(this.group);
    this.stroll.keys = NO_KEYS;
    // Hindernisse gelten sofort, zu sehen ist die Einrichtung erst mit dem Raum.
    this.setDecor(decor);
    // Auch im selben Raum kann inzwischen jemand den einzigen Weg verstellen, dann geht es an der Tür weiter.
    if (scene || moved || !this.walker.reaches(door.at)) this.stroll.place(door.at, door.heading);
    const self = await this.library.create(spec, {}, 'self');
    await this.prepare(self.root);
    if (visit !== this.visit) return this.drop(self);
    this.self = self;
    this.group.add(self.root);
    this.play(self, 'idle');
    await room;
    if (visit !== this.visit) return;
    if (where === 'kneipe' && !scene) void this.cat.show(this.ground);
    this.special = evening;
    await this.evening.show(evening);
    this.evening.burn(evening?.id !== 'strom' || evening.isDark);
    if (visit !== this.visit) return;
    // Fotos und Zeitungen dürfen nachkommen, darauf wartet niemand.
    void this.press.show(press);
    // Inzwischen kann etwas dazugekauft sein.
    await this.showDecor();
    if (visit !== this.visit) return;
    // Einer nach dem anderen, sonst stockt das Bild beim Hochladen aller Bilder auf einmal.
    for (const [i, { id, place, spec: looks }] of this.company.entries()) {
      if (i >= this.planned) return;
      const view = await this.library.create(looks, {}, 'guest');
      await this.prepare(view.root);
      // Während des Ladens kann man gegangen oder das Gerät als zu langsam aufgefallen sein.
      if (visit !== this.visit || i >= this.planned) return this.drop(view);
      const guest = new Guest(id, place, view, this.shadow.clone(), Math.random);
      this.guests.push(guest);
      this.group.add(view.root, guest.shadow);
      if (id === evening?.child) this.evening.crown(view.root, id);
    }
  }

  private light(): void {
    const { sky, ground, power, lamp } = this.site.light;
    this.sky.color.set(sky);
    this.sky.groundColor.set(ground);
    this.sky.intensity = power;
    this.lamp.color.set(lamp);
  }

  private drop(view: CharacterView): void {
    view.dispose();
    void this.library.trim();
  }

  leave(): void {
    if (!this.isOpen) return;
    this.visit += 1;
    this.walker.stop();
    this.game.abort();
    this.toast.abort();
    this.self?.dispose();
    this.self = null;
    this.keepGuests(0);
    this.wanted = null;
    this.duel = null;
    this.director = null;
    this.speech = null;
    this.shiftTo.set(0, 0);
    this.decor.clear();
    this.plush.clear();
    this.neon.clear();
    this.finds.clear();
    this.cat.clear();
    this.evening.clear();
    this.cupBoard.clear();
    this.scoreBoard.clear();
    this.gestureMs = 0;
    releaseMaps(this.group);
    this.group.removeFromParent();
    void this.library.trim();
  }

  /** Schwache Geräte bekommen weniger Gäste. Wer schon weg ist, kommt erst beim nächsten Besuch wieder. */
  setTier(tier: Tier): void {
    if (this.director || this.planned <= GUEST_COUNT[tier]) return;
    this.planned = GUEST_COUNT[tier];
    this.game.abort();
    this.toast.abort();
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
    this.look.drag(yaw, pitch);
    this.stroll.idleMs = 0;
  }

  /** Kamera zurück hinter die Figur. */
  center(): void {
    this.look.center(this.walker.heading);
    this.stroll.idleMs = 0;
  }

  /** Kamera näher heran oder weiter weg. */
  zoom(by: number): void {
    this.look.zoom(by);
    this.stroll.idleMs = 0;
  }

  /** Tipp an einer Stelle des Bildes, gemessen von links oben. */
  tap(at: Pixel): void {
    if (this.duel) return this.hurry();
    const found = this.findAt(at);
    const { mat } = this;
    // Steht man schon davor, geht er vor, auch wenn gleich dahinter jemand steht.
    if (found && mat && mat.x === found.x && mat.z === found.z) return void this.pick();
    const target = pickTarget(this.targets(), at);
    if (target) return this.walkTo(target);
    this.forget();
    if (found) return this.go(found, found, null);
    if (this.isCatAt(at)) return this.petsCat ? this.pet() : void this.go(this.cat.at, this.cat.at, null);
    const spot = this.floorAt(at);
    if (spot) this.go(spot, null, null);
  }

  /** Wo der Bierdeckel liegt, den man jetzt aufheben könnte. */
  get mat(): Spot | null {
    if (this.walker.goal || this.duel || this.host !== null) return null;
    return this.finds.near(this.walker.at)?.at ?? null;
  }

  /** Was man jetzt aufheben könnte, ist eine Spur und kein Bierdeckel. */
  get isAtClue(): boolean {
    const { mat } = this;
    return mat !== null && mat === this.finds.clue;
  }

  /** Führt zur Spur, wenn man sie nicht selbst findet. Steht man schon davor, hebt man sie auf. */
  seekClue(): void {
    const at = this.finds.clue;
    if (!at || this.duel) return;
    const { mat } = this;
    if (mat && mat.x === at.x && mat.z === at.z) return void this.pick();
    this.forget();
    this.go(at, at, null);
  }

  /** Hebt den Bierdeckel auf, vor dem man steht. */
  pick(): boolean {
    const at = this.mat && this.finds.take(this.walker.at)?.at;
    if (!at) return false;
    this.forget();
    this.stroll.face(at);
    if (this.calm || at.y < REACH_LOW) return true;
    this.self?.reach({ side: 'R', touch: 'palm', of: 'world', at: new THREE.Vector3(at.x, at.y + 0.05, at.z), along: new THREE.Vector3(at.x - this.walker.at.x, -0.3, at.z - this.walker.at.z), thumb: new THREE.Vector3(0, 1, 0), curl: 0.4 });
    this.reachMs = REACH_MS;
    return true;
  }

  /** Der Kater ist in Reichweite. */
  get petsCat(): boolean {
    return !this.duel && this.host === null && !this.director && !this.walker.goal && this.cat.near(this.walker.at);
  }

  pet(): void {
    if (!this.petsCat) return;
    const { x, y, z } = this.cat.at;
    this.forget();
    this.stroll.face({ x, z });
    this.cat.pet();
    this.onPet();
    if (!this.calm) {
      this.look.center(headingTo(this.walker.at, { x, z }));
      this.look.peek(true, Math.max(Math.atan2(y + 0.24 - this.headY, Math.hypot(x - this.walker.at.x, z - this.walker.at.z)), -1.02));
      this.isPetting = true;
    }
    if (this.calm || y < REACH_LOW) return;
    this.self?.reach({ side: 'R', touch: 'palm', of: 'world', at: new THREE.Vector3(x, y + 0.3, z), along: new THREE.Vector3(x - this.walker.at.x, -0.2, z - this.walker.at.z), thumb: new THREE.Vector3(0, 1, 0), curl: 0.25 });
    this.reachMs = 1900;
  }

  private isCatAt(at: Pixel): boolean {
    const { x, y, z } = this.cat.middle;
    const pixel = this.cat.isHere ? this.project(x, y, z) : null;
    return pixel !== null && Math.hypot(pixel.x - at.x, pixel.y - at.y) < Math.max(28, (0.24 * this.size.h) / pixel.far);
  }

  /** Ein liegender Bierdeckel unter dem Finger. */
  private findAt(at: Pixel): Spot | null {
    for (const { at: spot } of this.finds.spots) {
      const pixel = this.project(spot.x, spot.y, spot.z);
      if (pixel && Math.hypot(pixel.x - at.x, pixel.y - at.y) < Math.max(26, (0.12 * this.size.h) / pixel.far)) return spot;
    }
    return null;
  }

  private setDecor(decor: readonly Prop[]): void {
    this.owned = decor;
    this.floor = withDecor(this.site.plan, decor);
    this.look.furnish(this.site.view, solidsOf(decor));
    this.replan();
  }

  private showDecor(): Promise<void> {
    this.neon.show(this.owned.flatMap(({ id, site }) => (id && site === 'spielhalle' ? [id] : [])), this.ownName);
    void this.plush.show(this.owned.some(({ id }) => id === 'pluesch') ? this.toys : []);
    return this.decor.show(this.owned.filter(({ site, parts }) => site === undefined && parts.length > 0));
  }

  /** Etwas Neues steht in der Bar, und man schaut es sich gleich an. */
  furnish(decor: readonly Prop[], fresh: Prop): void {
    this.setDecor(decor);
    void this.showDecor();
    this.forget();
    this.look.talking = fresh.low ?? false;
    this.go(fresh.stand, fresh.at, null, true);
  }

  /** Während des Besuchs kam etwas dazu, etwa als Lohn. Man bleibt stehen, wo man ist. */
  redecorate(decor: readonly Prop[], medals: readonly string[]): void {
    this.medals.show(medals);
    // Auch gleich viele Stücke können andere sein: Das Gurkenglas wird voller.
    const names = (all: readonly Prop[]): string => all.flatMap(({ parts }) => parts).join();
    if (decor.length === this.owned.length && names(decor) === names(this.owned)) return;
    this.setDecor(decor);
    void this.showDecor();
  }

  /** Eine Saison hat begonnen, während man vor der Tafel steht. */
  rewrite(honours: Honours): void {
    this.trophies.show(honours);
  }

  /** Einmarsch üben: vom Ende des Laufstegs bis an die Scheibe. */
  parade(): void {
    if (this.duel) return;
    this.forget();
    this.walker.at = { ...PARADE };
    this.go({ x: 0, z: 2.57 }, { x: 0, z: 0 }, null);
  }

  /** Bleibt stehen und will nirgends mehr hin. */
  halt(): void {
    if (this.duel) return;
    this.forget();
    this.walker.stop();
  }

  /** Wer gerade wo steht, für den Lageplan. */
  get whereabouts(): { self: { at: Spot; heading: number }; guests: { id: FigureId; at: Spot }[] } {
    const { at, heading } = this.walker;
    const guests = this.company.slice(0, this.planned).map(({ id, place }) => {
      const { x, z } = this.guests.find((guest) => guest.id === id)?.at ?? place;
      return { id, at: { x, z } };
    });
    return { self: { at: { x: at.x, z: at.z }, heading }, guests };
  }

  /** Der Weg zu einem Ort oder Gast, ohne loszugehen. */
  routeTo(id: TargetId): Spot[] {
    const goal = this.goalOf(id);
    return goal ? this.walker.routeTo(goal.stand) : [];
  }

  private canvas: HTMLCanvasElement | null = null;
  /** Malt das eigene Gesicht vor dem nächsten Bild. */
  draw(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
  }

  /** Porträt in einer Ecke der Leinwand, das folgende Bild übermalt sie. Die Tiefe reicht nur um den Kopf, so fehlt der Raum dahinter. */
  private drawFace(renderer: THREE.WebGLRenderer, canvas: HTMLCanvasElement): void {
    const { self, walker } = this;
    if (!self) return;
    this.canvas = null;
    const camera = new THREE.PerspectiveCamera(18, 1, 1.05, 2.3);
    const [turn, y] = [walker.heading + 0.4, this.headY - 0.02];
    camera.position.set(walker.at.x + Math.sin(turn) * 1.7, y + 0.06, walker.at.z + Math.cos(turn) * 1.7);
    camera.lookAt(walker.at.x, y, walker.at.z);
    const [ratio, size, was] = [renderer.getPixelRatio(), renderer.getSize(new THREE.Vector2()), renderer.getClearColor(new THREE.Color())];
    const [alpha, shown] = [renderer.getClearAlpha(), self.root.visible];
    const px = Math.floor(Math.min(canvas.width, size.x * ratio, size.y * ratio));
    self.root.visible = true;
    renderer.setClearColor('#2b6a4d', 1);
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, px / ratio, px / ratio);
    renderer.setViewport(0, 0, px / ratio, px / ratio);
    renderer.render(this.scene, camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    renderer.setClearColor(was, alpha);
    self.root.visible = shown;
    canvas.getContext('2d')?.drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, canvas.width, canvas.height);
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

  /** Spricht an, was man schon vor sich hat: hindrehen, Gruß, Karte. */
  address(id: TargetId): void {
    const goal = this.goalOf(id);
    if (this.duel || !goal) return;
    this.wanted = id;
    this.isBeside = true;
    this.look.talking = goal.aside;
    this.stroll.face(goal.at);
    if (!this.calm) return;
    // Bei „Weniger Bewegung“ gleich, ohne Drehung.
    this.walker.stop();
    this.walker.heading = headingTo(this.walker.at, goal.at);
    this.arrive();
  }

  /** Mit wem die Karte offen ist. Seine Begrüßung hat er damit gesagt. */
  attend(id: CardId | null): void {
    this.host = id;
    // Wer sich vorher umgesehen hat, soll trotzdem sehen, wovon die Karte handelt.
    const goal = id && this.goalOf(id as TargetId);
    if (goal) this.look.aim(headingTo(this.walker.at, goal.at));
    // Der Fernseher hängt hoch.
    if (id === 'fernseher') this.look.peek(true, 0.36);
    else this.look.peek(false);
    this.gaze.look(id === 'fenster');
    if (id === this.welcome) this.welcome = null;
  }

  /** Nah an die Scheibe, um sie anzuhauchen. */
  leanToGlass(): void {
    this.gaze.lean();
  }

  /** Ein stehender Gast kommt mit zur Scheibe. Liefert `false`, wenn es gleich losgehen kann. */
  walkToBoard(id: FigureId, done: () => void): boolean {
    const guest = this.guests.find((entry) => entry.id === id);
    if (this.calm || this.duel || !guest?.isStanding) return false;
    this.forget();
    this.endTalk();
    this.game.take(guest);
    this.toast.take(guest);
    // An der Linie steht jetzt niemand mehr.
    this.replan();
    this.duel = { walk: new GuestWalk(guest, this.floorWithout(guest)), ms: 0, restMs: 0, done };
    this.go(DUEL.self, BOARD, null);
    return true;
  }

  /** Den Weg überspringen. */
  hurry(): void {
    const { duel } = this;
    this.duel = null;
    duel?.done();
  }

  /** Der Boden mit allen Gästen, die an ihrem Platz bleiben. */
  private floorWithout(...moving: readonly { id: FigureId }[]): FloorPlan {
    const others = this.company.slice(0, this.planned).filter((entry) => moving.every(({ id }) => id !== entry.id) && entry.place !== this.site.host);
    return { ...this.floor, pillars: [...this.floor.pillars, ...others.map(({ place }) => footprint(place))] };
  }

  /** Doch nicht: Der Gast geht zurück an seinen Platz. */
  stay(): void {
    const { duel } = this;
    this.duel = null;
    if (!duel) return;
    duel.walk.guest.settle();
    this.walker.stop();
  }

  /** Stimmen und Musik je nach Standort, 1 ist die übliche Lautstärke. */
  get hearing(): { voices: number; music: number } {
    const { x, z } = this.walker.at;
    // Zwischen den Automaten ist es überall gleich laut.
    if (this.site === SITES.spielhalle) return { voices: 1, music: 1 };
    if (this.site === SITES.hafen) return { voices: THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(z, 0.8, 3.6), 0.8, 3.6, 0.7, 1.5), music: 1 };
    // In der Halle kommt alles vom Publikum vor der Bühne.
    if (this.site !== SITES.kneipe) return { voices: THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(z, 0.5, 3.4), 0.5, 3.4, 1, 1.9), music: 1 };
    const toBox = Math.hypot(x - JUKEBOX.x, z - JUKEBOX.z);
    return { voices: THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(z, 0.8, 4.4), 0.8, 4.4, 0.6, 1.7), music: 1 + 0.7 * Math.max(1 - toBox / 3.2, 0) };
  }

  /** Die eigene Figur jubelt dem Publikum zu. */
  wave(): void {
    this.self?.play('win', { fadeMs: 200 });
    this.self?.setExpression('cheer', GESTURE_MS);
    this.gestureMs = GESTURE_MS;
  }

  /** Alle freuen sich und winken. */
  cheer(): void {
    for (const guest of this.guests) {
      if (!this.calm && !this.game.has(guest) && !this.toast.has(guest)) guest.greet();
      guest.view.setExpression('cheer', GESTURE_MS);
    }
  }

  /** Schiebt das Bild nach links und oben, damit die Karte nicht verdeckt, worum es geht. */
  shift(left: number, up: number): void {
    this.shiftTo.set(left, up);
  }

  /** Orte in der Reihenfolge der Liste. */
  get places(): PlaceId[] {
    return this.spots.map(({ id }) => id);
  }

  /** Wer heute da ist, Kalle zuerst. */
  get present(): FigureId[] {
    return this.company.slice(0, this.planned).map(({ id }) => id);
  }

  /** Wer etwas von einem will. Diese Schilder sieht man auch von weitem. */
  callers: ReadonlySet<TargetId> = new Set();
  private front: TargetId | null = null;
  /** `wanted` stand beim Ansprechen schon vor einem. */
  private isBeside = false;

  /** Was man gerade vor sich hat, auch im Gehen. Wer schon ein Ziel hat, bekommt unterwegs nichts angeboten. */
  get near(): TargetId | null {
    if (this.walker.goal || this.wanted || this.duel || this.director) return (this.front = null);
    const goals = [...this.places, ...this.present].flatMap((id) => {
      const goal = this.goalOf(id);
      return goal ? [{ id: id as TargetId, ...goal }] : [];
    });
    return (this.front = inReach(goals, this.walker.at, this.look.yaw, this.front));
  }

  /** Schilder über Orten und nahen Gästen, in Bildpunkten. */
  signs(): Sign[] {
    if (this.director) return [];
    const list: [TargetId, number, number, number][] = this.spots.map(({ id, at, sign }) => [id, at.x, sign, at.z]);
    for (const guest of this.guests) if (guest.view.root.visible) list.push([guest.id, guest.at.x, guest.headY + NAME_UP, guest.at.z]);
    return list.flatMap(([id, x, y, z]) => {
      const spot = this.project(x, y, z);
      if (!spot) return [];
      if (this.speech?.id === id) return [{ id, ...spot, says: this.speech.text }];
      return isPlace(id) || spot.far < NAME_M || this.callers.has(id) ? [{ id, ...spot }] : [];
    });
  }

  private goalOf(id: TargetId): { at: Spot; stand: Spot; aside: boolean; person?: boolean; along?: number } | null {
    const place = this.spots.find((entry) => entry.id === id);
    if (place) return { at: place.at, stand: place.stand, aside: place.low ?? false };
    const guest = this.company.slice(0, this.planned).find((entry) => entry.id === id);
    const player = this.guests.find((entry) => entry.id === id && this.game.isPlaying(entry));
    if (player) {
      // Er wirft gerade: Man stellt sich dort zu ihm, von wo man kommt.
      const { at } = this.walker;
      const far = Math.max(Math.hypot(at.x - player.at.x, at.z - player.at.z), 0.01);
      const share = TALK_M / far;
      return { at: player.at, stand: { x: player.at.x + (at.x - player.at.x) * share, z: player.at.z + (at.z - player.at.z) * share }, aside: true, person: true };
    }
    return guest ? { at: guest.place, stand: guest.place.meet, aside: true, person: true, along: guest.place === this.site.host ? this.site.host.along : undefined } : null;
  }

  private forget(): void {
    this.wanted = null;
    this.isBeside = false;
    this.look.talking = false;
  }

  /** Einmal je Bild, `dtMs` ist Spielzeit. */
  update(dtMs: number): void {
    const { walker } = this;
    this.frames += 1;
    if (this.director) return this.perform(this.director, dtMs);
    const { ahead, side } = this.stroll.keys;
    if (ahead !== 0 || side !== 0) {
      this.wanted = null;
      if (this.duel) return this.hurry();
    }
    if (this.stroll.step(dtMs, this.calm)) this.arrive();
    this.moveSelf(dtMs);
    this.moveDuel(dtMs);
    this.moveGame(dtMs);
    this.gossip(dtMs);
    this.moveGuests(dtMs);
    this.decor.update(dtMs, this.calm);
    this.plush.update(this.camera.position);
    this.neon.update(dtMs, this.calm);
    if (this.isPetting && (!this.cat.isPetted || this.walker.isBusy || this.host !== null)) {
      this.isPetting = false;
      if (this.host === null) this.look.center(this.walker.heading);
      this.look.peek(false);
    }
    this.evening.update(dtMs, this.calm);
    this.cat.update(dtMs, walker.at, this.ground, this.calm);
    if (this.host === null && !this.duel) this.finds.update(dtMs, walker.at, this.calm);
    this.markMs = Math.max(this.markMs - dtMs, 0);
    this.mark.visible = this.markMs > 0 || walker.goal !== null;
    this.mark.material.opacity = walker.goal ? 0.85 : 0.85 * (this.markMs / MARK_MS);
    this.slide(dtMs);
    this.placeCamera(dtMs);
  }

  /** Ein Satz der Geschichte: Wer redet, bewegt sich, die Kamera sucht ihr Bild. */
  cue(say: Say, readMs: number): void {
    this.director?.cue(say, readMs);
  }

  /** Wo der Kopf im Bild ist, für die Spitze der Sprechblase. */
  headAt(who: Who): Pixel | null {
    const head = this.director?.headOf(who);
    return head ? this.project(head.x, head.y, head.z) : null;
  }

  private perform(director: SceneDirector, dtMs: number): void {
    const { self, walker } = this;
    if (self) {
      self.root.position.set(walker.at.x, 0, walker.at.z);
      self.root.rotation.y = walker.heading;
      this.shadow.position.set(walker.at.x, 0.008, walker.at.z);
      self.update(dtMs);
    }
    director.update(dtMs);
    this.decor.update(dtMs, this.calm);
    this.neon.update(dtMs, this.calm);
    this.mark.visible = false;
    this.slide(dtMs);
    this.placeCamera(dtMs);
    for (const guest of this.guests) {
      const { at, view, shadow, place, headY } = guest;
      const isSeen = !director.hides({ x: at.x, z: at.z, y: headY }, this.camera.position);
      view.root.visible = isSeen;
      shadow.visible = isSeen && !place.up;
      view.update(dtMs);
    }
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
    if (this.canvas) this.drawFace(renderer, this.canvas);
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
    this.isBeside = false;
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
    let goal = this.stroll.goTo(to, face);
    const { door } = this.site;
    // Eingeklemmt, etwa weil sich jemand danebengestellt hat: Von der Tür aus geht es wieder überallhin.
    if (!goal && Math.hypot(to.x - this.walker.at.x, to.z - this.walker.at.z) > ROOM_M && !this.walker.reaches(door.at)) {
      this.stroll.place(door.at, door.heading);
      goal = this.stroll.goTo(to, face);
    }
    show(goal ?? this.walker.at);
  }

  /** Angekommen: Ein Gast grüßt, dann geht seine Karte auf. */
  private arrive(): void {
    const id = this.wanted;
    this.wanted = null;
    const goal = id && this.goalOf(id);
    // Beim Ansprechen war man schon nah genug, auch wenn der Schwung noch ein Stück weiterträgt.
    const { isBeside } = this;
    this.isBeside = false;
    if (!id || !goal) return;
    const { at } = this.walker;
    if (!isPlace(id)) {
      // Er ist inzwischen gegangen, oder der Weg endete vorher.
      if (!isBeside && Math.hypot(at.x - goal.at.x, at.z - goal.at.z) > GREET_M && inReach([{ id, ...goal }], at, headingTo(at, goal.at)) === null) {
        this.look.talking = false;
        return;
      }
      const guest = this.guests.find((entry) => entry.id === id);
      if (guest) {
        this.game.hurryHome(guest);
        this.toast.hurryHome(guest);
        guest.greet();
      }
    }
    this.onArrive(id);
  }

  /** Plätze zählen auch, wenn der Gast noch lädt oder gerade spielt. Sonst erschiene er mitten in der eigenen Figur. */
  private replan(): void {
    const { floor, planned, site } = this;
    const { at } = this.walker;
    const seats = this.company.slice(0, planned).filter(({ place }) => place !== site.host).map(({ place }) => footprint(place));
    const players = this.pacing.filter(({ x, z }) => Math.hypot(at.x - x, at.z - z) > ROOM_M);
    this.crowd = this.crowdKey;
    this.ground = { ...floor, pillars: [...floor.pillars, ...seats, ...players] };
    this.walker.setPlan(this.ground);
  }

  /** Wer gerade nicht an seinem Platz ist, steht dort im Weg, wo er hingeht. */
  private get pacing(): Pillar[] {
    return [...this.game.pillars, ...this.toast.pillars];
  }

  private get crowdKey(): string {
    const { at } = this.walker;
    return this.pacing.map(({ x, z }) => (Math.hypot(at.x - x, at.z - z) > ROOM_M ? `${x.toFixed(1)} ${z.toFixed(1)}` : '')).join();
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
    if (this.reachMs > 0) {
      this.reachMs -= dtMs;
      if (this.reachMs <= 0) self.reach(null);
    }
    this.gestureMs = walker.gait === 'stand' ? Math.max(this.gestureMs - dtMs, 0) : 0;
    if (this.gestureMs === 0) this.play(self, GAIT_CLIP[walker.gait]);
    const pace = walker.gait === 'walk' ? Math.max(walkPace(walker.speed, self.spec.legScale), 0.45) : null;
    if (pace !== null) self.pace(pace);
    self.lean(this.calm ? UPRIGHT : this.momentum.step(walker.speed, walker.heading, dtMs));
    if (this.steps.step(dtMs, pace)) this.onStep(1, 0);
    self.update(dtMs);
  }

  private moveDuel(dtMs: number): void {
    const { duel } = this;
    if (!duel) return;
    const { walk } = duel;
    if (duel.ms < FOLLOW_MS && duel.ms + dtMs >= FOLLOW_MS) walk.goTo(DUEL.rival, DUEL.self);
    duel.ms += dtMs;
    if (walk.step(dtMs)) this.onStep(0.5, this.ear(walk.guest.at).pan);
    const there = duel.ms > FOLLOW_MS && !walk.isBusy && !this.walker.isBusy;
    duel.restMs = there ? duel.restMs + dtMs : 0;
    if (duel.restMs >= DUEL_REST_MS || duel.ms >= DUEL_MOST_MS) this.hurry();
  }

  /** Die Partie der stehenden Gäste. Bei „Weniger Bewegung“ bleiben sie an ihrem Platz. */
  private moveGame(dtMs: number): void {
    if (this.calm || !this.lines) this.game.abort();
    else {
      const wanted = this.wanted ?? this.host;
      this.game.update(dtMs, this.guests, this.floor, { player: this.walker.at, wanted, isFree: wanted === null && !this.duel && !this.toast.isOn });
    }
    this.toast.update(dtMs, this.walker.at);
    if (this.crowd === this.crowdKey) return;
    this.replan();
    // War das Ziel eben noch verstellt, geht es jetzt vielleicht bis ganz hin.
    const { goal: heading } = this.walker;
    const goal = this.wanted && heading && this.goalOf(this.wanted);
    if (goal && Math.hypot(goal.stand.x - heading.x, goal.stand.z - heading.z) > 0.05) this.walker.redirect(goal.stand, goal.at);
  }

  /** Wie laut und von welcher Seite man etwas hört. */
  private ear({ x, z }: Spot): { gain: number; pan: number } {
    const { at } = this.walker;
    const [dx, dz] = [x - at.x, z - at.z];
    const { yaw } = this.look;
    return { gain: 1 / (1 + 0.35 * Math.hypot(dx, dz)), pan: THREE.MathUtils.clamp((dz * Math.sin(yaw) - dx * Math.cos(yaw)) * 0.25, -0.8, 0.8) };
  }

  private say(id: FigureId, text: string, ms: number, isChat = false): void {
    this.speech = { id, text, ms, isChat };
    this.guests.find((guest) => guest.id === id)?.say(ms - 700);
  }

  /** Gespräche unter den Gästen. Wer mit dem Spieler zu tun hat, redet nicht nebenher. */
  private gossip(dtMs: number): void {
    if (this.speech && (this.speech.ms -= dtMs) <= 0) this.speech = null;
    const free = this.duel ? [] : this.guests.filter((guest) => guest.id !== this.wanted && guest.id !== this.host && !this.game.has(guest));
    this.remarks(dtMs, free);
    // Was jemand zu einem selbst sagt, darf man zu Ende lesen.
    const waits = this.speech !== null && !this.speech.isChat;
    const event = this.chatter?.step(waits ? 0 : dtMs, free.map(({ id }) => id));
    if (!event) return;
    if (event.t === 'line') {
      const [speaker, listener] = [event.speaker, event.listener].map((id) => this.guests.find((guest) => guest.id === id));
      if (!speaker || !listener) return;
      speaker.focus = new THREE.Vector3(listener.at.x, listener.headY, listener.at.z);
      listener.focus = new THREE.Vector3(speaker.at.x, speaker.headY, speaker.at.z);
      // Geredet wird über einen selbst, also ein Blick hinüber.
      if (event.about) listener.focus.set(this.walker.at.x, this.headY, this.walker.at.z);
      if (event.row) speaker.view.setExpression('angry', event.ms);
      listener.view.setExpression(event.row ? 'smug' : 'smile', event.ms);
      if (event.toast && !this.calm) this.toast.begin([speaker, listener], this.floorWithout(speaker, listener));
      this.say(event.speaker, event.text, event.ms, true);
      return;
    }
    const pair = this.guests.filter(({ id }) => event.who.includes(id));
    if (event.t === 'end') {
      for (const guest of pair) guest.focus = null;
      this.toast.end();
      // Was jemand bei der Partie sagt, bleibt stehen.
      if (this.speech?.isChat) this.speech = null;
      return;
    }
    this.toast.raise(pair);
  }

  /** Der letzte Gegner meldet sich, sobald man wieder da ist, andere ab und zu im Vorbeigehen. */
  private remarks(dtMs: number, free: readonly Guest[]): void {
    this.remarkMs -= dtMs;
    const { at } = this.walker;
    const idle = !this.hushed && this.speech === null && this.host === null && this.wanted === null;
    const first = idle ? free.find((guest) => guest.id === this.welcome && this.isInView(guest)) : undefined;
    if (first) {
      this.welcome = null;
      return this.comment(first);
    }
    for (const guest of free) {
      const { id, at: spot, focus } = guest;
      if (Math.hypot(at.x - spot.x, at.z - spot.z) > REMARK_M) {
        this.beside.delete(id);
        continue;
      }
      const isNew = !this.beside.has(id);
      this.beside.add(id);
      // Wer sich gerade unterhält, wird nicht unterbrochen.
      if (isNew && idle && focus === null && this.remarkMs <= 0) return this.comment(guest);
    }
  }

  /** Kopf gut im Bild, sonst sähe man die Sprechblase nicht. */
  private isInView({ view, at, headY }: Guest): boolean {
    const { x, y, z } = point.set(at.x, headY, at.z).project(this.camera);
    return view.root.visible && Math.abs(x) < 0.8 && Math.abs(y) < 0.8 && z < 1;
  }

  private comment({ id }: Guest): void {
    this.remarkMs = REMARK_MS;
    const text = this.remark(id);
    if (text) this.say(id, text, 1800 + text.length * 55);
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
      const walks = this.duel?.walk.guest === guest || this.game.has(guest) || this.toast.has(guest);
      guest.tick(dtMs, walks || this.wanted === guest.id);
      const far = Math.hypot(eye.x - spot.x, eye.z - spot.z);
      const blocks = far <= TOO_CLOSE_M || toLine(spot, eye, at) < IN_LINE_M;
      const seen = !blocks && this.frustum.intersectsSphere(sphere.set(point.set(spot.x, 0.9, spot.z), 1.05));
      view.root.visible = seen;
      guest.shadow.visible = seen && !place.up;
      if (!seen || (!walks && far > FAR_M && (this.frames + i) % FAR_EVERY !== 0)) return;
      const near = Math.hypot(at.x - spot.x, at.z - spot.z) < NOTICE_M;
      // Wer unterwegs ist, schaut nach vorn.
      const eyes = point.set(at.x, this.headY, at.z);
      view.lookAt(this.game.has(guest) ? this.game.lookOf(guest, eyes) : (guest.focus ?? (near && !walks ? eyes : null)));
      view.update(Math.min(guest.owedMs, 400));
      guest.owedMs = 0;
    });
  }

  private placeCamera(dtMs: number): void {
    const { camera, walker, director } = this;
    if (director) {
      director.place(camera, this.calm);
      camera.rotateZ(this.roll);
      camera.updateMatrixWorld();
      if (this.self) this.self.root.visible = this.shadow.visible = !director.hides({ ...walker.at, y: 0 }, camera.position);
      const ahead = camera.getWorldDirection(point);
      return this.aimLamp(camera.position, { x: camera.position.x + ahead.x, z: camera.position.z + ahead.z });
    }
    const usual = this.look.place(walker.at, this.headY, camera.aspect, dtMs);
    this.gaze.step(dtMs, this.calm);
    const { size, shifted, gaze } = this;
    const free = { w: 1 - (2 * Math.abs(shifted.x)) / size.w, h: 1 - (2 * Math.abs(shifted.y)) / size.h };
    const { eye, target } = gaze.blend(usual, windowDistance(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), camera.aspect, free));
    // Aus dem Fenster schaut man mit eigenen Augen.
    const showsSelf = usual.showsSelf && gaze.amount < 0.15;
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(target.x, target.y, target.z);
    camera.rotateZ(this.roll);
    camera.updateMatrixWorld();
    if (this.self) this.self.root.visible = showsSelf;
    this.shadow.visible = showsSelf;
    this.aimLamp(eye, target);
  }

  /** Die Lampe steht schräg über der Kamera, damit Gesichter Form behalten. */
  private aimLamp(eye: { x: number; y: number; z: number }, target: Spot): void {
    this.lamp.intensity = LAMP_POWER * this.lamps;
    this.sky.intensity = this.site.light.power * this.lamps;
    const [dx, dz] = [target.x - eye.x, target.z - eye.z];
    this.lamp.position.set(eye.x + dz * 1.4, eye.y + 1.7, eye.z - dx * 1.4);
    this.lamp.target.position.set(eye.x + dx * 2.4, 0.9, eye.z + dz * 2.4);
  }

  private targets(): Target<TargetId>[] {
    const list: [TargetId, number, number, number, number][] = this.guests
      .filter(({ view }) => view.root.visible)
      .map((guest) => [guest.id, guest.at.x, guest.headY - 0.28, guest.at.z, 0.42]);
    for (const { id, at, r, sign } of this.spots) list.push([id, at.x, at.y, at.z, r], [id, at.x, sign, at.z, 0.12]);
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
    return untilWall(this.site.plan, origin, Math.atan2(direction.x, direction.z), far);
  }
}

/** Abstand eines Gasts von der Strecke zwischen Kamera und eigener Figur, von oben gesehen. */
const toLine = (guest: Spot, eye: Spot, self: Spot): number => {
  const [dx, dz] = [self.x - eye.x, self.z - eye.z];
  const share = THREE.MathUtils.clamp(((guest.x - eye.x) * dx + (guest.z - eye.z) * dz) / Math.max(dx * dx + dz * dz, 1e-6), 0, 1);
  return Math.hypot(guest.x - eye.x - dx * share, guest.z - eye.z - dz * share);
};

/** Ohne eigene Richtung wendet sich jeder dem Spieler zu. */
const placeOf = ({ x, z, heading, pose = 'stand', seat, up }: SceneSet['cast'][number], { self }: SceneSet): Place => ({ x, z, heading: heading ?? headingTo({ x, z }, self), pose, meet: self, ...(seat !== undefined && { seat }), ...(up !== undefined && { up }) });

const solidsOf = (decor: readonly Prop[]): Solid[] => decor.flatMap(({ solid }) => (solid ? [solid] : []));

const matrix = new THREE.Matrix4();
const point = new THREE.Vector3();
const sphere = new THREE.Sphere();
