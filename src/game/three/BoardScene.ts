import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BOARD_MM, type PointMm } from '../rules/board';
import type { Handedness, QualitySetting } from '../save/schema';
import type { DartConfig, ThrowOutcome } from '../state/types';
import { getPixelRatio, resolveQuality } from '../systems/responsive';
import { positionAt, velocityAt, type FlightPath, type Vec3 } from '../throw/flightPath';
import { createBoard } from './boardFactory';
import { PALETTES } from './boardGeometry';
import { DartModelCache, type DartView } from './dartFactory';
import { DartLayer } from './DartLayer';
import { fitCamera, rimTangents, type FitInput, type FitResult } from './cameraFit';
import { ImpactParticles } from './ImpactParticles';
import { Reticle, type ReticleState } from './Reticle';
import { BULL_WORLD, MM, boardToWorld, worldToBoard } from './units';

interface BoardSceneOptions {
  quality: QualitySetting;
  reducedMotion: boolean;
  handedness: Handedness;
}

/** Sichtbarer Start vor der Kamera, bis Schritt F die Hand dort zeigt. */
const FLIGHT_START: Vec3 = { x: 0.12, y: 1.55, z: 1.35 };
export const flightStart = (hand: Handedness): Vec3 => ({ ...FLIGHT_START, x: hand === 'left' ? -FLIGHT_START.x : FLIGHT_START.x });
const AIM_EYE: Vec3 = { x: 0, y: 1.7, z: 1.75 };
const TANGENTS = rimTangents(AIM_EYE, BULL_WORLD, BOARD_MM.edge * MM);
const MARGIN_PX = 8;
const KICK_MS = 260;
const HOLD_ZOOM = 1.2;
const ZOOM_MS = 220;

export class BoardScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(36, 1, 0.05, 20);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly board = createBoard();
  private readonly darts = new DartModelCache();
  private readonly reticle = new Reticle();
  private readonly particles = new ImpactParticles();
  private readonly layer = new DartLayer(this.scene, this.darts);
  private preview: DartView | null = null;
  private readonly position = new THREE.Vector3();
  private readonly velocity = new THREE.Vector3();
  private readonly observer = new ResizeObserver(() => this.layout());
  private readonly raycaster = new THREE.Raycaster();
  private readonly boardPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private fitInput: FitInput | null = null;
  private zoomAnchor: PointMm | null = null;
  private zoomAnchorPx = { x: 0, y: 0 };
  private zoomPhase = 0;
  private baseFit: FitResult = { fovDeg: 36, zoom: 1, offsetX: 0, offsetY: 0, centreX: 0, centreY: 0 };
  private kick = 0;
  private kickMs = 0;

  constructor(
    private readonly host: HTMLElement,
    /** Bereich, den die Anzeige frei lässt. Dorthin rückt die Kamera die Scheibe. */
    private readonly freeArea: HTMLElement,
    private options: BoardSceneOptions
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.45;
    room.dispose();
    pmrem.dispose();

    const key = new THREE.DirectionalLight('#ffe9c9', 2.6);
    key.position.set(0.7, 3.2, 1.6);
    key.target.position.set(0, BULL_WORLD.y, 0);
    const rim = new THREE.DirectionalLight('#8db8ff', 0.7);
    rim.position.set(-1.6, 1.9, 1.4);
    rim.target.position.copy(key.target.position);
    this.scene.add(key, key.target, rim, rim.target, this.board.group, this.particles.object, this.reticle.object);

    this.host.appendChild(this.renderer.domElement);
    this.observer.observe(this.host);
    this.observer.observe(this.freeArea);
    window.addEventListener('orientationchange', () => this.layout());
    this.layout();
  }

  get info(): THREE.WebGLInfo {
    return this.renderer.info;
  }

  layout(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    const size = this.renderer.getSize(new THREE.Vector2());
    const ratio = getPixelRatio(this.options.quality);
    if (size.x !== width || size.y !== height || this.renderer.getPixelRatio() !== ratio) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(width, height);
    }
    const outer = this.host.getBoundingClientRect();
    const inner = this.freeArea.getBoundingClientRect();
    const free = { x: inner.left - outer.left, y: inner.top - outer.top, w: inner.width, h: inner.height };
    this.fitInput = { canvasW: width, canvasH: height, free, marginPx: MARGIN_PX, tangents: TANGENTS };
    this.baseFit = fitCamera(this.fitInput) ?? this.baseFit;
    if (this.zoomAnchor) this.zoomAnchorPx = this.pixel(this.zoomAnchor, this.baseFit);
    // setSize leert die Leinwand, deshalb sofort neu zeichnen.
    this.render();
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
    this.camera.updateMatrixWorld();
  }

  private pixel(p: PointMm, fit: FitResult): { x: number; y: number } {
    this.placeCamera();
    this.useFit(fit);
    const ndc = boardToWorld(p, new THREE.Vector3()).project(this.camera);
    const size = this.renderer.getSize(new THREE.Vector2());
    return { x: ((ndc.x + 1) / 2) * size.x, y: ((1 - ndc.y) / 2) * size.y };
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

  setPalette(id: keyof typeof PALETTES): void {
    this.board.setPalette(PALETTES[id]);
  }

  updateOptions(options: BoardSceneOptions): void {
    this.options = options;
    this.layout();
  }

  beginAim(config: DartConfig): void {
    this.preview?.release();
    this.preview = this.darts.acquire(config);
    this.scene.add(this.preview.root);
  }

  endAim(): void {
    this.preview?.release();
    this.preview = null;
  }

  syncDartConfig(config: DartConfig): void {
    if (this.preview) {
      this.beginAim(config);
    }
  }

  /** `pull` 0..1 = wie weit der Arm ausgeholt hat. */
  setAim(state: ReticleState, pull: number): void {
    this.reticle.set(state);
    if (this.preview) {
      const root = this.preview.root;
      root.position.set(flightStart(this.options.handedness).x, FLIGHT_START.y, FLIGHT_START.z - 0.2 + pull * 0.09);
      root.lookAt(boardToWorld(state.aim, new THREE.Vector3()));
    }
  }

  showFlight(id: number, config: DartConfig): void {
    this.layer.showFlight(id, config);
  }

  updateFlight(id: number, path: FlightPath, elapsedMs: number): void {
    this.layer.updateFlight(id, positionAt(path, elapsedMs, this.position), velocityAt(path, elapsedMs, this.velocity));
  }

  stick(id: number, path: FlightPath): void {
    this.updateFlight(id, path, Infinity);
    this.layer.stick(id);
  }

  drop(id: number, path: FlightPath): void {
    this.updateFlight(id, path, Infinity);
    this.layer.drop(id);
  }

  cancelFlight(id: number): void {
    this.layer.removeFlight(id);
  }

  clearBoard(): void {
    this.layer.clear();
  }

  pulseImpact(outcome: ThrowOutcome): void {
    const strength = outcome.quality === 'perfect' ? 3 : outcome.quality === 'great' ? 2 : 1;
    this.kickMs = this.options.reducedMotion ? 0 : KICK_MS;
    this.kick = strength * 0.012;
    const count = outcome.quality === 'miss' ? 0 : strength * (resolveQuality(this.options.quality) === 'low' ? 3 : 6);
    const color = ['#cfe3ff', '#54ffc2', '#ffe178'][strength - 1];
    this.particles.burst(boardToWorld(outcome.position, this.position), count, color);
  }

  /** Bewegte Zusätze ohne Einfluss auf das Spiel. */
  animate(dtMs: number): void {
    this.particles.update(dtMs);
    this.layer.animate(dtMs);
    this.kickMs = Math.max(this.kickMs - dtMs, 0);
    const target = this.zoomAnchor && !this.options.reducedMotion ? 1 : 0;
    const step = dtMs / ZOOM_MS;
    this.zoomPhase = target > this.zoomPhase ? Math.min(this.zoomPhase + step, 1) : Math.max(this.zoomPhase - step, target);
  }

  render(): void {
    this.useFit(this.currentFit());
    this.placeCamera(this.kick * (this.kickMs / KICK_MS) ** 2);
    this.renderer.render(this.scene, this.camera);
  }
}
