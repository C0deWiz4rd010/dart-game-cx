import * as THREE from 'three';
import { ATLAS_CELLS, LOOKS, type Look } from './faceAtlas';
import { EXPRESSIONS, type Expression } from './types';

const BLINK_MS = 120;
const DEG = Math.PI / 180;
const NO_BLINK: ReadonlySet<Expression> = new Set<Expression>(['shocked', 'wink', 'relief', 'squint', 'blink']);
/** Wie weit sich Augen aus der Mitte drehen dürfen. */
const EYE_YAW = 24 * DEG;
const EYE_PITCH = 15 * DEG;

type Side = 'R' | 'L';
interface EyeBones {
  eye: THREE.Object3D;
  lidUp: THREE.Object3D;
  lidLow: THREE.Object3D;
  brow: THREE.Object3D;
  browRest: THREE.Vector3;
}
interface EyeState {
  open: number;
  low: number;
  lift: number;
  tilt: number;
}

/**
 * Mimik: bewegt Augen, Lider und Brauen und wählt den gezeichneten Mund.
 * Blinzeln und kleine Blicksprünge sind reine Zierde mit eigenem Zufall und berühren keine Würfe.
 */
export class FaceController {
  private base: Expression = 'neutral';
  private held: Expression | null = null;
  private holdMs = 0;
  private blinkMs = 0;
  private nextBlinkMs: number;
  private talkMs = 0;
  private dartMs = 0;
  private readonly drift = { x: 0, y: 0 };
  private readonly gaze = { yaw: 0, pitch: 0 };
  private readonly eyes = new Map<Side, EyeBones>();
  private readonly state: Record<Side, EyeState> = { R: stateOf(LOOKS.neutral, 'R'), L: stateOf(LOOKS.neutral, 'L') };

  constructor(root: THREE.Object3D, private readonly cell: { value: THREE.Vector2 }, private readonly random: () => number = Math.random) {
    for (const side of ['R', 'L'] as const) {
      const [eye, lidUp, lidLow, brow] = ['eye', 'lidUp', 'lidLow', 'brow'].map((name) => root.getObjectByName(`${name}_${side}`));
      if (eye && lidUp && lidLow && brow) this.eyes.set(side, { eye, lidUp, lidLow, brow, browRest: brow.position.clone() });
    }
    this.nextBlinkMs = 1500 + random() * 2500;
    this.update(0);
  }

  get current(): Expression {
    return this.held ?? this.base;
  }

  /** Ohne `holdMs` bleibt der Ausdruck, mit kehrt er danach zum vorigen zurück. */
  set(expression: Expression, holdMs = 0): void {
    if (holdMs > 0) {
      this.held = expression;
      this.holdMs = holdMs;
    } else {
      this.base = expression;
      this.held = null;
    }
  }

  /** Bewegt den Mund, solange eine Sprechblase steht. */
  talk(ms: number): void {
    this.talkMs = ms;
  }

  /** Rest der Blickrichtung, den der Kopf nicht schafft, im Kopf gemessen. */
  look(yaw: number, pitch: number): void {
    this.gaze.yaw = THREE.MathUtils.clamp(yaw, -EYE_YAW, EYE_YAW);
    this.gaze.pitch = THREE.MathUtils.clamp(pitch, -EYE_PITCH, EYE_PITCH);
  }

  update(dtMs: number): void {
    if (this.held && (this.holdMs -= dtMs) <= 0) this.held = null;
    this.talkMs = Math.max(this.talkMs - dtMs, 0);
    this.nextBlinkMs -= dtMs;
    if (this.nextBlinkMs <= 0) {
      this.blinkMs = BLINK_MS;
      this.nextBlinkMs = 2500 + this.random() * 3500;
    }
    this.blinkMs = Math.max(this.blinkMs - dtMs, 0);
    this.dartMs -= dtMs;
    if (this.dartMs <= 0) {
      this.dartMs = 700 + this.random() * 2200;
      this.drift.x = (this.random() - 0.5) * 9 * DEG;
      this.drift.y = (this.random() - 0.5) * 5 * DEG;
    }

    const shown = this.current;
    const blinking = this.blinkMs > 0 && !NO_BLINK.has(shown);
    const look = LOOKS[shown];
    const k = dtMs === 0 ? 1 : 1 - Math.exp(-dtMs / 55);
    for (const [side, bones] of this.eyes) {
      const want = stateOf(look, side);
      const s = this.state[side];
      // Blinzeln ist schneller als jeder andere Übergang.
      s.open += ((blinking ? 0 : want.open) - s.open) * (blinking ? Math.min(k * 2, 1) : k);
      s.low += (want.low - s.low) * k;
      s.lift += (want.lift - s.lift) * k;
      s.tilt += (want.tilt - s.tilt) * k;
      const pitch = this.gaze.pitch + this.drift.y - (look.pupil?.y ?? 0) * 12 * DEG;
      bones.eye.rotation.set(pitch, this.gaze.yaw + this.drift.x + (look.pupil?.x ?? 0) * 14 * DEG, 0);
      // Das Oberlid folgt dem Blick ein Stück, wie bei echten Augen.
      bones.lidUp.rotation.x = (12 - 62 * s.open) * DEG + pitch * 0.4 * s.open;
      bones.lidLow.rotation.x = (12 + 30 * Math.min(s.open, 1) * (1 - 1.3 * s.low)) * DEG;
      bones.brow.position.set(bones.browRest.x, bones.browRest.y + s.lift * 0.001, bones.browRest.z);
      bones.brow.rotation.z = (side === 'R' ? -1 : 1) * s.tilt * 0.62;
    }
    const drawn = this.eyes.size === 0 && blinking ? 'blink' : this.talkMs > 0 ? (Math.floor(this.talkMs / 110) % 3 === 0 ? 'talkB' : 'talkA') : shown;
    const index = EXPRESSIONS.indexOf(drawn);
    this.cell.value.set((index % ATLAS_CELLS) / ATLAS_CELLS, Math.floor(index / ATLAS_CELLS) / ATLAS_CELLS);
  }
}

const stateOf = (look: Look, side: Side): EyeState => {
  const eye = side === 'R' ? look.left : look.right;
  const [lift, tilt] = side === 'L' && look.browRight ? look.browRight : look.brow;
  return { open: eye.open, low: eye.low ?? 0, lift, tilt };
};
