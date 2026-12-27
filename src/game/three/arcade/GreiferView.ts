import * as THREE from 'three';
import { BOX, CLAW, type Greifer, type Toy } from '../../arcade/greifer';
import type { Game } from '../../arcade/core';
import { PLUSH, type PlushId } from '../../arcade/plush';
import { loadGltf, loadTexture } from '../assets';
import { blurredHall, cover, fitDevice, softDot, type DeviceView, type Frame } from './stage';

const WAIT_MS = 20000;
/** So viele gleiche Tiere liegen höchstens im Kasten. */
const MOST_ALIKE = 22;
const CORNERS = [-BOX.x - 3.6, BOX.x + 3.6].flatMap((x) => [-15, 77].flatMap((y) => [new THREE.Vector3(x, y, BOX.z + 3)])).concat(new THREE.Vector3(0, 80, BOX.z + 3));

/** Greifautomat „Greif zu!“. Zeigt, was `Greifer` rechnet. */
export class GreiferView implements DeviceView {
  private readonly held: { dispose(): void }[] = [];
  private readonly hall = this.keep(blurredHall());
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
  private readonly heaps = new Map<PlushId, THREE.InstancedMesh>();
  private readonly turns = new Map<number, { q: THREE.Quaternion; x: number; z: number }>();
  private readonly claw = new THREE.Group();
  private readonly prongs: THREE.Object3D[] = [];
  private bridge: THREE.Object3D | null = null;
  private trolley: THREE.Object3D | null = null;
  private rope: THREE.Object3D | null = null;
  private readonly shadow: THREE.Mesh;
  private readonly target: THREE.Mesh;
  private readonly glow: THREE.Mesh;
  private stage: THREE.Mesh | null = null;
  private shown = 0;
  private spin = 0;
  calm = false;

  private constructor() {
    this.scene.background = this.hall;
    const dot = this.keep(softDot());
    const flat = this.keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
    this.shadow = new THREE.Mesh(flat, this.keep(new THREE.MeshBasicMaterial({ map: dot, color: '#08030f', transparent: true, opacity: 0.6, depthWrite: false, depthTest: false })));
    this.shadow.renderOrder = 2;
    // Leuchtring als Zielhilfe: Er zeigt, wo die Spitzen aufsetzen.
    this.target = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, toneMapped: false })));
    this.target.renderOrder = 3;
    this.glow = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(2, 2)), this.keep(new THREE.MeshBasicMaterial({ map: dot, color: '#ffd35a', transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false })));
    this.glow.renderOrder = 4;
    this.glow.visible = false;
    this.scene.add(this.shadow, this.target, this.claw, this.glow);
  }

  private keep<T extends { dispose(): void }>(thing: T): T {
    this.held.push(thing);
    return thing;
  }

  static async load(): Promise<GreiferView | null> {
    const [model, box, toys, chrome] = await Promise.all([
      loadGltf('arcade/greifer.glb', WAIT_MS), loadTexture('arcade/greifer-kasten.webp', { srgb: true, anisotropy: 4, timeoutMs: WAIT_MS }), loadTexture('arcade/greifer-tiere.webp', { srgb: true, timeoutMs: WAIT_MS }), loadTexture('arcade/chrom.webp', { srgb: true, timeoutMs: WAIT_MS })
    ]);
    if (!model || !box || !toys || !chrome) {
      for (const map of [box, toys, chrome]) map?.dispose();
      return null;
    }
    for (const map of [box, toys]) map.flipY = false;
    const view = new GreiferView();
    [box, toys, chrome].forEach((map) => view.keep(map));
    view.build(model.scene, box, toys, chrome);
    return view;
  }

  private build(model: THREE.Object3D, box: THREE.Texture, toys: THREE.Texture, chrome: THREE.Texture): void {
    const looks: Record<string, THREE.Material> = {
      bild: this.keep(new THREE.MeshBasicMaterial({ map: box, toneMapped: false })),
      tiere: this.keep(new THREE.MeshBasicMaterial({ map: toys, toneMapped: false })),
      chrom: this.keep(new THREE.MeshMatcapMaterial({ matcap: chrome, toneMapped: false })),
      glas: this.keep(new THREE.MeshBasicMaterial({ color: '#9fdcff', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
    };
    const shapes = new Map<string, THREE.Mesh>();
    model.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      this.keep(node.geometry as THREE.BufferGeometry);
      node.material = looks[(node.material as THREE.Material).name] ?? looks.bild;
      shapes.set(node.name, node);
    });
    const add = (name: string, to: THREE.Object3D = this.scene): THREE.Object3D => {
      const shape = shapes.get(name);
      const one = shape ? new THREE.Mesh(shape.geometry, shape.material) : new THREE.Group();
      to.add(one);
      return one;
    };
    for (const name of ['kasten', 'rand', 'glas']) add(name).renderOrder = name === 'glas' ? 1 : 0;
    this.bridge = add('bruecke');
    this.trolley = add('katze');
    this.rope = add('seil');
    add('nabe', this.claw);
    for (let i = 0; i < 3; i += 1) {
      const arm = new THREE.Group();
      arm.rotation.y = -((i / 3) * Math.PI * 2 + Math.PI / 2);
      const prong = add('zinke', arm);
      prong.position.x = 2.2;
      this.prongs.push(prong);
      this.claw.add(arm);
    }
    for (const { id } of PLUSH) {
      const shape = shapes.get(id);
      if (!shape) continue;
      const heap = new THREE.InstancedMesh(shape.geometry, shape.material, MOST_ALIKE);
      heap.count = 0;
      heap.frustumCulled = false;
      // Je tiefer im Haufen, desto dunkler. Das gibt dem Berg Tiefe, ohne Schatten zu rechnen.
      this.heaps.set(id, heap);
      this.scene.add(heap);
    }
    this.stage = new THREE.Mesh(new THREE.BufferGeometry(), looks.tiere.clone());
    const front = this.keep(this.stage.material as THREE.MeshBasicMaterial);
    // Nach dem Strahlenkranz gemalt, sonst überstrahlt der das Tier.
    front.transparent = true;
    this.stage.renderOrder = 5;
    this.stage.visible = false;
    this.scene.add(this.stage);
  }

  frame(frame: Frame): void {
    const aspect = (frame.right - frame.left) / Math.max(frame.bottom - frame.top, 1);
    cover(this.hall, frame);
    // Etwas von oben: So sieht man, wie weit hinten der Greifer hängt.
    fitDevice(this.camera, CORNERS, frame, THREE.MathUtils.clamp(20 - (aspect - 0.7) * 4, 14, 22));
  }

  private readonly matrix = new THREE.Matrix4();
  private readonly spot = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);
  private readonly axis = new THREE.Vector3();
  private readonly step = new THREE.Quaternion();
  private readonly shade = new THREE.Color();

  /** Drehung eines Tiers: Was rollt, dreht sich mit. */
  private turnOf(toy: Toy): THREE.Quaternion {
    let turn = this.turns.get(toy.key);
    if (!turn) {
      turn = { q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.28, toy.yaw, toy.tilt, 'YXZ')), x: toy.x, z: toy.z };
      this.turns.set(toy.key, turn);
    }
    const [dx, dz] = [toy.x - turn.x, toy.z - turn.z];
    const way = Math.hypot(dx, dz);
    if (way > 0.01) {
      this.axis.set(dz / way, 0, -dx / way);
      turn.q.premultiply(this.step.setFromAxisAngle(this.axis, Math.min(way / toy.r, 0.3) * 0.5));
      [turn.x, turn.z] = [toy.x, toy.z];
    }
    return turn.q;
  }

  /** Ein neues Spiel hat einen neuen Haufen. */
  begin(): void {
    this.turns.clear();
  }

  update(one: Game, dtMs: number): void {
    const game = one as Greifer;
    const dt = Math.min(dtMs, 60) / 1000;
    const { hub } = game;
    if (this.bridge) this.bridge.position.z = game.z;
    if (this.trolley) this.trolley.position.set(game.x, 0, game.z);
    this.claw.position.set(hub.x, hub.y, hub.z);
    const top = this.spot.set(game.x, BOX.top - 1, game.z);
    const rope = this.axis.set(hub.x, hub.y + 6, hub.z).sub(top);
    if (this.rope) {
      this.rope.position.copy(top);
      this.rope.scale.set(1, rope.length(), 1);
      this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), rope.normalize());
      this.claw.quaternion.copy(this.rope.quaternion);
    }
    // Zu: Die Spitzen treffen sich unter der Nabe. Auf: Sie stehen weit ab.
    const spread = THREE.MathUtils.lerp(0.62, -0.02, game.held ? Math.min(game.shut, 0.6) : game.shut);
    for (const prong of this.prongs) prong.rotation.z = spread;

    const low = game.below + 0.3;
    const isAiming = game.phase === 'fahren' || game.phase === 'senken';
    this.shadow.position.set(hub.x, low, hub.z);
    this.shadow.scale.setScalar(7.5);
    this.shadow.visible = this.target.visible = isAiming;
    this.target.position.set(hub.x, low + 0.1, hub.z);
    this.target.scale.setScalar(CLAW.open);

    for (const heap of this.heaps.values()) heap.count = 0;
    for (const toy of game.toys) {
      const heap = this.heaps.get(toy.id);
      if (!heap || heap.count >= MOST_ALIKE) continue;
      const at = heap.count++;
      heap.setMatrixAt(at, this.matrix.compose(this.spot.set(toy.x, toy.y, toy.z), this.turnOf(toy), this.one));
      const light = toy === game.held ? 1 : THREE.MathUtils.clamp(0.62 + toy.y / 26, 0.7, 1);
      heap.setColorAt(at, this.shade.setRGB(light, light, light));
    }
    for (const heap of this.heaps.values()) {
      heap.instanceMatrix.needsUpdate = true;
      if (heap.instanceColor) heap.instanceColor.needsUpdate = true;
    }
    this.present(game, dt);
  }

  /** Der Gewinn kommt nach vorn, dreht sich und strahlt. */
  private present(game: Greifer, dt: number): void {
    const { stage, glow, camera } = this;
    const prize = game.phase === 'zeigen' ? game.prize : null;
    const heap = prize && this.heaps.get(prize.id);
    if (!stage || !heap) {
      this.shown = 0;
      glow.visible = false;
      if (stage) stage.visible = false;
      return;
    }
    this.shown = Math.min(this.shown + dt * 2.6, 1);
    this.spin += dt * 2.2;
    const grow = this.calm ? 1 : 1 + 2.2 * (this.shown - 1) ** 3 + 1.2 * (this.shown - 1) ** 2;
    stage.geometry = heap.geometry;
    stage.visible = glow.visible = true;
    const ahead = camera.getWorldDirection(this.axis);
    stage.position.set(0, 34, BOX.z + 10).addScaledVector(ahead, 0);
    stage.scale.setScalar(Math.max(grow, 0.01) * 2);
    stage.rotation.set(0.1, this.calm ? -0.3 : Math.sin(this.spin) * 0.8, this.calm ? 0 : Math.sin(this.spin * 1.7) * 0.08);
    glow.position.copy(stage.position).addScaledVector(ahead, 9);
    glow.quaternion.copy(camera.quaternion);
    glow.scale.setScalar(30 * grow);
  }

  render(renderer: THREE.WebGLRenderer): void {
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    for (const thing of this.held) thing.dispose();
    for (const heap of this.heaps.values()) heap.dispose();
  }
}
