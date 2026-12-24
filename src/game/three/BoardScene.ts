import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PointMm } from '../rules/board';
import type { DartConfig, Quality, ThrowOutcome } from '../state/types';
import { getPixelRatio } from '../systems/responsive';
import { positionAt, velocityAt, type FlightPath } from '../throw/flightPath';
import { createBoard } from './boardFactory';
import { DartModelCache, type DartView } from './dartFactory';
import { DART_PENETRATION } from './dartShape';
import { BULL_WORLD, MM, boardToWorld } from './units';

interface BoardSceneOptions {
  quality: Quality;
  reducedMotion: boolean;
}

interface Flight {
  dart: DartView;
  path: FlightPath;
  startedAt: number;
}

const FLIGHT_START = { x: 0.12, y: 1.55, z: 1.35 };
const CAMERA_DISTANCE = 1.75;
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
  private readonly particles = new THREE.Group();
  private flights: Flight[] = [];
  private stuck: DartView[] = [];
  private preview: DartView | null = null;
  private cameraKick = 0;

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
    this.scene.add(key, key.target, rim, rim.target, this.board.group, this.particles, this.aimMarker, this.aimDot);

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

  clearBoard(): void {
    [...this.stuck, ...this.flights.map((flight) => flight.dart)].forEach((dart) => dart.release());
    this.stuck = [];
    this.flights = [];
  }

  throwDart(config: DartConfig, power: number, outcome: ThrowOutcome, now: number): void {
    const dart = this.darts.acquire(config);
    this.scene.add(dart.root);
    const to = boardToWorld(outcome.position, new THREE.Vector3());
    this.flights.push({
      dart,
      startedAt: now,
      path: { from: FLIGHT_START, to: { x: to.x, y: to.y, z: to.z }, startDelayMs: 0, durationMs: 390 - power * 110 }
    });
  }

  pulseImpact(outcome: ThrowOutcome): void {
    this.cameraKick = outcome.quality === 'perfect' ? 0.04 : outcome.quality === 'great' ? 0.022 : 0.012;
    const count = this.options.quality === 'low' ? 5 : outcome.quality === 'perfect' ? 14 : 8;
    const color = outcome.quality === 'perfect' ? '#ffe178' : outcome.quality === 'great' ? '#54ffc2' : '#cfe3ff';
    for (let i = 0; i < count; i += 1) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(1.6 * MM, 6, 6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
      );
      boardToWorld(outcome.position, spark.position, 0.012);
      spark.userData.velocity = new THREE.Vector3((Math.random() - 0.5) * 0.016, (Math.random() - 0.5) * 0.016, 0.002 + Math.random() * 0.007);
      spark.userData.life = 0.45 + Math.random() * 0.22;
      this.particles.add(spark);
    }
  }

  update(now: number): void {
    this.cameraKick *= this.options.reducedMotion ? 0 : 0.84;
    this.camera.position.set(0, 1.7, CAMERA_DISTANCE - this.cameraKick);
    this.camera.lookAt(BULL_WORLD.x, BULL_WORLD.y, BULL_WORLD.z);

    const position = new THREE.Vector3();
    const velocity = new THREE.Vector3();
    this.flights = this.flights.filter((flight) => {
      const elapsed = now - flight.startedAt;
      const { root } = flight.dart;
      positionAt(flight.path, elapsed, position);
      velocityAt(flight.path, elapsed, velocity);
      root.position.copy(position);
      root.lookAt(position.add(velocity));
      if (elapsed < flight.path.durationMs) {
        return true;
      }
      root.translateZ(DART_PENETRATION);
      this.stuck.push(flight.dart);
      return false;
    });

    for (const child of [...this.particles.children] as Array<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>) {
      child.position.add(child.userData.velocity as THREE.Vector3);
      child.userData.life -= 0.016;
      child.material.opacity = Math.max(child.userData.life * 1.6, 0);
      if (child.userData.life <= 0) {
        this.particles.remove(child);
        child.geometry.dispose();
        child.material.dispose();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  private setAimAt(aim: PointMm): void {
    boardToWorld(aim, this.aimMarker.position, 0.004);
    boardToWorld(aim, this.aimDot.position, 0.0045);
  }
}
