import type { Vec3 } from '../throw/flightPath';

/** Das rechte Kneipenfenster, Maße wie in `room.py`: Mitte der Scheiben und halbe Größe samt etwas Rahmen. */
export const GLASS = { x: 4.334, y: 1.9, z: 2.3, halfW: 0.76, halfH: 0.6 };
/** Mitte der linken unteren Scheibe. Dorthin geht der Hauch. */
export const BREATH_AT = { y: 1.63, z: 1.95 };
/** So nah kommt man der Scheibe beim Hauchen, und so lange bleibt man dort. */
const CLOSE_M = 0.8;
const CLOSE_MS = 4200;
const EYE_Y = 1.74;
/** Weiter weg stünden Tische im Blick. */
const FARTHEST_M = 2.9;
const EASE = 5;

export interface Shot {
  eye: Vec3;
  target: Vec3;
}

/** So weit muss das Auge weg, damit das ganze Fenster in den freien Teil des Bilds passt. `tan` gehört zum halben senkrechten Bildwinkel. */
export const windowDistance = (tan: number, aspect: number, free: { w: number; h: number }): number =>
  Math.min(Math.max(GLASS.halfW / (tan * aspect * free.w), GLASS.halfH / (tan * free.h), CLOSE_M + 0.2), FARTHEST_M);

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const between = (a: Vec3, b: Vec3, k: number): Vec3 => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k) });
const soft = (k: number): number => k * k * (3 - 2 * k);

/** Der Blick aus dem Fenster: erst das ganze Fenster, beim Hauchen nah an die Scheibe und wieder zurück. */
export class WindowGaze {
  private isOn = false;
  private closeMs = 0;
  private near = 0;
  /** 0 ist die gewohnte Kamera, 1 der Blick aus dem Fenster. */
  amount = 0;

  look(on: boolean): void {
    this.isOn = on;
    if (!on) this.closeMs = 0;
  }

  lean(): void {
    this.closeMs = CLOSE_MS;
  }

  step(dtMs: number, calm: boolean): void {
    this.closeMs = Math.max(this.closeMs - dtMs, 0);
    const share = calm ? 1 : 1 - Math.exp((-EASE * dtMs) / 1000);
    const toward = (at: number, goal: number): number => (Math.abs(goal - at) < 0.002 ? goal : mix(at, goal, share));
    this.amount = toward(this.amount, this.isOn ? 1 : 0);
    this.near = toward(this.near, this.isOn && this.closeMs > 0 ? 1 : 0);
  }

  blend(from: Shot, distance: number): Shot {
    if (this.amount === 0) return from;
    const k = soft(this.near);
    const eye = { x: GLASS.x - mix(distance, CLOSE_M, k), y: mix(EYE_Y, BREATH_AT.y + 0.05, k), z: mix(GLASS.z, BREATH_AT.z, k) };
    const at = { x: GLASS.x, y: mix(GLASS.y, BREATH_AT.y, k), z: mix(GLASS.z, BREATH_AT.z, k) };
    const far = Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
    const target = between(eye, at, 1 / far);
    const all = soft(this.amount);
    return { eye: between(from.eye, eye, all), target: between(from.target, target, all) };
  }
}
