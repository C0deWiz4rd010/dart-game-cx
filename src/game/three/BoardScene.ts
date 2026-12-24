import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PointMm } from '../rules/board';
import type { DartConfig, Quality, ThrowOutcome } from '../state/types';
import { getPixelRatio } from '../systems/responsive';
import { positionAt, velocityAt, type FlightPath, type Vec3 } from '../throw/flightPath';
import { createBoard } from './boardFactory';
import { DartModelCache, type DartView } from './dartFactory';
import { DartLayer } from './DartLayer';
import { ImpactParticles } from './ImpactParticles';
import { BULL_WORLD, MM, boardToWorld } from './units';

interface BoardSceneOptions {
  quality: Quality;
  reducedMotion: boolean;
}

/** Sichtbarer Start vor der Kamera, bis Schritt F die Hand dort zeigt. */
export const FLIGHT_START: Vec3 = { x: 0.12, y: 1.55, z: 1.35 };
const CAMERA_DISTANCE = 1.75;
const KICK_MS = 260;
/** Halbe Scheibe samt Rand, gesehen vom Zielpunkt der Kamera. */
const BOARD_TANGENT = 0.1291 * 1.06;

export class BoardScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(36, 1, 0.05, 20);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly board = createBoard();
  private readonly darts = new DartModelCache();
  private readonly aimMarker = new THREE.Mesh(
    new THREE.RingGeometry(6 * MM, 8.5 * MM, 32),
    new THREE.MeshBasicMaterial({ color: '#57ffd0', transparent: true, opacity: 0.9, depthTest: false })
  );
  private readonly aimDot = new THREE.Mesh(
    new THREE.CircleGeometry(2 * MM, 20),
    new THREE.MeshBasicMaterial({ color: '#fefefe', transparent: true, opacity: 0.92, depthTest: false })
  );
  private readonly particles = new ImpactParticles();
  private readonly layer = new DartLayer(this.scene, this.darts);
  private preview: DartView | null = null;
  private readonly position = new THREE.Vector3();
  private readonly velocity = new THREE.Vector3();
  private kick = 0;
  private kickMs = 0;

  constructor(
    private readonly host: HTMLElement,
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
    this.scene.add(key, key.target, rim, rim.target, this.board.group, this.particles.object, this.aimMarker, this.aimDot);

    this.aimMarker.renderOrder = 10;
    this.aimDot.renderOrder = 11;
    this.setAimAt({ x: 0, y: 0 });
    this.host.appendChild(this.renderer.domElement);
    this.resize();
  }

  get info(): THREE.WebGLInfo {
    return this.renderer.info;
  }

  resize(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(BOARD_TANGENT * Math.max(1, height / width)));
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(getPixelRatio(this.options.quality));
    this.renderer.setSize(width, height);
  }

  updateOptions(options: BoardSceneOptions): void {
    this.options = options;
    this.resize();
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

  setAim(aim: PointMm, power: number, releaseQuality: number): void {
    this.setAimAt(aim);
    this.aimMarker.scale.setScalar(0.8 + power * 0.4 + (1 - releaseQuality) * 0.3);
    this.aimMarker.material.color.setHSL(0.02 + releaseQuality * 0.32, 0.9, 0.65);
    if (this.preview) {
      const root = this.preview.root;
      root.position.set(FLIGHT_START.x, FLIGHT_START.y, FLIGHT_START.z + power * 0.05 - 0.2);
      root.lookAt(boardToWorld(aim, new THREE.Vector3()));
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
    const count = outcome.quality === 'miss' ? 0 : strength * (this.options.quality === 'low' ? 3 : 6);
    const color = ['#cfe3ff', '#54ffc2', '#ffe178'][strength - 1];
    this.particles.burst(boardToWorld(outcome.position, this.position), count, color);
  }

  /** Bewegte Zusätze ohne Einfluss auf das Spiel. */
  animate(dtMs: number): void {
    this.particles.update(dtMs);
    this.kickMs = Math.max(this.kickMs - dtMs, 0);
  }

  render(): void {
    const push = this.kick * (this.kickMs / KICK_MS) ** 2;
    this.camera.position.set(0, 1.7, CAMERA_DISTANCE - push);
    this.camera.lookAt(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);
    this.renderer.render(this.scene, this.camera);
  }

  private setAimAt(aim: PointMm): void {
    boardToWorld(aim, this.aimMarker.position, 0.004);
    boardToWorld(aim, this.aimDot.position, 0.0045);
  }
}
