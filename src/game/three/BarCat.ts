import * as THREE from 'three';
import { CAT_SPOTS, PET_M, nextNap, type CatPlan } from '../bar/cat';
import { clearance, type FloorPlan, type Spot } from '../bar/floor';
import { Walker, angleTo, headingTo } from '../bar/Walker';
import { loadGltf, loadTexture } from './assets';
import { CAT_POSES, CatRig, mixPose, type CatPose, type CatPoseId } from './CatRig';

const BODY_M = 0.13;
/** Etwas größer als in echt, sonst ginge er neben den großen Köpfen unter. */
const SCALE = 1.18;
const TEMPO = 0.42;
/** Weg je Doppelschritt, passend zu `STRIDE_M` in `CatRig`. */
const CYCLE_M = 0.2 * SCALE;
const JUMP_MS = 620;
const STRETCH_MS = 1700;
const PET_MS = 2600;
/** Kommt einem jemand so nah vor die Pfoten, macht er Platz. */
const SHY_M = 0.34;
/** Auf dem Tresen reicht man über die Hocker hinweg. */
const HIGH_PET_M = 1.12;
const HEARTS = 5;

type Phase = { t: 'nap'; ms: number } | { t: 'streckt'; ms: number } | { t: 'geht' } | { t: 'springt'; ms: number; from: THREE.Vector3; to: THREE.Vector3; up: boolean };

/** Kater Triple: schläft, putzt sich, zieht um und lässt sich streicheln. */
export class BarCat {
  readonly group = new THREE.Group();
  /** Schnurren und ein Maunzen, wenn er aufsteht. */
  onSound: (id: 'purr' | 'meow') => void = () => undefined;
  private rig: CatRig | null = null;
  private mesh: THREE.SkinnedMesh | null = null;
  private map: THREE.Texture | null = null;
  private readonly body = new THREE.Group();
  private readonly hearts: THREE.Points;
  private walker: Walker | null = null;
  private plan: CatPlan;
  private phase: Phase = { t: 'nap', ms: 0 };
  private pose: CatPose = CAT_POSES.schlaeft;
  private ms = 0;
  private step = 0;
  private gait = 0;
  private wash = 0;
  private petMs = 0;
  private yaw = 0;
  private visit = 0;

  constructor(private readonly shadow: THREE.Object3D, private readonly random: () => number = Math.random) {
    this.plan = nextNap('boden', random);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(HEARTS * 3), 3));
    this.hearts = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.09, transparent: true, depthWrite: false, toneMapped: false }));
    this.hearts.frustumCulled = false;
    this.hearts.visible = false;
    this.body.scale.setScalar(SCALE);
    this.group.add(this.body, this.shadow, this.hearts);
    this.group.visible = false;
  }

  /** Setzt ihn an einen seiner Plätze. Das Modell kommt nach, sobald es geladen ist. */
  async show(plan: FloorPlan): Promise<void> {
    const visit = (this.visit += 1);
    this.plan = nextNap(null, this.random);
    this.phase = { t: 'nap', ms: this.plan.ms * this.random() };
    this.pose = CAT_POSES[this.napPose];
    this.walker = new Walker(plan, this.plan.spot.hop, this.plan.spot.heading, BODY_M);
    this.walker.tempo = TEMPO;
    const { x, y, z, heading } = this.plan.spot;
    this.body.position.set(x, y, z);
    this.body.rotation.set(0, heading, 0);
    if (!this.mesh) {
      const [gltf, map] = await Promise.all([loadGltf('characters/kater.glb', 12_000), loadTexture('characters/kater-fell.webp', { srgb: true, timeoutMs: 12_000 })]);
      const mesh = gltf?.scene.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh | undefined;
      if (visit !== this.visit || !gltf || !mesh || !map) {
        mesh?.geometry.dispose();
        return map?.dispose();
      }
      map.flipY = false;
      map.needsUpdate = true;
      (mesh.material as THREE.Material).dispose();
      mesh.material = new THREE.MeshLambertMaterial({ map });
      mesh.frustumCulled = false;
      [this.mesh, this.map] = [mesh, map];
      this.body.add(gltf.scene);
      this.rig = new CatRig(gltf.scene);
      (this.hearts.material as THREE.PointsMaterial).map ??= heart();
    }
    this.group.visible = true;
  }

  clear(): void {
    this.visit += 1;
    this.group.visible = false;
    this.mesh?.geometry.dispose();
    this.mesh?.skeleton.dispose();
    (this.mesh?.material as THREE.Material | undefined)?.dispose();
    this.map?.dispose();
    this.body.clear();
    [this.mesh, this.map, this.rig] = [null, null, null];
    this.petMs = 0;
  }

  get at(): THREE.Vector3 {
    return this.body.position;
  }

  get isPetted(): boolean {
    return this.petMs > 0;
  }

  get isHere(): boolean {
    return this.group.visible;
  }

  /** Woran man ihn antippt. */
  get middle(): { x: number; y: number; z: number } {
    const { x, y, z } = this.at;
    return { x, y: y + 0.18, z };
  }

  private get isHigh(): boolean {
    return this.at.y > 0.3;
  }

  private get napPose(): CatPoseId {
    const { doing } = this.plan;
    return doing === 'putzt' ? 'sitzt' : doing;
  }

  /** Kommt man von hier an ihn heran? Im Sprung lässt er sich nicht anfassen. */
  near(player: Spot): boolean {
    return this.isHere && this.petMs <= 0 && this.phase.t !== 'springt' && Math.hypot(player.x - this.at.x, player.z - this.at.z) <= (this.isHigh ? HIGH_PET_M : PET_M);
  }

  /** Einmal streicheln. Wer gerade unterwegs war, bleibt dafür stehen. */
  pet(): void {
    this.petMs = PET_MS;
    if (this.phase.t === 'geht') this.walker?.stop();
    else if (this.phase.t === 'nap') this.phase.ms = Math.max(this.phase.ms, PET_MS + 6000);
    this.onSound('purr');
  }

  update(dtMs: number, player: Spot, plan: FloorPlan, calm: boolean): void {
    const { rig, walker } = this;
    if (!this.isHere || !rig || !walker) return;
    this.ms += dtMs;
    this.petMs = Math.max(this.petMs - dtMs, 0);
    const wanted = this.live(dtMs, player, plan, walker, calm);
    const ease = calm ? 1 : 1 - Math.exp(-dtMs / 210);
    this.pose = mixPose(this.pose, wanted, ease);
    const moving = this.phase.t === 'geht' && walker.gait === 'walk';
    this.gait = THREE.MathUtils.lerp(this.gait, moving ? 1 : 0, ease);
    this.step += (walker.speed * (moving ? 1 : 0) * dtMs) / 1000 / CYCLE_M;
    const isWashing = this.phase.t === 'nap' && this.plan.doing === 'putzt' && this.petMs === 0 && !calm && this.ms % 9000 < 5200;
    this.wash = THREE.MathUtils.lerp(this.wash, isWashing ? 1 : 0, ease);
    // Wer nah kommt, wird angeschaut, soweit der Hals reicht.
    const to = Math.hypot(player.x - this.at.x, player.z - this.at.z);
    const off = angleTo(this.body.rotation.y, headingTo(this.at, player));
    const looks = this.pose.eyes > 0.3 && to < 2.4 && Math.abs(off) < 2 && this.wash < 0.3;
    this.yaw = THREE.MathUtils.lerp(this.yaw, looks ? THREE.MathUtils.clamp(off, -1.1, 1.1) : 0, ease * 0.6);
    const pitch = looks ? -0.34 * Math.min(Math.abs(this.yaw) + 0.5, 1) * (this.isHigh ? 0.4 : 1) : 0;
    rig.apply(this.pose, { step: this.step, gait: this.gait, ms: this.ms, yaw: this.yaw, pitch, wash: this.wash, purr: this.petMs > 0 && !calm ? Math.min(this.petMs / 500, 1) : 0, calm });
    this.shadow.position.set(this.at.x, (this.phase.t === 'springt' ? 0 : this.at.y) + 0.007, this.at.z);
    this.float(calm);
  }

  /** Was er gerade tut, und welche Haltung dazu gehört. */
  private live(dtMs: number, player: Spot, plan: FloorPlan, walker: Walker, calm: boolean): CatPose {
    const { phase } = this;
    const crowded = !this.isHigh && this.petMs === 0 && Math.hypot(player.x - this.at.x, player.z - this.at.z) < SHY_M;
    if (phase.t === 'nap') {
      phase.ms -= dtMs;
      if ((phase.ms <= 0 || crowded) && this.petMs === 0 && !calm) {
        this.plan = nextNap(this.plan.spot.id, this.random, ({ hop }) => clearance(plan, hop, BODY_M) > 0 && Math.hypot(hop.x - player.x, hop.z - player.z) > 0.7);
        if (this.pose.eyes < 0.3) this.onSound('meow');
        this.phase = { t: 'streckt', ms: crowded ? 200 : STRETCH_MS };
      }
      const pose = CAT_POSES[this.napPose];
      if (this.petMs === 0) return pose;
      // Im Liegen schmiegt er nur den Kopf an.
      return { ...pose, eyes: 0.1, tilt: 20, head: pose.head - 14, tail: pose.tail };
    }
    if (phase.t === 'streckt') {
      phase.ms -= dtMs;
      if (phase.ms <= 0) this.setOff(walker, plan);
      return CAT_POSES.streckt;
    }
    if (phase.t === 'springt') return this.jump(phase, dtMs, walker);
    walker.setPlan(plan);
    if (this.petMs > 0) {
      if (walker.goal) walker.stop();
      return CAT_POSES.schmust;
    }
    if (!walker.goal && !walker.isBusy) {
      const { spot } = this.plan;
      const there = Math.hypot(walker.at.x - spot.hop.x, walker.at.z - spot.hop.z) < 0.25;
      if (there && spot.y > 0) this.leap(new THREE.Vector3(spot.x, spot.y, spot.z), true);
      else if (there) this.phase = { t: 'nap', ms: this.plan.ms };
      else if (walker.goTo(spot.hop, spot.y > 0 ? spot : spot.heading) === null || !walker.reaches(spot.hop)) {
        // Der Weg ist verstellt, dann eben hier.
        this.plan = { spot: { ...CAT_SPOTS[2], x: walker.at.x, z: walker.at.z, hop: walker.at, heading: walker.heading }, doing: 'sitzt', ms: 12000 };
        walker.stop();
        this.phase = { t: 'nap', ms: 12000 };
      }
    }
    walker.step(dtMs);
    this.at.set(walker.at.x, 0, walker.at.z);
    this.body.rotation.y = walker.heading;
    return CAT_POSES.steht;
  }

  /** Vom Platz herunter oder gleich los. */
  private setOff(walker: Walker, plan: FloorPlan): void {
    walker.setPlan(plan);
    if (!this.isHigh) return void (this.phase = { t: 'geht' });
    const down = CAT_SPOTS.reduce((a, b) => (Math.hypot(b.x - this.at.x, b.z - this.at.z) < Math.hypot(a.x - this.at.x, a.z - this.at.z) ? b : a)).hop;
    this.leap(new THREE.Vector3(down.x, 0, down.z), false);
  }

  private leap(to: THREE.Vector3, up: boolean): void {
    this.phase = { t: 'springt', ms: 0, from: this.at.clone(), to, up };
  }

  private jump(phase: Phase & { t: 'springt' }, dtMs: number, walker: Walker): CatPose {
    phase.ms += dtMs;
    // Erst dreht und duckt er sich, dann fliegt er.
    const t = THREE.MathUtils.clamp((phase.ms - 320) / JUMP_MS, 0, 1);
    const { from, to, up } = phase;
    this.body.rotation.y += angleTo(this.body.rotation.y, headingTo(from, to)) * Math.min(dtMs / 90, 1);
    const flat = up ? t : t * t * (3 - 2 * t);
    this.at.lerpVectors(from, to, flat);
    // Der Bogen führt über die Kante, nicht hindurch.
    const peak = Math.max(from.y, to.y) + 0.16;
    this.at.y = (1 - t) * (1 - t) * from.y + 2 * t * (1 - t) * (2 * peak - (from.y + to.y) / 2) + t * t * to.y;
    if (t === 1) {
      this.at.copy(to);
      if (up) this.phase = { t: 'nap', ms: this.plan.ms };
      else {
        walker.place(to, this.body.rotation.y);
        this.phase = { t: 'geht' };
      }
      if (up) this.body.rotation.y = this.plan.spot.heading;
      return CAT_POSES.duckt;
    }
    return t === 0 ? CAT_POSES.duckt : { ...CAT_POSES.streckt, hips: up ? -46 * (1 - t) : 38 * t - 8, neck: -8, head: 0, tail: 14, eyes: 1, leg: [-0.08, 0, 0.02] };
  }

  /** Herzen steigen auf, solange er schnurrt. */
  private float(calm: boolean): void {
    this.hearts.visible = this.petMs > 0;
    if (!this.hearts.visible) return;
    const spot = this.hearts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const t = calm ? 0.4 : 1 - this.petMs / PET_MS;
    for (let i = 0; i < HEARTS; i += 1) {
      const rise = Math.max(t * 1.5 - i * 0.1, 0);
      const { x, y, z } = this.at;
      spot.setXYZ(i, x + Math.sin(i * 2.4 + rise * 4) * 0.13, rise === 0 ? -9 : y + 0.42 + rise * 0.42, z + Math.cos(i * 2.4) * 0.12);
    }
    spot.needsUpdate = true;
    (this.hearts.material as THREE.PointsMaterial).opacity = Math.min(this.petMs / 700, 1);
  }
}

const heart = (): THREE.Texture => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#ff5f7a';
  g.strokeStyle = '#7c1730';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(32, 56);
  g.bezierCurveTo(-8, 28, 12, 0, 32, 18);
  g.bezierCurveTo(52, 0, 72, 28, 32, 56);
  g.fill();
  g.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
};
