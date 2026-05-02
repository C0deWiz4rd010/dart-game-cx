import * as THREE from 'three';
import type { DartConfig, Quality, ThrowContext, ThrowOutcome } from '../state/types';
import { getPixelRatio } from '../systems/responsive';
import { createBoardGroup, createDartGroup } from './boardFactory';

interface BoardSceneOptions {
  quality: Quality;
  reducedMotion: boolean;
}

interface FlightAnimation {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  control: THREE.Vector3;
  spin: number;
  startedAt: number;
  duration: number;
  completed: boolean;
  outcome: ThrowOutcome;
}

export class BoardScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly board = createBoardGroup();
  private readonly aimMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.06, 0.09, 28),
    new THREE.MeshBasicMaterial({ color: '#57ffd0', transparent: true, opacity: 0.9 })
  );
  private readonly aimDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.028, 22),
    new THREE.MeshBasicMaterial({ color: '#fefefe', transparent: true, opacity: 0.92 })
  );
  private readonly impactParticles = new THREE.Group();
  private readonly activeFlights: FlightAnimation[] = [];
  private readonly stuckDarts: THREE.Group[] = [];
  private readonly ambient = new THREE.AmbientLight('#dce9f5', 1.9);
  private readonly keyLight = new THREE.DirectionalLight('#ffe8c3', 2.8);
  private readonly rimLight = new THREE.DirectionalLight('#71a9ff', 1.5);
  private readonly dartForward = new THREE.Vector3(1, 0, 0);
  private readonly previewAnchor = new THREE.Vector3(-0.72, -0.78, 3.75);
  private readonly previewTarget = new THREE.Vector3();
  private previewDart: THREE.Group | null = null;
  private previewConfigKey = '';
  private previewVisible = false;
  private boardRadius = 1.92;
  private cameraKick = 0;
  private options: BoardSceneOptions;

  constructor(private readonly host: HTMLElement, options: BoardSceneOptions) {
    this.options = options;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor('#07111b', 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;

    this.camera.position.set(0, 0.28, 8.5);
    this.scene.fog = new THREE.Fog('#08131d', 9, 18);
    this.scene.add(this.ambient, this.keyLight, this.rimLight, this.board, this.impactParticles);

    this.keyLight.position.set(3.5, 4.5, 6);
    this.rimLight.position.set(-3, 1.5, 4.5);

    this.aimMarker.rotation.x = -0.05;
    this.aimMarker.position.z = 0.14;
    this.aimDot.position.z = 0.145;
    this.board.add(this.aimMarker, this.aimDot);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(3.15, 3.5, 0.4, 40),
      new THREE.MeshStandardMaterial({ color: '#13273b', metalness: 0.15, roughness: 0.72 })
    );
    plinth.position.set(0, -2.65, -0.7);
    this.scene.add(plinth);

    this.host.appendChild(this.renderer.domElement);
    this.resize();
  }

  resize(): void {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(getPixelRatio(this.options.quality));
    this.renderer.setSize(width, height);
  }

  updateOptions(options: BoardSceneOptions): void {
    this.options = options;
    this.resize();
  }

  beginAim(config: DartConfig): void {
    this.ensurePreviewDart(config);
    if (!this.previewDart) {
      return;
    }

    this.previewVisible = true;
    this.previewDart.visible = true;
  }

  endAim(): void {
    this.previewVisible = false;
    if (this.previewDart) {
      this.previewDart.visible = false;
    }
  }

  syncDartConfig(config: DartConfig): void {
    if (!this.previewVisible) {
      this.previewConfigKey = '';
      return;
    }
    this.ensurePreviewDart(config);
  }

  setAim(normalizedX: number, normalizedY: number, power: number, releaseQuality = 0.5): void {
    const x = normalizedX * this.boardRadius;
    const y = normalizedY * this.boardRadius;
    this.aimMarker.position.set(x, y, 0.14);
    this.aimDot.position.set(x, y, 0.145);
    this.aimMarker.scale.setScalar(0.72 + power * 0.38 + (1 - releaseQuality) * 0.22);
    this.aimDot.scale.setScalar(0.85 + releaseQuality * 0.35);
    const hue = 0.02 + releaseQuality * 0.32 - power * 0.04;
    (this.aimMarker.material as THREE.MeshBasicMaterial).color.setHSL(hue, 0.9, 0.65);
    (this.aimMarker.material as THREE.MeshBasicMaterial).opacity = 0.62 + releaseQuality * 0.28;

    if (this.previewDart && this.previewVisible) {
      const pullLift = 0.08 + power * 0.04;
      this.previewDart.position.set(
        this.previewAnchor.x + normalizedX * 0.08,
        this.previewAnchor.y + normalizedY * 0.04 + pullLift,
        this.previewAnchor.z - power * 0.24
      );
      this.previewTarget.set(x * 0.88, y * 0.88, -0.3);
      this.previewDart.lookAt(this.previewTarget);
      this.previewDart.rotateX(-0.16);
      this.previewDart.rotateY(0.08 + (1 - releaseQuality) * 0.04);
      this.previewDart.rotateZ(0.18 + normalizedX * -0.05);
    }
  }

  clearBoard(): void {
    this.stuckDarts.forEach((dart) => {
      this.board.remove(dart);
      dart.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
        }
      });
    });
    this.stuckDarts.length = 0;
  }

  throwDart(config: DartConfig, context: ThrowContext, outcome: ThrowOutcome, now: number): void {
    const mesh = createDartGroup(config);
    const start =
      this.previewDart && this.previewVisible
        ? this.previewDart.position.clone()
        : new THREE.Vector3(0, -0.6, 4.8);
    mesh.position.copy(start);

    if (this.previewDart && this.previewVisible) {
      mesh.quaternion.copy(this.previewDart.quaternion);
    } else {
      mesh.rotation.set(0.1, -0.15, -0.08);
    }
    this.scene.add(mesh);

    const end = new THREE.Vector3(outcome.position.x * this.boardRadius, outcome.position.y * this.boardRadius, 0.12);
    const control = new THREE.Vector3(
      start.x * 0.5 + end.x * 0.4,
      start.y * 0.45 + end.y * 0.4 + 0.42 - context.power * 0.18,
      start.z * 0.52 + 1.4 - context.power * 0.35
    );

    this.activeFlights.push({
      mesh,
      start,
      end,
      control,
      spin: (1 - context.stability) * 0.14 + (1 - context.releaseQuality) * 0.08,
      startedAt: now,
      duration: 520 - context.power * 160,
      completed: false,
      outcome
    });
  }

  pulseImpact(outcome: ThrowOutcome): void {
    this.cameraKick = outcome.quality === 'perfect' ? 0.18 : outcome.quality === 'great' ? 0.1 : 0.06;
    this.spawnParticles(outcome.position.x * this.boardRadius, outcome.position.y * this.boardRadius, outcome.quality);
  }

  private spawnParticles(x: number, y: number, quality: ThrowOutcome['quality']): void {
    const count = this.options.quality === 'low' ? 5 : quality === 'perfect' ? 14 : 8;
    const color = quality === 'perfect' ? '#ffe178' : quality === 'great' ? '#54ffc2' : '#cfe3ff';
    for (let i = 0; i < count; i += 1) {
      const sprite = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 8, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
      );
      sprite.position.set(x, y, 0.16);
      sprite.userData.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 0.18,
        (Math.random() - 0.5) * 0.18,
        0.02 + Math.random() * 0.08
      );
      sprite.userData.life = 0.45 + Math.random() * 0.22;
      this.impactParticles.add(sprite);
    }
  }

  private ensurePreviewDart(config: DartConfig): void {
    const key = JSON.stringify(config);
    if (this.previewDart && this.previewConfigKey === key) {
      return;
    }

    if (this.previewDart) {
      this.scene.remove(this.previewDart);
    }

    this.previewConfigKey = key;
    this.previewDart = new THREE.Group();
    const previewModel = createDartGroup(config);
    previewModel.scale.setScalar(0.36);
    previewModel.position.set(-0.42, 0, 0);
    this.previewDart.add(previewModel);
    this.previewDart.scale.setScalar(0.72);
    this.previewDart.visible = this.previewVisible;
    this.scene.add(this.previewDart);
  }

  update(now: number): void {
    this.board.rotation.y = Math.sin(now * 0.00018) * 0.08;
    this.board.rotation.x = -0.06 + Math.sin(now * 0.00022) * 0.01;

    const kickTarget = this.cameraKick;
    this.camera.position.z = 8.5 - kickTarget;
    this.camera.position.x = Math.sin(now * 0.00012) * 0.06;
    this.camera.lookAt(0, 0.1, 0);
    this.cameraKick *= this.options.reducedMotion ? 0.68 : 0.84;

    for (const flight of this.activeFlights) {
      if (flight.completed) {
        continue;
      }
      const elapsed = now - flight.startedAt;
      const t = Math.min(elapsed / flight.duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const curve = new THREE.QuadraticBezierCurve3(flight.start, flight.control, flight.end);
      const point = curve.getPoint(eased);
      flight.mesh.position.copy(point);
      const tangent = curve.getTangent(eased).normalize();
      const liftDrop = Math.sin(eased * Math.PI) * 0.08;
      const quat = new THREE.Quaternion().setFromUnitVectors(this.dartForward, tangent);
      flight.mesh.quaternion.slerp(quat, 0.42);
      flight.mesh.rotateZ(Math.sin(eased * Math.PI * 2.2) * flight.spin);
      flight.mesh.rotateY(liftDrop);

      if (t >= 1) {
        flight.completed = true;
        this.scene.remove(flight.mesh);
        flight.mesh.position.copy(flight.end);
        flight.mesh.lookAt(flight.end.clone().add(new THREE.Vector3(1, 0, -0.08)));
        this.board.add(flight.mesh);
        this.stuckDarts.push(flight.mesh);
      }
    }

    for (let i = this.impactParticles.children.length - 1; i >= 0; i -= 1) {
      const child = this.impactParticles.children[i] as THREE.Mesh;
      const velocity = child.userData.velocity as THREE.Vector3;
      child.position.add(velocity);
      child.userData.life -= 0.016;
      (child.material as THREE.MeshBasicMaterial).opacity = Math.max(child.userData.life * 1.6, 0);
      if (child.userData.life <= 0) {
        this.impactParticles.remove(child);
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
