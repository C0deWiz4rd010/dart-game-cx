import * as THREE from 'three';
import { BOARD_MM, SOFT, STEEL, type BoardId, type Field, type PointMm } from '../rules/board';
import type { Guest } from './arcade/stage';
import type { ModeLights } from '../flow/modeEngine';
import type { FieldId } from '../rules/board';
import { lampsOf } from '../rules/lamps';
import type { FinishMarks } from '../flow/finishMarks';
import { NO_LIGHTS, type Rgb } from '../flow/lightShow';
import { TubeScreen } from '../flow/tube/tubeScreen';
import { FieldLight, finishSpots } from './FieldLight';
import type { Handedness, QualitySetting } from '../save/schema';
import type { DartSet } from '../darts/catalogue';
import type { Settled } from '../throw/settleLanding';
import { CharacterLibrary } from '../characters/CharacterLibrary';
import type { VenueId } from '../bar/sites';
import type { FirstPersonArm } from '../characters/FirstPersonArm';
import type { ArmGesture } from '../characters/armPose';
import type { CharacterView, FigureSpec } from '../characters/types';
import { getPixelRatio, resolveQuality } from '../systems/responsive';
import { positionAt, velocityAt, type FlightPath, type Vec3 } from '../throw/flightPath';
import { ArmRack } from './ArmRack';
import { PressCamera, type PressShot } from './PressCamera';
import { BarStage, type BarCall } from './BarStage';
import { createBoard } from './boardFactory';
import { NIGHT_PALETTES, PALETTES, SOFT_PALETTES, fieldColour, type FieldPaint, type PaletteId } from './boardGeometry';
import { DartModelCache } from './dartFactory';
import { StripPhoto } from './StripPhoto';
import type { DressedSet } from '../rpg/gear';
import { ChalkMarks } from './ChalkMarks';
import { BoardMarks } from './BoardMarks';
import { DartLayer } from './DartLayer';
import { DrillProps } from './DrillProps';
import { fitCamera, rimTangents, type FitInput, type FitResult } from './cameraFit';
import { PHOTO_HALF_M, PORTRAIT_HALF_M, Rival } from './Rival';
import { Confetti } from './Confetti';
import { Programs, releaseMaps, uploadMaps } from './programs';
import { roomLight, studioLight } from './reflections';
import { PalaceShow } from './PalaceShow';
import type { Occasion } from '../bar/sponsors';
import { mainBrand } from '../bar/sponsors';
import { sponsorsText } from '../../ui/texts/sponsors';
import { RoomGlow } from './RoomGlow';
import { StageLight } from './stageLight';
import { outsideAt, type Outside } from '../bar/outside';
import type { StreetView } from './StreetView';
import { ROOM_LIGHT, createFootShadow, loadRoom, type Room, type RoomId } from './room';
import type { Expression } from '../characters/types';
import { DUEL_X, RIVAL_Z, isPair, marchZ, viewOf, type Shot, type Subject, type Who } from './shots';
import { FIBRES, ImpactParticles } from './ImpactParticles';
import { LedBoard, SCREEN, TUBE, type MachineSkin } from './LedBoard';
import { NEXT_X, Tarp } from './Tarp';
import type { ArmLook } from '../characters/FirstPersonArm';
import { glowColours, type GlowId } from '../rpg/road';
import { setRimColour } from '../characters/materials';
import { ledPlace, tubePlace, type LedPlace } from './ledPlace';
import { Reticle, type ReticleState } from './Reticle';
import { BULL_WORLD, MM, boardToWorld, worldToBoard } from './units';

interface BoardSceneOptions {
  quality: QualitySetting;
  reducedMotion: boolean;
  handedness: Handedness;
  /** Grobe Pixel, nur am Automaten. */
  pixels?: boolean;
  /** Beim Zielen näher heran, solange nichts anderes gewünscht ist. */
  holdZoom?: boolean;
}

/** So viele Bildpunkte hat die kurze Seite im Pixel-Look. Weniger, und die Zahlen am Rand sind nicht mehr zu lesen. */
const PIXEL_LINES = 270;

/** Start des Flugs, solange der Arm noch lädt. */
const FLIGHT_START: Vec3 = { x: 0.12, y: 1.55, z: 1.1 };
const AIM_EYE: Vec3 = { x: 0, y: 1.7, z: 1.75 };
const TANGENTS = rimTangents(AIM_EYE, BULL_WORLD, BOARD_MM.edge * MM);
const MARGIN_PX = 8;
/** Rahmen unter der Punktanzeige. */
const LED_FRAME_M = 0.008;
/** Vordere Wand der Spielhalle, `WALL_Z` aus tools/blender. */
const HALL_WALL_Z = -0.045;
/** An der NACHTSCHICHT brennt Schwarzlicht: Der Raum wird dunkel und violett. */
const BLACKLIGHT = [0.34, 0.24, 0.62] as const;
const KICK_MS = 260;
/** So nah am Draht sprühen Funken. */
const WIRE_SPARK_MM = 1.2;
const HOLD_ZOOM = 1.2;
const ZOOM_MS = 220;
/** So lange rückt die Kamera in einer Einstellung langsam heran. */
const DRIFT_MS = 4000;
const PORTRAIT_PX = 56;
const PORTRAIT_LEAST = 136;
/** Kantenlänge des Fotos, das bei großen Momenten herausspringt. */
const PHOTO_PX = 120;
const siteOf = (id: RoomId): VenueId => id.replace('-bar', '') as VenueId;

/** Licht von der Theke zur Scheibe. In der Bar ist es schwächer, dort hat jede Figur Licht von der Kamera. */
const KEY_POWER = 2.6;
const BAR_KEY = 0.45;
/** So lange jubelt das Publikum nach einem großen Moment. */
const CHEER_MS = 3200;
/** So lange bleiben die Schultern nach einer vergebenen Chance unten. */
const SIGH_MS = 2600;
/** Danach sinken die Arme, geklatscht wird weiter. */
const ARMS_MS = 1300;
/** Jedes wievielte Bild das Porträt neu zeichnet. */
const PORTRAIT_EVERY = { low: 30, medium: 10, high: 5 };
/** Anteil des Fotos, den das Gesicht oben einnimmt. */
const FACE_SHARE = PORTRAIT_HALF_M / PHOTO_HALF_M;
/** Wer gerade reagiert, bewegt sich flüssiger. Dann wird nie gezielt. */
const LIVE_EVERY = { low: 8, medium: 3, high: 2 };

export class BoardScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(36, 1, 0.05, 20);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly programs: Programs;
  private readonly upload = (object: THREE.Object3D): Promise<void> => uploadMaps(this.renderer, object);
  private readonly board = createBoard();
  /** Der Automat entsteht erst, wenn jemand E-Dart spielt. */
  private readonly machines: Partial<Record<MachineSkin, LedBoard>> = {};
  private skin: MachineSkin = 'strike';
  /** Der zweite Automat ist enthüllt und steht neben dem, an dem gespielt wird. */
  private isNightOpen = false;
  private tarp: Tarp | null = null;
  private boardId: BoardId = 'steel';
  private palette: PaletteId = 'classic';
  private readonly darts = new DartModelCache();
  private readonly reticle = new Reticle();
  private readonly fields = new FieldLight();
  private readonly particles = new ImpactParticles();
  /** Fasern der Sisalscheibe. Sie leuchten nicht, sie fallen. */
  private readonly fibres = new ImpactParticles(FIBRES);
  private readonly marks = new BoardMarks();
  /** Erst da, wenn jemand die Hausregel wählt. */
  private chalk: ChalkMarks | null = null;
  private readonly glow = new RoomGlow();
  /** Wird vom Ablauf gelenkt: dunkel vor der Entscheidung, warm danach. */
  readonly stage = new StageLight();
  private studio: THREE.WebGLRenderTarget | null = null;
  private mirror: THREE.WebGLRenderTarget | null = null;
  /** Requisiten der Übungen. */
  readonly drill = new DrillProps();
  private readonly layer = new DartLayer(this.scene, this.darts, this.marks);
  private readonly library = new CharacterLibrary();
  /** Die begehbare Kneipe. Ist sie offen, ruht alles andere. */
  private readonly press = new PressCamera(this.library);
  readonly bar = new BarStage(this.scene, this.library, this.darts, this.upload);
  readonly rival = new Rival(this.library, this.upload);
  /** Der eigene Avatar. Er ist nur in seinen Auftritten zu sehen. */
  readonly self = new Rival(this.library, this.upload, 'self');
  /** Lebendiges Porträt des Gegners für die Anzeige. */
  readonly portrait = document.createElement('canvas');
  /** Standbild der eigenen Figur. Sie wird sonst nicht gezeichnet, ein lebendes Bild wäre teuer. */
  readonly selfPortrait = document.createElement('canvas');
  private selfDrawn: unknown = null;
  portraitWanted = false;
  /** Foto des Zuschauers bei großen Momenten. */
  readonly snapshot = document.createElement('canvas');
  private photoOf: Who | null = null;
  private readonly liveMs: Record<Who, number> = { self: 0, rival: 0 };
  private freshCorner: Who | null = null;
  private lastCorner: Who = 'rival';
  private selfMs = 0;
  private selfRest: Expression = 'smile';
  /** Der Browser hat die Grafik weggenommen (`false`) oder zurückgegeben. */
  onGraphics: ((there: boolean) => void) | null = null;
  /** Noch kein Gesicht gezeichnet, seit der Gegner gewechselt hat. */
  private portraitEmpty = true;
  /** Das eigene Gesicht ist frisch gezeichnet. */
  onSelfie: () => void = () => undefined;
  private readonly portraitInk = this.portrait.getContext('2d');
  private readonly footShadow = createFootShadow();
  private readonly selfShadow = createFootShadow();
  private readonly keyLight = new THREE.DirectionalLight('#ffffff', KEY_POWER);
  private readonly rimLight = new THREE.DirectionalLight('#ffffff', 0.7);
  private readonly confetti = new Confetti();
  /** Entsteht mit dem ersten Einmarsch. */
  private palace: PalaceShow | null = null;
  private occasion: Occasion = { seed: 0, round: 0, isCup: false, wide: false, left: false };
  private room: Room | null = null;
  private roomId: RoomId | null = null;
  /** Welcher Raum wirklich zu sehen ist, `null` beim Ersatzraum. */
  private shownRoom: RoomId | null = null;
  private roomReady: Promise<void> = Promise.resolve();
  private cheerMs = 0;
  private cheerLevel = 0;
  private sighMs = 0;
  private frames = 0;
  /** Erst das erste Bild der Schleife zeichnet. Sonst wartet schon der Aufbau auf alle Shader. */
  private isRunning = false;
  /** Noch nicht auf Figur und Arm angewandte Zeit. Beide werden nur einmal je Bild gerechnet. */
  private poseMs = 0;
  /** Solange den Gegner niemand sieht, sammelt sich seine Zeit nur an. */
  private rivalMs = 0;
  private shot: Shot | null = null;
  /** Die Kamera springt in eine andere Einstellung. */
  onCut: () => void = () => {};
  private shotMs = 0;
  private readonly rack = new ArmRack((next, before) => this.changeArm(next, before));
  /** Dart, der in der Hand liegen soll. */
  private held: DartSet | null = null;
  private readonly position = new THREE.Vector3();
  private readonly velocity = new THREE.Vector3();
  private readonly observer = new ResizeObserver(() => this.layout());
  private readonly raycaster = new THREE.Raycaster();
  private readonly boardPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private fitInput: FitInput | null = null;
  private zoomAnchor: PointMm | null = null;
  private zoomAnchorPx = { x: 0, y: 0 };
  private zoomPhase = 0;
  /** Wo die Punktanzeige des Automaten steht. */
  private ledAt: LedPlace | null = null;
  private baseFit: FitResult = { fovDeg: 36, zoom: 1, offsetX: 0, offsetY: 0, centreX: 0, centreY: 0 };
  private kick = 0;
  private kickMs = 0;

  private photo: StripPhoto | null = null;

  /** Bild eines Darts für die Wurfleiste. Ist ein eigenes fertig geworden, meldet sich `onReady`. */
  stripPicture(set: DressedSet, onReady: () => void): string {
    return this.photographer(onReady).of(set, this.scene.environment);
  }

  /** Derselbe Dart als Drehbilder untereinander, `null` solange sie fehlen. */
  spinPicture(set: DressedSet, onReady: () => void): string | null {
    return this.photographer(onReady).spinOf(set, this.scene.environment);
  }

  private photographer(onReady: () => void): StripPhoto {
    this.photo ??= new StripPhoto(this.renderer, this.darts);
    this.photo.onReady = onReady;
    return this.photo;
  }

  constructor(
    private readonly host: HTMLElement,
    /** Bereich, den die Anzeige frei lässt. Dorthin rückt die Kamera die Scheibe. */
    private freeArea: HTMLElement,
    private options: BoardSceneOptions
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    // Die Prüfung wartet auf den fertigen Shader. Im fertigen Spiel darf er nebenher entstehen.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.programs = new Programs(this.renderer);

    this.lightUp();
    this.renderer.domElement.addEventListener('webglcontextlost', (event) => {
      // Nur so gibt der Browser die Grafik später zurück.
      event.preventDefault();
      this.onGraphics?.(false);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      // Modelle und Bilder lädt Three.js selbst neu hoch, nur das berechnete Umgebungslicht ist weg.
      this.lightUp();
      if (this.room) this.mirrorRoom(this.room, this.shownRoom ?? 'kneipe');
      this.warmUp();
      this.clearPortrait();
      this.layout();
      this.render();
      this.onGraphics?.(true);
    });

    const { keyLight: key, rimLight: rim } = this;
    key.position.set(0.7, 3.2, 1.6);
    key.target.position.set(0, BULL_WORLD.y, 0);
    rim.position.set(-1.6, 1.9, 1.4);
    rim.target.position.copy(key.target.position);
    this.scene.add(key, key.target, rim, rim.target, this.board.group, this.marks.group, this.glow.group, this.particles.object, this.fibres.object, this.reticle.object, this.fields.object, this.rival.group, this.self.group, this.footShadow, this.selfShadow, this.confetti.object, this.drill.group);
    this.footShadow.visible = this.selfShadow.visible = false;

    this.host.appendChild(this.renderer.domElement);
    this.warmUp();
    this.observer.observe(this.host);
    this.observer.observe(this.freeArea);
    window.addEventListener('orientationchange', () => this.layout());
    this.layout();
    void this.setRoom('kneipe');
  }

  /** Übersetzt die Shader für alles, was erst später zu sehen ist: Funken, Konfetti, Darts, Figuren. */
  private warmUp(): void {
    this.programs.prepare(this.scene.environment, this.camera);
    this.renderer.compile(this.scene, this.camera);
  }

  /** Legt die Darts eines Matches bereit, damit der erste Wurf nicht stockt. */
  async prepareDarts(darts: Parameters<DartLayer['prepare']>[0]): Promise<void> {
    const views = this.layer.prepare(darts);
    this.darts.clearUnused();
    for (const view of views) {
      await view.ready;
      await this.upload(view.root);
    }
    if (!this.bar.isOpen) this.renderer.compile(this.scene, this.camera);
  }

  /** Was draußen vor der Kneipe los ist. */
  sight: () => Outside = () => outsideAt(new Date(), { poster: 0, won: false });

  /** Uhrzeit und Wetter von jetzt, ohne den Raum neu zu laden. */
  lookOut(): void {
    this.room?.street?.show(this.sight());
  }

  /** Die Straße hinter den Fenstern, sofern man gerade in der Kneipe ist. */
  get street(): StreetView | null {
    return this.room?.street ?? null;
  }

  /** Welches Turnier gerade läuft. Danach richtet sich die Werbung auf dem Ring. */
  setOccasion(occasion: Partial<Occasion>): void {
    this.occasion = { ...this.occasion, ...occasion };
    this.room?.ring?.tell(this.occasion);
  }

  /** Bis der neue Raum geladen ist, bleibt der alte stehen. Danach gibt er seinen Bildspeicher frei. */
  setRoom(id: RoomId): Promise<void> {
    if (id !== this.roomId) {
      this.roomId = id;
      this.roomReady = this.swapRoom(id);
    }
    return this.roomReady;
  }

  private async swapRoom(id: RoomId): Promise<void> {
    const loaded = await loadRoom(id, this.sight());
    // Auf dem Weg durch die Tür ist es dunkel. Dann geht der alte Raum zuerst, sonst lägen beide zugleich auf der Grafikkarte.
    if (!loaded.isFallback && this.roomId === id && this.bar.isOpen) this.dropRoom();
    await this.upload(loaded.group);
    if (this.roomId !== id) return loaded.dispose();
    if (!loaded.isFallback) return this.showRoom(id, loaded);
    // Beide Fassungen eines Orts können füreinander einspringen, das ist besser als der schlichte Ersatzraum.
    const site = siteOf(id);
    if (this.shownRoom && siteOf(this.shownRoom) === site) {
      loaded.dispose();
      // Beim nächsten Mal darf es wieder versucht werden.
      this.roomId = this.shownRoom;
      return;
    }
    if (id !== site) {
      loaded.dispose();
      return this.setRoom(site);
    }
    this.showRoom(null, loaded);
    this.roomId = null;
  }

  private dropRoom(): void {
    this.room?.dispose();
    this.room = this.shownRoom = this.tarp = null;
  }

  private showRoom(id: RoomId | null, room: Room): void {
    this.dropRoom();
    this.room = room;
    room.ring?.tell(this.occasion);
    this.shownRoom = id;
    this.scene.add(room.group);
    this.tarp = id && siteOf(id) === 'spielhalle' ? new Tarp(room.group, HALL_WALL_Z) : null;
    if (this.tarp) this.tarp.visible = !this.isNightOpen;
    const light = ROOM_LIGHT[id ?? 'kneipe'];
    const { key, rim, rimPower } = light;
    this.mirrorRoom(room, id ?? 'kneipe');
    this.glow.setSite(id && id === siteOf(id) ? siteOf(id) : null);
    this.arm?.setLight(light);
    setRimColour(rim);
    this.keyLight.color.set(key);
    this.rimLight.color.set(rim);
    this.rimLight.intensity = rimPower;
    this.render();
  }

  /** Dart und Draht spiegeln den Raum, in dem sie hängen. */
  private mirrorRoom(room: Room, id: RoomId): void {
    this.mirror?.dispose();
    this.mirror = roomLight(this.renderer, room, ROOM_LIGHT[id]);
    this.darts.setReflection(this.mirror.texture);
    this.board.setReflection(this.mirror.texture);
  }

  /** Räumt die Bühne an der Wurflinie frei und öffnet die Bar. Fertig, sobald der Raum steht. */
  async enterBar(site: VenueId, spec: FigureSpec, call: BarCall): Promise<void> {
    if (this.bar.isOpen) return;
    this.held = null;
    this.rack.clear();
    this.layer.clear();
    this.marks.smooth();
    this.layer.prepare([]);
    this.darts.clearUnused();
    void this.rival.load(null);
    void this.self.load(null);
    this.clearPortrait();
    this.keyLight.intensity = KEY_POWER * BAR_KEY;
    this.showOche(false);
    // Im Festzelt gibt es nur den Raum, in dem auch geworfen wird.
    const ready = this.setRoom(site === 'zelt' ? site : `${site}-bar`);
    const entered = this.bar.enter(site, spec, resolveQuality(this.options.quality), call, ready);
    this.programs.prepareBar([...this.bar.group.children, this.board.group], this.camera);
    await ready;
    // Eine Szene beginnt erst, wenn alle da sind.
    if (call.scene) await entered;
  }

  leaveBar(): void {
    if (!this.bar.isOpen) return;
    this.bar.leave();
    this.keyLight.intensity = KEY_POWER;
    this.showOche(true);
  }

  /** Mit der Gruppe des Gegners geht auch seine Lampe aus. */
  private showOche(on: boolean): void {
    this.rival.group.visible = this.self.group.visible = on;
    this.fields.object.visible = false;
    // Ein Match aus der Bar zielt schon, bevor sie zugeht.
    this.reticle.object.visible = on && this.shot === null;
    this.footShadow.visible = this.selfShadow.visible = false;
  }

  /** Das Publikum springt auf, `level` 0..1. */
  cheer(level: number): void {
    if (this.options.reducedMotion) return;
    this.cheerMs = CHEER_MS;
    this.cheerLevel = level;
    this.sighMs = 0;
  }

  /** Die Chance ist vertan, das Publikum sackt zusammen. */
  sigh(): void {
    this.sighMs = SIGH_MS;
    this.cheerMs = 0;
  }

  /** Konfetti über dem Sieger, `false` räumt es weg. */
  setConfetti(on: boolean): void {
    if (!on) this.confetti.stop();
    else if (!this.options.reducedMotion) this.confetti.start(resolveQuality(this.options.quality) === 'low' ? 0.45 : 1);
  }

  /** Wie das Festzelt gerade zum Werfer steht: von −1, sie pfeifen, bis 1, alle klatschen mit. */
  spirit = 0;

  /** Der Boden wiegt sich, solange `swell` gesetzt ist. */
  swell = false;
  private heaveMs = 0;

  /** Eine einzelne Welle, wenn jemand am Steuerrad dreht. */
  heave(ms: number): void {
    this.heaveMs = ms;
  }

  private get roll(): number {
    return this.room?.sea?.roll ?? 0;
  }

  private moveCrowd(dtMs: number): void {
    // Bei wenig Bewegung stehen Lampen und Bildschirme still, auch wenn mitten im Jubel umgeschaltet wurde.
    const { reducedMotion, quality } = this.options;
    const cheer = reducedMotion ? 0 : this.cheerLevel * Math.min(1, this.cheerMs / 900);
    this.room?.animate(reducedMotion ? 0 : dtMs, cheer);
    this.room?.sea?.update(dtMs, this.swell || this.heaveMs > 0, reducedMotion);
    this.heaveMs = Math.max(this.heaveMs - dtMs, 0);
    if (this.room?.street) {
      this.room.street.power = this.stage.mains;
      this.room.street.update(dtMs, reducedMotion);
    }
    this.stage.update(dtMs, cheer, this.zoomAnchor !== null);
    this.keyLight.intensity = KEY_POWER * (this.bar.isOpen ? BAR_KEY : 1) * this.stage.lamps;
    this.bar.lamps = this.stage.lamps;
    const walls = this.stage.walls(siteOf(this.shownRoom ?? 'kneipe'));
    const isNight = this.boardId === 'soft' && this.skin === 'nacht' && !this.bar.isOpen;
    this.room?.paint(isNight ? [walls[0] * BLACKLIGHT[0], walls[1] * BLACKLIGHT[1], walls[2] * BLACKLIGHT[2]] : walls);
    this.glow.update(dtMs, 1 + 0.5 * cheer, !reducedMotion && resolveQuality(quality) !== 'low');
    for (const crowd of this.room?.crowds ?? []) {
      crowd.set('cheer', this.cheerMs > ARMS_MS ? this.cheerLevel : 0);
      crowd.set('clap', this.cheerMs > 300 ? 0.9 : Math.max(this.spirit, 0) * 0.75);
      crowd.set('slump', this.sighMs > 0 ? 1 : this.cheerMs > 0 ? 0 : Math.max(-this.spirit, 0) * 0.55);
      crowd.set('hush', this.sighMs > 0 ? 0 : this.stage.gloom);
      crowd.update(dtMs, reducedMotion);
    }
    this.cheerMs = Math.max(this.cheerMs - dtMs, 0);
    this.sighMs = Math.max(this.sighMs - dtMs, 0);
  }

  /** Spiegelungen auf Metall und Haut. */
  private lightUp(): void {
    this.studio?.dispose();
    this.studio = studioLight(this.renderer);
    this.scene.environment = this.studio.texture;
    this.scene.environmentIntensity = 0.45;
    if (this.arm) this.arm.scene.environment = this.scene.environment;
  }

  private get arm(): FirstPersonArm | null {
    return this.rack.current;
  }

  /** Arm in Farben und Ärmel des Werfers. */
  wearArm(spec: FigureSpec): void {
    void this.rack.wear(spec);
  }

  /** Behält das Modell einer Figur, bis die Rückgabe aufgerufen wird. */
  holdFigure(spec: FigureSpec): () => void {
    return this.library.hold(spec);
  }

  /** Lädt den Arm eines Mitspielers, bevor er dran ist. */
  prepareArm(spec: FigureSpec): void {
    void this.rack.load(spec);
  }

  private manner: ArmLook = { style: null, lively: true };

  private changeArm(next: FirstPersonArm, before: FirstPersonArm | null): void {
    before?.hide();
    next.scene.environment = this.scene.environment;
    next.scene.environmentIntensity = 0.6;
    next.setLight(ROOM_LIGHT[this.shownRoom ?? 'kneipe']);
    next.setManner(this.manner);
    this.layout();
    this.renderer.compile(next.scene, next.camera);
    if (this.held) next.pick(this.darts.acquire(this.held, 'hand'));
  }

  get info(): THREE.WebGLInfo {
    return this.renderer.info;
  }

  /** Menüs und Match lassen verschiedene Bereiche frei. */
  setFreeArea(area: HTMLElement): void {
    if (area === this.freeArea) return;
    this.observer.unobserve(this.freeArea);
    this.freeArea = area;
    this.observer.observe(area);
    this.layout();
  }

  layout(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    const size = this.renderer.getSize(new THREE.Vector2());
    const coarse = this.options.pixels === true && this.boardId === 'soft' && !this.bar.isOpen;
    const ratio = coarse ? Math.min(PIXEL_LINES / Math.min(width, height), 1) : getPixelRatio(this.options.quality);
    this.renderer.domElement.style.imageRendering = coarse ? 'pixelated' : '';
    const resized = size.x !== width || size.y !== height || this.renderer.getPixelRatio() !== ratio;
    if (resized) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(width, height);
    }
    this.setOccasion({ wide: width > height, left: this.options.handedness === 'left' });
    const outer = this.host.getBoundingClientRect();
    const inner = this.freeArea.getBoundingClientRect();
    const whole = { x: inner.left - outer.left, y: inner.top - outer.top, w: inner.width, h: inner.height };
    this.ledAt = this.boardId !== 'soft' ? null : this.skin === 'nacht' ? tubePlace(whole, MARGIN_PX) : ledPlace(whole, { w: width, h: height }, MARGIN_PX);
    const free = this.ledAt?.free ?? whole;
    this.fitInput = { canvasW: width, canvasH: height, free, marginPx: MARGIN_PX, tangents: TANGENTS };
    this.baseFit = fitCamera(this.fitInput) ?? this.baseFit;
    if (this.zoomAnchor) this.zoomAnchorPx = this.pixel(this.zoomAnchor, this.baseFit);
    if (this.led) this.led.glass.visible = this.ledAt?.kind !== 'tafel';
    const hud = this.freeArea.parentElement;
    if (hud) {
      if (this.ledAt) hud.dataset.led = this.ledAt.kind;
      else delete hud.dataset.led;
      hud.classList.toggle('hud--nacht', this.boardId === 'soft' && this.skin === 'nacht');
      hud.style.setProperty('--led-w', `${this.ledAt?.width ?? 0}px`);
      hud.style.setProperty('--led-below', `${this.belowScreen(inner.top - outer.top)}px`);
    }
    const boardPxPerM = height / (2 * Math.tan(THREE.MathUtils.degToRad(this.baseFit.fovDeg) / 2) * AIM_EYE.z);
    this.arm?.setLayout(width, height, boardPxPerM, this.options.handedness);
    // setSize leert die Leinwand, deshalb sofort neu zeichnen.
    if (resized && this.isRunning) this.render();
  }

  /** So weit reicht die Punktanzeige des Automaten von oben in den freien Bereich. 0, wenn sie nicht im Bild ist. */
  private belowScreen(top: number): number {
    if (!this.ledAt || this.ledAt.kind !== 'raum') return this.ledAt?.below ?? 0;
    this.placeCamera();
    this.useFit(this.baseFit);
    const low = this.skin === 'nacht' ? new THREE.Vector3(0, TUBE.y - TUBE.r - 0.03, TUBE.z) : new THREE.Vector3(0, SCREEN.low - LED_FRAME_M, SCREEN.z);
    const y = low.project(this.camera).y;
    return Math.max(Math.round(((1 - y) / 2) * this.renderer.getSize(new THREE.Vector2()).y - top), 0);
  }

  private currentFit(): FitResult {
    const k = this.zoomPhase;
    const zoom = 1 + (HOLD_ZOOM - 1) * k * k * (3 - 2 * k);
    return (this.fitInput && zoom > 1 && fitCamera({ ...this.fitInput, zoom, anchorPx: this.zoomAnchorPx })) || this.baseFit;
  }

  private useFit(fit: FitResult): void {
    const size = this.renderer.getSize(new THREE.Vector2());
    this.camera.fov = fit.fovDeg;
    this.camera.zoom = fit.zoom;
    this.camera.setViewOffset(size.x, size.y, fit.offsetX, fit.offsetY, size.x, size.y);
  }

  private placeCamera(push = 0): void {
    this.camera.position.set(AIM_EYE.x, AIM_EYE.y, AIM_EYE.z - push);
    this.camera.lookAt(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
    // Finger und Fadenkreuz rechnen mit derselben Kamera, darum stimmt das Ziel auch im Seegang.
    this.camera.rotateZ(this.roll);
    this.camera.updateMatrixWorld();
  }

  private pixel(p: PointMm, fit: FitResult): { x: number; y: number } {
    this.placeCamera();
    this.useFit(fit);
    const ndc = boardToWorld(p, new THREE.Vector3()).project(this.camera);
    const size = this.renderer.getSize(new THREE.Vector2());
    return { x: ((ndc.x + 1) / 2) * size.x, y: ((1 - ndc.y) / 2) * size.y };
  }

  /** Wo ein Punkt der Scheibe gerade im Fenster zu sehen ist. `null`, solange die Kamera eine Figur zeigt. */
  onScreen(p: PointMm): { x: number; y: number } | null {
    if (this.shot && this.shot.kind !== 'impact' && this.shot.kind !== 'board') return null;
    const ndc = boardToWorld(p, new THREE.Vector3()).project(this.camera);
    const { left, top, width, height } = this.host.getBoundingClientRect();
    return { x: left + ((ndc.x + 1) / 2) * width, y: top + ((1 - ndc.y) / 2) * height };
  }

  /** Punkt auf der Scheibenebene unter einem Bildpunkt des Fensters. */
  boardAt(clientX: number, clientY: number): PointMm | null {
    const rect = this.host.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.boardPlane, new THREE.Vector3());
    return hit && worldToBoard(hit);
  }

  /** Zoomt beim Halten auf den Zielpunkt, der dabei auf demselben Bildpunkt bleibt. `null` zoomt zurück. */
  focus(aim: PointMm | null): void {
    if (aim && !this.zoomAnchor) {
      // Beginnt das Halten, während der Zoom noch zurückläuft, bleibt das Ziel trotzdem auf seinem Bildpunkt.
      const now = this.pixel(aim, this.currentFit());
      const base = this.pixel(aim, this.baseFit);
      const { zoom } = this.currentFit();
      this.zoomAnchorPx = zoom > 1.001 ? { x: (now.x - zoom * base.x) / (1 - zoom), y: (now.y - zoom * base.y) / (1 - zoom) } : base;
    }
    this.zoomAnchor = aim;
  }

  /** So lange lebt das Bild in der Ecke. */
  liveIn(who: Who, ms: number): void {
    this.liveMs[who] = Math.max(this.liveMs[who], ms);
    this.freshCorner = who;
  }

  /** Wer aufs Foto kommt, `null` räumt es weg. */
  photograph(who: Who | null): void {
    if (who && who !== this.photoOf) this.snapshot.getContext('2d')?.clearRect(0, 0, this.snapshot.width, this.snapshot.height);
    this.photoOf = who;
  }

  /** Die eigene Figur beruhigt sich. Danach genügt wieder ein einziges Bild. */
  restSelf(expression: Expression): void {
    this.liveMs.self = 0;
    this.selfRest = expression;
    this.selfDrawn = null;
    this.self.view?.play('idle', { fadeMs: 1 });
  }

  /** Bis das neue Gesicht da ist, bleibt das Feld leer. */
  clearPortrait(): void {
    this.portraitInk?.clearRect(0, 0, this.portrait.width, this.portrait.height);
    this.portraitEmpty = true;
    this.selfDrawn = null;
  }

  /** Der Dart in der Hand leuchtet, solange die Eigenart greift. */
  glowDart(on: boolean): void {
    this.arm?.setGlow(on);
  }

  /** Trefferkarte auf der echten Scheibe, `undefined` nimmt sie weg. */
  paintBoard(paint?: FieldPaint): void {
    this.board.setPaint(paint);
  }

  /** Kreidekreuze über den geraden Zahlen, siehe `career/house.ts`. */
  crossOut(on: boolean): void {
    if (on && !this.chalk) {
      this.chalk = new ChalkMarks();
      this.board.group.add(this.chalk.object);
    }
    if (this.chalk) this.chalk.object.visible = on;
  }

  setRanks(ranks: readonly number[]): void {
    this.board.setRanks(ranks);
  }

  setPalette(id: PaletteId): void {
    this.palette = id;
    this.board.setPalette(PALETTES[id]);
    for (const machine of Object.values(this.machines)) machine.setPalette(id);
  }

  /** Tauscht die Scheibe. Am Automaten steht man ein paar Zentimeter weiter hinten. */
  setBoard(id: BoardId, skin: MachineSkin = 'strike'): LedBoard | null {
    this.boardId = id;
    this.skin = skin;
    if (id === 'soft') void this.machine(skin).sharpen();
    const soft = id === 'soft';
    this.darts.soft = soft;
    this.board.group.visible = !soft;
    this.marks.smooth();
    this.placeMachines();
    const back = soft ? SOFT.ocheM - STEEL.ocheM : 0;
    for (const figure of [this.rival, this.self]) figure.group.position.z = RIVAL_Z + back;
    for (const shadow of [this.footShadow, this.selfShadow]) shadow.position.z = RIVAL_Z + back;
    this.layout();
    return soft ? this.led : null;
  }

  /** Der Automat, an dem gerade gespielt wird oder zuletzt gespielt wurde. */
  private get led(): LedBoard | null {
    return this.machines[this.skin] ?? null;
  }

  private machine(skin: MachineSkin): LedBoard {
    const known = this.machines[skin];
    if (known) return known;
    const made = new LedBoard(skin);
    made.setPalette(this.palette);
    if (skin === 'nacht' && made.screen instanceof TubeScreen) made.screen.shuffle(Date.now() / 1000);
    this.scene.add(made.group);
    return (this.machines[skin] = made);
  }

  /** Deckt die NACHTSCHICHT auf oder zu. */
  openNight(on: boolean): void {
    if (on === this.isNightOpen) return;
    this.isNightOpen = on;
    this.placeMachines();
  }

  /** Der große Augenblick: Die Plane fliegt weg. */
  unveil(): void {
    this.openNight(true);
    if (!this.options.reducedMotion) this.tarp?.pull();
  }

  /** Einer steht vor der Wurflinie, der andere rechts daneben. Solange dort die Plane hängt, bleibt er weg. */
  private placeMachines(): void {
    const soft = this.boardId === 'soft';
    const other: MachineSkin = this.skin === 'strike' ? 'nacht' : 'strike';
    const beside = soft && this.isNightOpen ? this.machine(other) : null;
    for (const machine of Object.values(this.machines)) {
      const isMain = machine === this.led;
      machine.group.visible = soft && (isMain || machine === beside);
      machine.group.position.x = isMain ? 0 : NEXT_X;
      if (!isMain) machine.glass.visible = true;
      if (machine === beside) {
        machine.desk.stop();
        machine.desk.input = { ...NO_LIGHTS, attract: true };
        machine.screen.clearNotice();
        machine.screen.show(null);
        machine.update(40, this.options.reducedMotion);
      }
    }
    if (this.tarp) this.tarp.visible = !this.isNightOpen;
  }

  /** Gibt den Bildspeicher von allem frei, was in diesem Match oder Raum nicht vorkommt. Beim Blättern in Menüs nicht aufrufen, sonst wandern die Bilder hin und her. */
  releaseHidden(isDrill = false): void {
    if (this.boardId === 'soft') releaseMaps(this.board.group);
    else for (const machine of Object.values(this.machines)) releaseMaps(machine.group);
    if (!isDrill) this.drill.release();
  }

  updateOptions(options: BoardSceneOptions): void {
    const { quality, reducedMotion, handedness, pixels = false, holdZoom = true } = this.options;
    if (options.quality === quality && options.reducedMotion === reducedMotion && options.handedness === handedness && (options.pixels ?? false) === pixels && (options.holdZoom ?? true) === holdZoom) return;
    this.options = options;
    this.layout();
  }

  beginAim(set: DartSet): void {
    this.held = set;
    this.arm?.pick(this.darts.acquire(set, 'hand'));
  }

  /** Abwurf: Der Arm schnellt vor. Liefert, wo und wann der Dart die Hand verlässt. */
  release(): { from: Vec3; delayMs: number } {
    this.held = null;
    this.updatePoses();
    if (!this.arm) return { from: { ...FLIGHT_START, x: this.options.handedness === 'left' ? -FLIGHT_START.x : FLIGHT_START.x }, delayMs: 0 };
    const { x, y, z } = this.arm.releasePose(this.camera).tip;
    this.arm.throw();
    return { from: { x, y, z }, delayMs: this.arm.releaseDelayMs };
  }

  /** Einstellung im Zug des Gegners, `null` ist die Ansicht zum Zielen. Wechsel sind harte Schnitte. */
  setShot(shot: Shot | null): void {
    // Die Zeitlupe rückt in jedem Bild nach, das ist kein Schnitt.
    if (shot !== this.shot && !(shot?.kind === 'replay' && this.shot?.kind === 'replay')) this.onCut();
    this.shot = shot;
    const side = isPair(shot) ? DUEL_X : 0;
    // Die Kamera schaut von der Scheibe her. So steht man selbst links, wie in der Anzeige.
    this.self.placeAt(side);
    this.rival.placeAt(-side);
    this.selfShadow.position.x = side;
    this.footShadow.position.x = -side;
    this.shotMs = 0;
    if (shot?.kind !== 'march' && shot?.kind !== 'crown') this.palace?.hide();
    if (shot?.kind !== 'march') this.standAt(RIVAL_Z);
    this.reticle.object.visible = shot === null;
  }

  /** Name auf der Leinwand des Palasts, dazu Lichtkegel und Nebel. Gilt bis zum nächsten Schnitt. */
  announce(name: string): void {
    if (!this.palace) {
      this.palace = new PalaceShow();
      this.scene.add(this.palace.group);
    }
    this.palace.show(name, sponsorsText.presents(sponsorsText.brands[mainBrand(this.occasion.seed)].name));
  }

  /** Spitze des Darts in der Hand des Gegners, genau in diesem Augenblick. */
  rivalTip(): Vec3 {
    this.updatePoses();
    return this.rival.tip();
  }

  private updatePoses(isRivalSeen = true): void {
    this.rivalMs += this.poseMs;
    if (isRivalSeen && this.rivalMs > 0) {
      this.rival.update(this.rivalMs);
      this.rivalMs = 0;
    }
    if (this.poseMs === 0) return;
    this.arm?.update(this.poseMs);
    if (this.isShown('self')) this.self.update(this.poseMs);
    else if (this.liveMs.self > 0) this.selfMs += this.poseMs;
    this.poseMs = 0;
  }

  /** Legt dem Gegner einen Dart in die Hand oder nimmt ihn weg. */
  rivalDart(set: DartSet | null): void {
    this.updatePoses();
    this.rival.hold(set && this.darts.acquire(set));
  }

  /** Dasselbe für die eigene Figur, in der Wiederholung. */
  selfDart(set: DartSet | null): void {
    this.updatePoses();
    this.self.hold(set && this.darts.acquire(set));
  }

  selfTip(): Vec3 {
    this.updatePoses();
    return this.self.tip();
  }

  /** Hand herunternehmen, z. B. solange der Gegner wirft. */
  lowerArm(): void {
    this.held = null;
    this.arm?.hide();
  }

  armGesture(kind: ArmGesture): void {
    this.arm?.gesture(kind);
  }

  syncDart(set: DartSet): void {
    if (!this.held) return;
    this.held = set;
    this.arm?.swap(this.darts.acquire(set, 'hand'));
  }

  /** Lässt ein Feld leuchten, `null` keines. */
  setTarget(target: { id: FieldId; whole: boolean } | null): void {
    // Am Automaten leuchtet die Lampe im Feld selbst.
    if (this.boardId === 'soft' && this.led) this.led.desk.input = { ...this.led.desk.input, targets: target ? lampsOf(target.id, target.whole) : [], dark: false, painted: new Map() };
    this.fields.set(this.boardId === 'soft' || !target ? [] : [{ ...target, shine: 'now' }]);
  }

  /** Weg auf null: Das Feld für diesen Dart pulsiert, der Rest des Wegs und andere Möglichkeiten sind umrandet, ein Wettfeld leuchtet violett. */
  setFinish(marks: FinishMarks | null, bet: FieldId | null = null): void {
    if (this.boardId !== 'soft') return this.fields.set(finishSpots(marks, bet));
    this.setTarget(marks && { id: marks.now, whole: false });
    if (!this.led || (!marks && !bet)) return;
    const { desk } = this.led;
    const paint = (ids: readonly FieldId[], colour: Rgb): [number, Rgb][] => ids.flatMap((id) => lampsOf(id).map((lamp): [number, Rgb] => [lamp, colour]));
    desk.input = { ...desk.input, painted: new Map([...paint(marks?.also ?? [], desk.alsoColour), ...paint(marks?.later ?? [], desk.laterColour), ...paint(bet ? [bet] : [], desk.betColour)]) };
  }

  /** Lampen eines Spielmodus am Automaten. */
  setLights({ targets, painted, dark = false }: ModeLights): void {
    if (!this.led) return;
    const { desk } = this.led;
    desk.input = { ...desk.input, targets, dark, painted: new Map([...painted].map(([lamp, tint]) => [lamp, desk.tintColour(tint)])) };
    this.fields.set([]);
  }

  /** `pull` 0..1 = wie weit der Arm ausgeholt hat. */
  setAim(state: ReticleState, pull: number): void {
    this.reticle.set(state);
    this.arm?.setAim(boardToWorld(state.aim, this.position).project(this.camera), pull, state.sway);
  }

  /** Druck auf den, der wirft, 0 bis 1: Die Hand zittert, der Raum wird dunkler und stiller. */
  setNerves(strain: number): void {
    this.stage.strain = strain;
    if (this.arm) this.arm.nerves = strain;
  }

  exhale(): void {
    this.arm?.exhale();
  }

  /** Haltung der Wurfhand nach dem Spielstil. */
  setManner(look: ArmLook): void {
    this.manner = look;
    this.arm?.setManner(look);
  }

  showFlight(id: number, set: DartSet): void {
    this.layer.showFlight(id, set);
  }

  updateFlight(id: number, path: FlightPath, elapsedMs: number): void {
    // Bis zum Loslassen steckt der Dart noch in der Hand.
    this.layer.setVisible(id, elapsedMs >= path.startDelayMs);
    const share = Math.min(Math.max((elapsedMs - path.startDelayMs) / path.durationMs, 0), 1);
    this.layer.updateFlight(id, positionAt(path, elapsedMs, this.position), velocityAt(path, elapsedMs, this.velocity), share);
  }

  stick(id: number, path: FlightPath): void {
    this.updateFlight(id, path, Infinity);
    this.layer.stick(id);
  }

  tieDarts(): void {
    this.layer.tie();
  }

  shineDart(): void {
    this.layer.shine();
  }

  drop(id: number, path: FlightPath): void {
    this.updateFlight(id, path, Infinity);
    this.layer.drop(id);
  }

  cancelFlight(id: number): void {
    this.layer.removeFlight(id);
  }

  /** Räumt die Scheibe sofort. */
  clearBoard(): void {
    this.layer.clear();
  }

  /** Zieht die Darts nacheinander heraus und meldet, wie viele es sind. `fresh` glättet dabei die Scheibe für ein neues Leg. */
  pullDarts(fresh = false): number {
    if (fresh) this.marks.smooth();
    // Am Automaten steckt der Dart in einem Loch, das schon da war.
    return this.layer.pull(!fresh && this.boardId === 'steel');
  }

  /** Neues Match, frische Scheibe. */
  smoothBoard(): void {
    this.marks.smooth();
  }

  placeStuck(points: readonly PointMm[], set: DartSet): void {
    this.layer.clear();
    for (const point of points) this.layer.place(boardToWorld(point, this.position), set);
  }

  /** `glow` ist die Leuchtfarbe des Werfenden. */
  pulseImpact({ kind, field, point }: Settled, glow?: GlowId): void {
    const hit = kind === 'stuck' && field.ring !== 'miss';
    const strength = !hit || field.ring === 'single' ? 1 : field.score >= 50 ? 3 : 2;
    this.kickMs = this.options.reducedMotion ? 0 : KICK_MS;
    this.kick = strength * 0.012;
    const count = hit ? strength * (resolveQuality(this.options.quality) === 'low' ? 3 : 6) : 0;
    const colours = glow ? glowColours(glow) : [['#cfe3ff', '#54ffc2', '#ffe178'][strength - 1]];
    const at = boardToWorld(point, this.position);
    for (const color of colours) this.particles.burst(at, Math.ceil(count / colours.length), color);
    this.splinter(at, point, field, kind);
  }

  /** Glitzer vom Armband, nur bei einem guten Treffer. */
  glitter(point: PointMm): void {
    if (this.options.reducedMotion) return;
    const few = resolveQuality(this.options.quality) === 'low';
    const at = boardToWorld(point, this.position);
    for (const colour of ['#ffffff', '#ff7ac3', '#ffd257']) this.particles.burst(at, few ? 2 : 5, colour);
  }

  /** Woraus die Scheibe an dieser Stelle ist: Fasern aus Sisal, Funken vom Draht, Splitterglanz vom Kunststoff. */
  private splinter(at: Vec3, point: PointMm, field: Field, kind: Settled['kind']): void {
    if (kind === 'off' || this.options.reducedMotion) return;
    const few = resolveQuality(this.options.quality) === 'low';
    if (this.boardId === 'soft') return this.particles.burst(at, few ? 2 : 5, fieldColour(field, (this.skin === 'nacht' ? NIGHT_PALETTES : SOFT_PALETTES)[this.palette]));
    if (kind === 'bounce' || STEEL.wireDistance(point) < WIRE_SPARK_MM) this.particles.burst(at, few ? 4 : 9, '#fff1c4');
    if (kind === 'stuck') this.fibres.burst(at, few ? 3 : 7, fieldColour(field, PALETTES[this.palette]));
  }

  /** Die Bar bewegt sich einmal je Bild statt in den festen Schritten der Spieluhr, das spart Rechenzeit und ruckelt nicht. */
  strollBar(dtMs: number): void {
    this.bar.calm = this.options.reducedMotion;
    this.bar.roll = this.roll;
    this.bar.update(dtMs);
    this.moveCrowd(dtMs);
    this.tarp?.update(dtMs);
    if (this.boardId === 'soft') for (const machine of Object.values(this.machines)) if (machine.group.visible) machine.update(dtMs, this.options.reducedMotion);
  }

  animate(dtMs: number): void {
    if (this.bar.isOpen) return;
    this.particles.update(dtMs);
    this.fibres.update(dtMs);
    this.layer.calm = this.options.reducedMotion;
    this.confetti.update(dtMs);
    this.moveCrowd(dtMs);
    this.layer.animate(dtMs);
    this.drill.calm = this.options.reducedMotion;
    this.drill.update(dtMs);
    this.fields.calm = this.options.reducedMotion;
    this.fields.update(dtMs, this.shot === null);
    if (this.boardId === 'soft') this.led?.update(dtMs, this.options.reducedMotion);
    this.palace?.update(dtMs, resolveQuality(this.options.quality) !== 'low');
    this.poseMs += dtMs;
    this.shotMs += dtMs;
    this.liveMs.self = Math.max(this.liveMs.self - dtMs, 0);
    this.liveMs.rival = Math.max(this.liveMs.rival - dtMs, 0);
    this.kickMs = Math.max(this.kickMs - dtMs, 0);
    const target = this.zoomAnchor && this.options.holdZoom !== false && !this.options.reducedMotion ? 1 : 0;
    const step = dtMs / ZOOM_MS;
    this.zoomPhase = target > this.zoomPhase ? Math.min(this.zoomPhase + step, 1) : Math.max(this.zoomPhase - step, target);
  }

  /** Braucht das Porträt in diesem Bild ein neues Gesicht? */
  private get isPortraitDue(): boolean {
    if (!this.portraitWanted) return false;
    if (this.portraitEmpty) return true;
    // Beim Halten zählt jedes Bild, und in seinen eigenen Einstellungen ist der Gegner ohnehin groß zu sehen.
    if (this.zoomAnchor || (this.shot && this.shot.kind !== 'impact')) return false;
    return this.frames % PORTRAIT_EVERY[resolveQuality(this.options.quality)] === 0;
  }

  /** Welche Ecke bekommt in diesem Bild ein neues Gesicht? Höchstens eine, wer reagiert geht vor. */
  private get dueCorner(): Who | null {
    const canLive = (who: Who): boolean => this.liveMs[who] > 0 && !this.zoomAnchor && !this.isShown(who) && this[who].view !== null && (who === 'self' || this.portraitWanted);
    const live = (['self', 'rival'] as const).filter(canLive);
    if (live.length === 0) return this.isPortraitDue ? 'rival' : null;
    const fresh = this.freshCorner;
    this.freshCorner = null;
    if (fresh && live.includes(fresh)) return fresh;
    if (this.frames % LIVE_EVERY[resolveQuality(this.options.quality)] !== 0) return null;
    // Auf dem Foto stört Ruckeln am meisten. Sonst wechseln sich beide ab.
    if (this.photoOf && live.includes(this.photoOf) && this.lastCorner !== this.photoOf) return this.photoOf;
    return live.find((who) => who !== this.lastCorner) ?? live[0];
  }

  private drawCorner(who: Who): void {
    this.lastCorner = who;
    const own = who === 'self';
    const canvas = own ? this.selfPortrait : this.portrait;
    this.self.setShown(own);
    this.rival.setShown(!own);
    const drawn = this.copyPortrait(this[who], canvas, this.photoOf === who);
    if (drawn && !own) this.portraitEmpty = false;
    if (drawn && own) this.selfDrawn = this.self.view;
  }

  /** Ein Bild je Figur reicht. Es entsteht, sobald sie geladen ist und gerade nicht gezielt wird. */
  private drawSelf(): void {
    const { view } = this.self;
    if (!view || view === this.selfDrawn || this.liveMs.self > 0 || this.zoomAnchor || isPair(this.shot)) return;
    view.setExpression(this.selfRest);
    view.update(400);
    this.self.group.updateWorldMatrix(true, true);
    this.self.setShown(true);
    this.rival.setShown(false);
    if (!this.copyPortrait(this.self, this.selfPortrait)) return;
    this.selfDrawn = view;
    this.onSelfie();
  }

  /** Zeichnet in eine Ecke der Leinwand und kopiert es heraus. Das folgende Bild übermalt die Ecke. Vom Foto geht der Ausschnitt mit dem Gesicht auch ins kleine Bild. */
  private copyPortrait(figure: Rival, canvas: HTMLCanvasElement, wide = false): boolean {
    const camera = figure.aimPortrait(wide);
    const ink = canvas.getContext('2d');
    if (!camera || !ink) return false;
    const { domElement } = this.renderer;
    const ratio = this.renderer.getPixelRatio();
    // Kleinere Leinwände hält der Browser im Hauptspeicher. Dann wartet jede Kopie, bis die Grafikkarte fertig ist.
    const small = Math.max(Math.floor(PORTRAIT_PX * ratio), PORTRAIT_LEAST);
    const px = wide ? Math.max(Math.floor(PHOTO_PX * ratio), PORTRAIT_LEAST) : small;
    const side = px / ratio;
    if (canvas.width !== small) canvas.width = canvas.height = small;
    const size = this.renderer.getSize(new THREE.Vector2());
    this.renderer.setScissorTest(true);
    this.renderer.setScissor(0, 0, side, side);
    this.renderer.setViewport(0, 0, side, side);
    this.renderer.render(this.scene, camera);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, size.x, size.y);
    const top = domElement.height - px;
    if (wide) {
      const { snapshot } = this;
      if (snapshot.width !== px) snapshot.width = snapshot.height = px;
      snapshot.getContext('2d')?.drawImage(domElement, 0, top, px, px, 0, 0, px, px);
    }
    const cut = wide ? px * FACE_SHARE : px;
    ink.clearRect(0, 0, small, small);
    ink.drawImage(domElement, (px - cut) / 2, top, cut, cut, 0, 0, small, small);
    return true;
  }

  private isShown(who: Who): boolean {
    const { shot } = this;
    if (!shot || ['impact', 'board', 'replay'].includes(shot.kind)) return false;
    return isPair(shot) || who === this.whoIn(shot);
  }

  private whoIn(shot: Shot): Who {
    return ('who' in shot && shot.who) || 'rival';
  }

  private subjectOf(shot: Shot): Subject {
    const { subject } = this.rival;
    if (isPair(shot)) return { ...subject, heightM: Math.max(subject.heightM, this.self.subject.heightM) };
    return this.whoIn(shot) === 'self' ? this.self.subject : subject;
  }

  /** Beide rücken vor, auch wenn man nur einen sieht: Die Lampe für alle hängt am Gegner. */
  private standAt(z: number): void {
    for (const { position } of [this.self.group, this.selfShadow, this.rival.group, this.footShadow]) position.z = z;
  }

  private placeShot(shot: Shot): void {
    const drift = this.options.reducedMotion ? 0 : Math.min(this.shotMs / ('ms' in shot ? shot.ms : DRIFT_MS), 1);
    if (shot.kind === 'march') this.standAt(marchZ(drift));
    const { eye, target, tangents } = viewOf(shot, this.subjectOf(shot), drift);
    this.useFit((this.fitInput && fitCamera({ ...this.fitInput, tangents })) || this.baseFit);
    this.camera.position.set(eye.x, eye.y, eye.z);
    this.camera.lookAt(target.x, target.y, target.z);
    this.camera.rotateZ(this.roll);
    this.camera.updateMatrixWorld();
  }

  /** Eine einzelne Figur für ein Gerät der Spielhalle. */
  figure(spec: FigureSpec): Promise<CharacterView> {
    return this.library.create(spec, {}, 'guest');
  }

  /** Ein Gerät aus der Spielhalle leiht sich die Leinwand. */
  paintGuest(guest: Guest): void {
    guest.render(this.renderer);
  }

  /** Der Fotograf vom Kneipenboten. */
  pressPhoto(shot: PressShot): Promise<HTMLCanvasElement> {
    return this.press.take(shot, () => {
      this.press.develop(this.renderer);
      if (this.isRunning) this.render();
    });
  }

  render(): void {
    if (this.press.isWaiting) this.press.develop(this.renderer);
    this.isRunning = true;
    if (this.bar.isOpen) return this.bar.render(this.renderer);
    this.frames += 1;
    const corner = this.dueCorner;
    this.updatePoses(corner === 'rival' || this.isShown('rival'));
    if (corner === 'self' && this.selfMs > 0) {
      this.self.update(this.selfMs);
      this.selfMs = 0;
    }
    this.drawSelf();
    if (corner) this.drawCorner(corner);
    this.self.setShown(this.isShown('self'));
    this.rival.setShown(this.isShown('rival'));
    this.selfShadow.visible = this.self.view !== null && this.isShown('self');
    this.footShadow.visible = this.rival.view !== null && this.isShown('rival');
    if (this.shot) {
      this.placeShot(this.shot);
    } else {
      this.useFit(this.currentFit());
      this.placeCamera(this.kick * (this.kickMs / KICK_MS) ** 2);
    }
    this.renderer.render(this.scene, this.camera);
    if (!this.shot) this.arm?.render(this.renderer);
  }
}
