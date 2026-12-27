import * as THREE from 'three';
import type { Game } from '../../arcade/core';
import type { Flipper } from '../../arcade/flipper';
import { ARC, BALL_R, BUMPERS, FLIPPER, GATES, HOLE, LAMPS, LANE, LEFT, RIGHT, SPINNER, TARGETS, TOP, type LampId } from '../../arcade/flipperTable';
import { loadGltf, loadTexture } from '../assets';
import { blurredHall, cover, fitDevice, softDot, type DeviceView, type Frame } from './stage';

const WAIT_MS = 20000;
const FRONT = -13;
const MOST_BALLS = 4;
const LAMP_IDS = Object.keys(LAMPS) as LampId[];
const LAMP_TINT: Record<LampId, string> = {
  k: '#ff4f9e', o: '#ffb52a', m: '#35d6ff', e: '#38dca0', t: '#a56bff', tor0: '#ffd23d', tor1: '#ffd23d', tor2: '#ffd23d', orbit: '#35d6ff', rampe: '#ff4f9e', basis: '#38dca0',
  kapitel1: '#ffb52a', kapitel2: '#b9b9ff', kapitel3: '#ff4f9e', kapitel4: '#35d6ff', kapitel5: '#ffd23d', retter: '#ffb52a', extra: '#38dca0', jackpot: '#ff4f9e'
};
const CAP_TINT = ['#ff6fb0', '#ffc95a', '#5fdcff'] as const;
const SPARKS = 48;

/** Punkt auf dem Tisch. Im Raum zeigt die Schräge nach hinten. */
const put = (x: number, y: number, h: number): THREE.Vector3 => new THREE.Vector3(x, h, -y);

const CORNERS = [LEFT - 2.6, RIGHT + 2.6].flatMap((x) => [put(x, FRONT, -1), put(x, FRONT, 6.5), put(x, TOP + 2.6, 0), put(x, TOP + 2.6, 6.5)]);

/** Der Flippertisch. Er zeigt nur, was `Flipper` rechnet. */
export class FlipperView implements DeviceView {
  private readonly held: { dispose(): void }[] = [];
  private readonly hall = this.keep(blurredHall());
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 1, 1000);
  private readonly table = new THREE.Group();
  private readonly fingers: THREE.Object3D[] = [];
  private readonly targets: THREE.Object3D[] = [];
  private readonly rings: THREE.Object3D[] = [];
  private readonly balls: THREE.Object3D[] = [];
  private readonly shadows: THREE.Object3D[] = [];
  private caps: THREE.InstancedMesh | null = null;
  private readonly glow: THREE.InstancedMesh;
  private readonly sparks: THREE.InstancedMesh;
  private readonly sparkle = Array.from({ length: SPARKS }, () => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, tint: new THREE.Color() }));
  private spinner: THREE.Object3D | null = null;
  private plunger: THREE.Object3D | null = null;
  private gate: THREE.Object3D | null = null;
  private shake = 0;
  private side = 1;
  private readonly lit = LAMP_IDS.map(() => 0);
  calm = false;

  private constructor() {
    this.scene.background = this.hall;
    this.scene.add(this.table);
    const dot = this.keep(softDot());
    const flat = this.keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
    const light = this.keep(new THREE.MeshBasicMaterial({ map: dot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    // Lampen, dazu je ein Hof um Schlagtürme, Mondbasis und Schleudern
    this.glow = new THREE.InstancedMesh(flat, light, LAMP_IDS.length + BUMPERS.length + 3);
    this.glow.frustumCulled = false;
    this.sparks = new THREE.InstancedMesh(flat, light, SPARKS);
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = 3;
    const shade = this.keep(new THREE.MeshBasicMaterial({ map: dot, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false }));
    for (let i = 0; i < MOST_BALLS; i += 1) {
      const shadow = new THREE.Mesh(flat, shade);
      shadow.visible = false;
      this.shadows.push(shadow);
    }
    this.table.add(this.glow, this.sparks, ...this.shadows);
  }

  private keep<T extends { dispose(): void }>(thing: T): T {
    this.held.push(thing);
    return thing;
  }

  static async load(): Promise<FlipperView | null> {
    const [model, parts, field, chrome] = await Promise.all([
      loadGltf('arcade/flipper.glb', WAIT_MS), loadTexture('arcade/flipper-teile.webp', { srgb: true, timeoutMs: WAIT_MS }), loadTexture('arcade/flipper-feld.webp', { srgb: true, anisotropy: 8, timeoutMs: WAIT_MS }), loadTexture('arcade/chrom.webp', { srgb: true, timeoutMs: WAIT_MS })
    ]);
    if (!model || !parts || !field || !chrome) {
      for (const map of [parts, field, chrome]) map?.dispose();
      return null;
    }
    const view = new FlipperView();
    for (const map of [parts, field]) map.flipY = false;
    view.build(model.scene, parts, field, chrome);
    return view;
  }

  private build(model: THREE.Object3D, parts: THREE.Texture, field: THREE.Texture, chrome: THREE.Texture): void {
    [parts, field, chrome].forEach((map) => this.keep(map));
    const looks: Record<string, THREE.Material> = {
      feld: this.keep(new THREE.MeshBasicMaterial({ map: field, toneMapped: false })),
      bild: this.keep(new THREE.MeshBasicMaterial({ map: parts, toneMapped: false })),
      chrom: this.keep(new THREE.MeshMatcapMaterial({ matcap: chrome, toneMapped: false }))
    };
    const shapes = new Map<string, THREE.Mesh>();
    model.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      this.keep(node.geometry as THREE.BufferGeometry);
      node.material = looks[(node.material as THREE.Material).name] ?? looks.bild;
      shapes.set(node.name, node);
    });
    const copy = (name: string): THREE.Object3D => {
      const shape = shapes.get(name);
      return shape ? new THREE.Mesh(shape.geometry, shape.material) : new THREE.Group();
    };
    const place = (name: string, x: number, y: number, h: number, turn = 0): THREE.Object3D => {
      const one = copy(name);
      one.position.copy(put(x, y, h));
      one.rotation.y = turn;
      this.table.add(one);
      return one;
    };
    for (const name of ['feld', 'teile', 'draht']) place(name, 0, 0, 0);
    this.fingers.push(place('finger', -FLIPPER.x, FLIPPER.y, 0), place('finger', FLIPPER.x, FLIPPER.y, 0));
    for (const { x, y, side } of TARGETS) this.targets.push(place('ziel', x, y, 0, side < 0 ? 0 : Math.PI));
    for (const { x, y } of BUMPERS) this.rings.push(place('ring', x, y, 2.3));
    this.spinner = place('drehtor', SPINNER[0], SPINNER[1], 2.2);
    this.plunger = place('abzug', LANE.x, LANE.rest - BALL_R - 0.8, 1.4);
    this.gate = place('klappe', 0, 0, 0);
    const cap = shapes.get('kappe');
    if (cap) {
      this.caps = new THREE.InstancedMesh(cap.geometry, cap.material, BUMPERS.length);
      this.caps.frustumCulled = false;
      this.table.add(this.caps);
    }
    for (let i = 0; i < MOST_BALLS; i += 1) {
      const ball = place('kugel', 0, 0, 0);
      ball.visible = false;
      this.balls.push(ball);
    }
  }

  frame(frame: Frame): void {
    const aspect = (frame.right - frame.left) / Math.max(frame.bottom - frame.top, 1);
    // Hochkant blickt man steil hinunter, quer flacher. So wird der Tisch in beiden Fällen groß.
    cover(this.hall, frame);
    fitDevice(this.camera, CORNERS, frame, THREE.MathUtils.clamp(74 - (aspect - 0.45) * 42, 40, 72));
  }

  /** Funkenregen, etwa beim Jackpot. */
  burst(x: number, y: number, count: number, tint: string): void {
    if (this.calm) return;
    for (const spark of this.sparkle) {
      if (count <= 0) return;
      if (spark.life > 0) continue;
      count -= 1;
      const [turn, speed] = [Math.random() * Math.PI * 2, 14 + Math.random() * 34];
      spark.at.copy(put(x, y, 3.4));
      spark.v.set(Math.cos(turn) * speed, 12 + Math.random() * 26, Math.sin(turn) * speed);
      spark.life = 0.5 + Math.random() * 0.5;
      spark.tint.set(tint);
    }
  }

  nudge(x: number): void {
    this.shake = 1;
    this.side = x || 1;
  }

  update(one: Game, dtMs: number, ahead: number): void {
    const game = one as Flipper;
    const dt = Math.min(dtMs, 60) / 1000;
    game.fingers.forEach(({ angle, side }, i) => {
      const finger = this.fingers[i];
      if (finger) finger.rotation.y = side < 0 ? angle : Math.PI - angle;
    });
    this.targets.forEach((target, i) => {
      const { x, side } = TARGETS[i];
      target.position.x = x + side * 0.55 * Math.exp(-game.knocked[i] / 5);
    });
    this.rings.forEach((ring, i) => void (ring.position.y = 2.3 - 1.5 * Math.exp(-(((game.bumped[i] - 2) / 3) ** 2))));
    if (this.spinner) this.spinner.rotation.x = game.spinner;
    if (this.plunger) this.plunger.position.z = -(LANE.rest - BALL_R - 0.8 - game.pull * 6);
    if (this.gate) this.gate.position.y = game.balls.some(({ x, y, vy }) => x > 23 && y > 76 && y < 86 && vy > 0) ? 2.6 : 0;
    this.balls.forEach((ball, i) => this.roll(ball, this.shadows[i], game.balls[i], ahead, dt));
    this.lights(game, dt);
    this.fly(dt);
    this.shake = Math.max(this.shake - dt * 5, 0);
    this.table.position.x = this.calm ? 0 : this.side * 1.1 * Math.sin(this.shake * Math.PI) * this.shake;
    this.table.position.z = this.calm ? 0 : -0.7 * Math.sin(this.shake * Math.PI);
  }

  private readonly turn = new THREE.Quaternion();
  private readonly axis = new THREE.Vector3();

  private roll(ball: THREE.Object3D, shadow: THREE.Object3D, from: Flipper['balls'][number] | undefined, ahead: number, dt: number): void {
    ball.visible = shadow.visible = from !== undefined;
    if (!from) return;
    const on = from.on === 'feld' ? ahead : 0;
    const [x, y] = [from.x + from.vx * on, from.y + from.vy * on];
    ball.position.copy(put(x, y, from.h + BALL_R));
    const speed = Math.hypot(from.vx, from.vy);
    if (speed > 1) {
      this.axis.set(-from.vy / speed, 0, -from.vx / speed).normalize();
      ball.quaternion.premultiply(this.turn.setFromAxisAngle(this.axis, (speed * dt) / BALL_R));
    }
    shadow.position.copy(put(x + 0.4 + from.h * 0.25, y - 0.5 - from.h * 0.2, 0.06));
    shadow.scale.setScalar(BALL_R * (1.35 + from.h * 0.1));
  }

  private readonly matrix = new THREE.Matrix4();
  private readonly colour = new THREE.Color();

  private lights(game: Flipper, dt: number): void {
    const { glow, matrix, colour, lit } = this;
    const lamp = (at: number, x: number, y: number, h: number, r: number, tint: string, power: number): void => {
      matrix.makeScale(r, 1, r).setPosition(put(x, y, h));
      glow.setMatrixAt(at, matrix);
      glow.setColorAt(at, colour.set(tint).multiplyScalar(power));
    };
    LAMP_IDS.forEach((id, i) => {
      // Glühlampen gehen weich an und aus.
      lit[i] += (game.lamp(id) - lit[i]) * Math.min(dt * 16, 1);
      const [x, y] = LAMPS[id];
      lamp(i, x, y, 0.08, id.length === 1 || id.startsWith('kapitel') ? 3.3 : 2.9, LAMP_TINT[id], lit[i] * 0.85);
    });
    let at = LAMP_IDS.length;
    BUMPERS.forEach(({ x, y }, i) => {
      const flash = Math.exp(-game.bumped[i] / 9);
      lamp(at++, x, y, 0.1, 6.4 + flash * 3.5, CAP_TINT[i], 0.32 + flash * 1.1);
      if (!this.caps) return;
      const s = 1 + flash * 0.06;
      this.caps.setMatrixAt(i, matrix.makeScale(s, 1, s).setPosition(put(x, y, 3.3)));
      this.caps.setColorAt(i, colour.set(CAP_TINT[i]).multiplyScalar(game.isTilted ? 0.35 : 0.95 + flash * 1.1));
    });
    const inside = game.balls.some(({ on }) => on === 'loch');
    lamp(at++, HOLE.x, HOLE.y, 0.12, inside ? 7 : 4.4, '#38dca0', inside ? 1.2 : game.isReady ? 0.7 : 0.3);
    for (const side of [0, 1]) lamp(at++, side ? 13.2 : -13.2, 26, 0.12, 7, '#ff4f9e', Math.exp(-game.slung[side] / 7) * 1.2);
    glow.instanceMatrix.needsUpdate = true;
    if (glow.instanceColor) glow.instanceColor.needsUpdate = true;
    if (this.caps) {
      this.caps.instanceMatrix.needsUpdate = true;
      if (this.caps.instanceColor) this.caps.instanceColor.needsUpdate = true;
    }
  }

  private fly(dt: number): void {
    const { sparks, matrix, colour } = this;
    this.sparkle.forEach((spark, i) => {
      if (spark.life > 0) {
        spark.life -= dt;
        spark.v.y -= 70 * dt;
        spark.at.addScaledVector(spark.v, dt);
        if (spark.at.y < 0.3) spark.v.y = Math.abs(spark.v.y) * 0.4;
      }
      const size = spark.life > 0 ? 0.55 * Math.min(spark.life * 3, 1) : 0;
      sparks.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(spark.at));
      sparks.setColorAt(i, colour.copy(spark.tint).multiplyScalar(1.6));
    });
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  }

  render(renderer: THREE.WebGLRenderer): void {
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    for (const thing of this.held) thing.dispose();
    this.glow.dispose();
    this.sparks.dispose();
    this.caps?.dispose();
  }
}

/** Wo über dem Tisch gerade etwas passiert ist, für die Funken. */
export const SPOTS = { komet: [0, 45], orbit: [ARC.x, TOP - 6], ramp: [-17.3, 32], hole: [HOLE.x, HOLE.y], gates: [GATES[1][0], GATES[1][1]] } as const;
