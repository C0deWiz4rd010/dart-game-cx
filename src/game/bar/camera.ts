import type { Vec3 } from '../throw/flightPath';
import type { Spot } from './floor';
import { angleTo } from './Walker';

/** Über die Schulter oder durch die eigenen Augen. */
export type ViewKind = 'shoulder' | 'eyes';

/** Darin bleibt die Kamera: vor Wänden, Theke, Deckenbalken und Hängelampen. */
const BOX = { minX: -4.12, maxX: 4.12, minY: 0.4, maxY: 2.58, minZ: 0.18, maxZ: 4.66 };
const PITCH = { min: -0.85, max: 0.42, start: -0.2 };
const DISTANCE = 2.15;
const TALK_YAW = 0.36;
/** So weit steht die Kamera neben der Figur. Auf schmalen Bildschirmen weniger, sonst rutscht sie aus dem Bild. */
const SHOULDER = { wide: 0.5, tall: 0.26 };
/** Näher dran füllt die Figur das Bild, dann verschwindet sie. */
const HIDE_AT = 0.95;
/** Nach dem Ziehen gehört der Blick so lange dem Spieler. */
const HANDS_OFF_MS = 1400;
/** Rückt die Wand heran, muss die Kamera sofort weichen. Zurück darf sie sich Zeit lassen. */
const EASE_OUT = 3;

export interface Eye {
  eye: Vec3;
  target: Vec3;
  /** Die eigene Figur ist zu sehen. */
  showsSelf: boolean;
}

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

/** Senkrechter Bildwinkel in Grad. Im Hochformat größer, sonst sähe man seitlich fast nichts. */
export const fovOf = (aspect: number): number => clamp(50 + (1.2 - aspect) * 22, 46, 68);

/** Wie weit es von `from` in Richtung `dir` bis zur nächsten Wand ist. `from` liegt im Raum. */
const reach = (from: Vec3, dir: Vec3): number => {
  const along = (at: number, step: number, min: number, max: number): number => (step > 1e-6 ? (max - at) / step : step < -1e-6 ? (min - at) / step : Infinity);
  return Math.max(Math.min(along(from.x, dir.x, BOX.minX, BOX.maxX), along(from.y, dir.y, BOX.minY, BOX.maxY), along(from.z, dir.z, BOX.minZ, BOX.maxZ)), 0);
};

/** Kamera hinter der Figur. `yaw` zählt wie die Blickrichtung der Figur: 0 schaut zur Theke. */
export class FollowCamera {
  kind: ViewKind = 'shoulder';
  /** Im Gespräch steht die Kamera weiter seitlich, sonst verdeckt der eigene Kopf das Gesicht gegenüber. */
  talking = false;
  pitch = PITCH.start;
  private distance = DISTANCE;
  private quietMs = HANDS_OFF_MS;

  constructor(public yaw: number) {}

  /** Wechselt die Ansicht. Im Gespräch bleibt das Gesicht gegenüber im Bild. */
  toggle(): ViewKind {
    this.yaw = angleTo(0, this.yaw - this.aside);
    this.kind = this.kind === 'eyes' ? 'shoulder' : 'eyes';
    this.yaw = angleTo(0, this.yaw + this.aside);
    return this.kind;
  }

  /** So weit schaut die Kamera an der eigenen Figur vorbei. */
  private get aside(): number {
    return this.talking && this.kind === 'shoulder' ? TALK_YAW : 0;
  }

  /** Der Spieler dreht den Blick, Winkel im Bogenmaß. */
  turn(yaw: number, pitch: number): void {
    this.yaw = angleTo(0, this.yaw + yaw);
    this.pitch = clamp(this.pitch + pitch, PITCH.min, PITCH.max);
    this.quietMs = 0;
  }

  /** Nach einem Tipp darf sich die Kamera wieder selbst ausrichten. */
  release(): void {
    this.quietMs = HANDS_OFF_MS;
  }

  /** Sofort hinter die Figur, ohne Fahrt. */
  snap(heading: number): void {
    this.yaw = heading + this.aside;
    this.pitch = PITCH.start;
    this.distance = DISTANCE;
  }

  /** Dreht sich langsam hinter die gehende Figur. Kommt sie auf die Kamera zu, bleibt der Blick stehen. */
  follow(dtMs: number, heading: number, going: boolean): void {
    this.quietMs += dtMs;
    if (!going || this.quietMs < HANDS_OFF_MS) return;
    const off = angleTo(this.yaw, heading + this.aside);
    if (this.kind === 'shoulder' && Math.abs(off) > 2.7) return;
    const rate = this.kind === 'eyes' ? 4.5 : 2.4;
    this.yaw = angleTo(0, this.yaw + off * (1 - Math.exp((-rate * dtMs) / 1000)));
    this.pitch += (PITCH.start - this.pitch) * (1 - Math.exp((-0.8 * dtMs) / 1000));
  }

  place(at: Spot, headY: number, aspect: number, dtMs: number): Eye {
    const dir = { x: Math.sin(this.yaw) * Math.cos(this.pitch), y: Math.sin(this.pitch), z: Math.cos(this.yaw) * Math.cos(this.pitch) };
    const ahead = (from: Vec3): Vec3 => ({ x: from.x + dir.x, y: from.y + dir.y, z: from.z + dir.z });
    if (this.kind === 'eyes') {
      const eye = { x: at.x, y: headY + 0.02, z: at.z };
      return { eye, target: ahead(eye), showsSelf: false };
    }
    const right = { x: -Math.cos(this.yaw), z: Math.sin(this.yaw) };
    const side = reach({ x: at.x, y: 1, z: at.z }, { x: right.x, y: 0, z: right.z });
    const shoulder = Math.min(aspect < 1 ? SHOULDER.tall : SHOULDER.wide, side);
    const pivot = { x: at.x + right.x * shoulder, y: headY + 0.06, z: at.z + right.z * shoulder };
    const free = Math.min(reach(pivot, { x: -dir.x, y: -dir.y, z: -dir.z }), DISTANCE);
    this.distance = free < this.distance ? free : this.distance + (free - this.distance) * (1 - Math.exp((-EASE_OUT * dtMs) / 1000));
    const eye = { x: pivot.x - dir.x * this.distance, y: pivot.y - dir.y * this.distance, z: pivot.z - dir.z * this.distance };
    return { eye, target: ahead(eye), showsSelf: Math.hypot(eye.x - at.x, eye.z - at.z) > HIDE_AT };
  }
}
