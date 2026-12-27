import * as THREE from 'three';
import { runLoop } from '../../ui/frameLoop';
import { FramePacer } from '../systems/FramePacer';
import { getPixelRatio } from '../systems/responsive';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Fester Ausschnitt: Höhe der Mitte und halbe Bildgröße in Metern. */
export interface StageView {
  y: number;
  w: number;
  h: number;
}

const VIEW_MS = 180;
/** So weit darf ein Finger beim Tippen wandern. */
const TAP_PX = 10;

export type StageLight = 'studio' | 'warm' | 'streif' | 'portrait';

/** Kleine Drehbühne für ein einzelnes Modell. Vitrine, Dart-Werkstatt und Avatar-Editor nutzen sie gemeinsam. */
export class ModelStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(28, 1, 0.01, 30);
  private readonly pivot = new THREE.Group();
  private readonly key = new THREE.DirectionalLight('#ffffff', 2.4);
  private readonly rim = new THREE.DirectionalLight('#9cc4ff', 1.4);
  private readonly observer: ResizeObserver;
  private readonly environment: THREE.Texture;
  private stop: () => void = () => undefined;
  private last = 0;
  private dragging: number | null = null;
  private pointerX = 0;
  private pointerY = 0;
  private readonly pacer = new FramePacer();
  private yaw = 0.5;
  private pitch = 0.15;
  private radius = 0.3;
  private zoom = 1;
  /** Halbe Kantenlängen des Modells. */
  private readonly half = new THREE.Vector3();
  private framed: { yaw: number; pitch: number } | null = null;
  private view: StageView | null = null;
  private wantedView: StageView | null = null;
  /** Umdrehungen pro Sekunde, wenn niemand zieht. */
  spin = 0.06;
  onFrame: ((dtMs: number) => void) | null = null;
  /** Kurzer Tipp ohne Ziehen, mit dem Strahl von der Kamera durch diesen Punkt. */
  onTap: ((ray: THREE.Raycaster) => void) | null = null;
  private travelled = 0;

  constructor(private readonly host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer.setPixelRatio(getPixelRatio());
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.scene.environment = this.environment;
    this.scene.add(this.pivot, this.key, this.rim);
    this.setLight('studio');

    const canvas = this.renderer.domElement;
    canvas.style.touchAction = 'none';
    canvas.style.display = 'block';
    host.appendChild(canvas);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    this.stop = runLoop(this.draw);
  }

  /** Zeigt ein Modell und rückt es in die Mitte. Der Aufrufer behält das Modell und gibt es selbst frei. */
  show(object: THREE.Object3D, margin = 0.95): void {
    this.pivot.clear();
    object.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(object);
    const centre = box.getCenter(new THREE.Vector3());
    box.getSize(this.half).multiplyScalar(0.5);
    this.radius = this.half.length() * margin;
    const holder = new THREE.Group();
    if (this.view) centre.setY(0).setX(0).setZ(0);
    holder.position.copy(centre).negate();
    holder.add(object);
    this.pivot.add(holder);
    this.zoom = 1;
  }

  /** Verschiebt Mitte und Größe des Ausschnitts, solange sich ein Modell auseinanderzieht. */
  frame(centre: THREE.Vector3, half: THREE.Vector3): void {
    this.pivot.children[0]?.position.copy(centre).negate();
    this.half.copy(half);
  }

  look(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** Für lange Modelle: Der Abstand ist so gewählt, dass sie bei diesem Blick das Bild füllen, und bleibt dann beim Drehen gleich. */
  fill(yaw: number, pitch: number): void {
    this.framed = { yaw, pitch };
    this.look(yaw, pitch);
  }

  /** Für Figuren, die am Boden stehen: Der Ausschnitt bleibt beim Wechsel des Modells gleich und wandert weich zum nächsten. */
  aim(view: StageView, now: boolean): void {
    this.wantedView = view;
    if (now || !this.view) this.view = { ...view };
  }

  private get distance(): number {
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    if (this.view) return Math.max(this.view.h / tan, this.view.w / (tan * this.camera.aspect));
    if (!this.framed) return this.radius / Math.sin(Math.atan(tan)) / Math.min(1, this.camera.aspect);
    const { x, y, z } = this.half;
    const { yaw, pitch } = this.framed;
    const [cy, sy, cp, sp] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw)), Math.cos(pitch), Math.abs(Math.sin(pitch))];
    const wide = x * cy + z * sy;
    const high = x * sy * sp + y * cp + z * cy * sp;
    const deep = x * sy * cp + y * sp + z * cy * cp;
    return Math.max(high / tan, wide / (tan * this.camera.aspect)) * 1.08 + deep * 0.6;
  }

  setLight(light: StageLight): void {
    const setup = {
      studio: { env: 0.5, key: ['#ffffff', 1.3, [1, 1.6, 1.8]], rim: ['#9cc4ff', 0.9, [-1.4, 0.8, -1.2]] },
      // Weiches Licht von vorn, für Gesichter
      portrait: { env: 1.15, key: ['#fff1e0', 2.1, [0.7, 0.9, 2.4]], rim: ['#9cc4ff', 1.1, [-1.4, 0.9, -1.2]] },
      warm: { env: 0.25, key: ['#ffc98a', 2.1, [0.3, 2, 1.2]], rim: ['#ff9a5a', 0.8, [-1.5, 0.4, -0.8]] },
      streif: { env: 0.12, key: ['#ffffff', 2.4, [2, 0.25, 0.35]], rim: ['#7fb0ff', 0.5, [-1.6, 0.2, 0.2]] }
    }[light] as { env: number; key: [string, number, [number, number, number]]; rim: [string, number, [number, number, number]] };
    this.scene.environmentIntensity = setup.env;
    this.key.color.set(setup.key[0]);
    this.key.intensity = setup.key[1];
    this.key.position.set(...setup.key[2]);
    this.rim.color.set(setup.rim[0]);
    this.rim.intensity = setup.rim[1];
    this.rim.position.set(...setup.rim[2]);
  }

  dispose(): void {
    this.stop();
    this.observer.disconnect();
    this.pivot.clear();
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private readonly draw = (now: number): void => {
    if (!this.pacer.due(now, 'smooth')) return;
    const dt = Math.min(now - (this.last || now), 100);
    this.last = now;
    if (this.dragging === null) {
      this.yaw += (dt / 1000) * this.spin * Math.PI * 2;
    }
    this.onFrame?.(dt);
    if (this.view && this.wantedView) {
      const k = 1 - Math.exp(-dt / VIEW_MS);
      for (const key of ['y', 'w', 'h'] as const) this.view[key] += (this.wantedView[key] - this.view[key]) * k;
    }
    const height = this.view?.y ?? 0;
    const distance = this.distance * this.zoom;
    this.camera.position.set(
      Math.sin(this.yaw) * Math.cos(this.pitch) * distance,
      height + Math.sin(this.pitch) * distance,
      Math.cos(this.yaw) * Math.cos(this.pitch) * distance
    );
    this.camera.lookAt(0, height, 0);
    this.renderer.render(this.scene, this.camera);
  };

  private resize(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private readonly onDown = (event: PointerEvent): void => {
    this.dragging = event.pointerId;
    this.pointerX = event.clientX;
    this.pointerY = event.clientY;
    this.travelled = 0;
    this.renderer.domElement.setPointerCapture(event.pointerId);
  };

  private readonly onMove = (event: PointerEvent): void => {
    if (this.dragging !== event.pointerId) return;
    this.travelled += Math.abs(event.clientX - this.pointerX) + Math.abs(event.clientY - this.pointerY);
    this.yaw -= (event.clientX - this.pointerX) * 0.01;
    this.pitch = THREE.MathUtils.clamp(this.pitch + (event.clientY - this.pointerY) * 0.008, -1.3, 1.3);
    this.pointerX = event.clientX;
    this.pointerY = event.clientY;
  };

  private readonly onUp = (event: PointerEvent): void => {
    const isTap = event.type === 'pointerup' && this.dragging === event.pointerId && this.travelled < TAP_PX;
    this.dragging = null;
    if (!isTap || !this.onTap) return;
    const box = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), this.camera);
    this.onTap(ray);
  };

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.zoom = THREE.MathUtils.clamp(this.zoom * Math.exp(event.deltaY * 0.001), 0.25, 1.6);
  };
}
