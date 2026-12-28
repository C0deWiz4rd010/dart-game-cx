import type { Vec3 } from '../throw/flightPath';
import type { Solid } from './decor';
import type { Spot } from './floor';
import { angleTo } from './Walker';

/** Wo die Kamera hindarf: ein Quader und die Körper darin, um die sie herummuss. */
export interface ViewSpace {
  box: Solid;
  solids: readonly Solid[];
}

/** Vor Wänden, Theke, Deckenbalken und Hängelampen. */
const BOX = { minX: -4.12, maxX: 4.12, minY: 0.4, maxY: 2.58, minZ: 0.18, maxZ: 4.66 };
/** Musikbox, Lampe über dem Stammtisch und Tischplatten samt Gläsern, mit etwas Luft. Hocker und Bank erreicht die Kamera nicht. */
const SOLID: readonly Solid[] = [
  { minX: 1.62, maxX: 2.68, minY: 0, maxY: 1.52, minZ: -0.1, maxZ: 0.62 },
  { minX: -4.5, maxX: -3.83, minY: 0, maxY: 1.09, minZ: 1.62, maxZ: 2.98 },
  { minX: -3.45, maxX: -2.95, minY: 2.02, maxY: 3, minZ: 0.73, maxZ: 1.23 },
  { minX: -3.58, maxX: -2.82, minY: 0.6, maxY: 1, minZ: 0.6, maxZ: 1.36 },
  { minX: -3.17, maxX: -2.33, minY: 0.95, maxY: 1.4, minZ: 3.13, maxZ: 3.97 },
  { minX: 2.33, maxX: 3.17, minY: 0.95, maxY: 1.4, minZ: 3.13, maxZ: 3.97 }
];
export const PUB_VIEW: ViewSpace = { box: BOX, solids: SOLID };
const PITCH = { min: -0.85, max: 0.42, start: -0.2 };
const DISTANCE = 2.15;
/** Mit dem Mausrad von den eigenen Augen bis weit hinter die Figur. */
const ZOOM = { min: 0.05, max: 3.2 };
/** Weiter hinten als üblich stehen Hocker im Weg, darüber ist Platz. */
const FAR_MIN_Y = 0.85;
const TALK_YAW = 0.36;
/** So weit steht die Kamera neben der Figur. Auf schmalen Bildschirmen weniger, sonst rutscht sie aus dem Bild. */
const SHOULDER = { wide: 0.5, tall: 0.26 };
const SHOULDER_STEPS = 16;
/** Ein freier Meter hinter der Kamera zählt so viel wie dieser Anteil an Schulterbreite. */
const SHOULDER_WORTH = 0.6;
/** Näher dran füllt die Figur das Bild, dann verschwindet sie. */
const HIDE_AT = 0.95;
/** Nach dem Ziehen gehört der Blick so lange dem Spieler. */
const HANDS_OFF_MS = 1400;
/** Rückt die Wand heran, muss die Kamera sofort weichen. Zurück darf sie sich Zeit lassen. */
const EASE_OUT = 3;
const EASE_SIDE = 5;
/** Der Blick läuft dem Finger um Hundertstel nach. Das glättet Ruckler und lässt ihn weich ausrollen. */
const EASE_LOOK = 24;
const EASE_CENTER = 7;
const EASE_ZOOM = 12;

/** Ein Zug über die ganze Bühne dreht um so viel, Bogenmaß. Hoch und runter braucht es weniger. */
const TURN_PER_WIDTH = 2.3;
const PITCH_SHARE = 0.7;
const WIDEST_PX = 620;

/** Wie der Spieler sich umsehen möchte. Fehlt etwas, gilt: Der Blick geht dorthin, wohin man zieht. */
export interface LookTaste {
  flipX?: boolean;
  flipY?: boolean;
  lookSpeed?: number;
}

/** Zug in Bildpunkten (nach rechts und nach unten positiv) als Drehung der Kamera. */
export const turnOf = (by: { x: number; y: number }, width: number, { flipX, flipY, lookSpeed = 1 }: LookTaste): { yaw: number; pitch: number } => {
  const k = (TURN_PER_WIDTH * lookSpeed) / Math.min(width, WIDEST_PX);
  // Der Winkel wächst nach links.
  return { yaw: by.x * k * (flipX ? 1 : -1), pitch: by.y * k * PITCH_SHARE * (flipY ? 1 : -1) };
};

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
export const reach = (from: Vec3, dir: Vec3, { box: room, solids }: ViewSpace): number => {
  const along = (at: number, step: number, min: number, max: number): number => (step > 1e-6 ? (max - at) / step : step < -1e-6 ? (min - at) / step : Infinity);
  const solid = solids.map((box) => {
    let [enter, leave] = [-Infinity, Infinity];
    for (const [at, step, min, max] of [[from.x, dir.x, box.minX, box.maxX], [from.y, dir.y, box.minY, box.maxY], [from.z, dir.z, box.minZ, box.maxZ]]) {
      if (Math.abs(step) < 1e-6) {
        if (at < min || at > max) return Infinity;
        continue;
      }
      const [a, b] = [(min - at) / step, (max - at) / step];
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    return enter < leave && leave > 0 ? Math.max(enter, 0) : Infinity;
  });
  return Math.max(Math.min(...solid, along(from.x, dir.x, room.minX, room.maxX), along(from.y, dir.y, room.minY, room.maxY), along(from.z, dir.z, room.minZ, room.maxZ)), 0);
};

/** Kamera hinter der Figur. `yaw` zählt wie die Blickrichtung der Figur: 0 schaut zur Theke. */
export class FollowCamera {
  /** Im Gespräch steht die Kamera weiter seitlich, sonst verdeckt der eigene Kopf das Gesicht gegenüber. */
  talking = false;
  pitch = PITCH.start;
  private space = PUB_VIEW;
  private farSpace: ViewSpace = { ...PUB_VIEW, box: { ...PUB_VIEW.box, minY: FAR_MIN_Y } };
  /** So weit weg möchte der Spieler die Kamera haben. */
  private wish = DISTANCE;
  /** So weit ist der Zoom schon. */
  private range = DISTANCE;
  /** Drehung, die noch aussteht. */
  private rest = { yaw: 0, pitch: 0, ease: EASE_LOOK };
  private distance = DISTANCE;
  private shoulder: number | null = null;
  private quietMs = HANDS_OFF_MS;

  constructor(public yaw: number) {}

  /** In welchem Raum man ist und was außer den festen Möbeln noch darin steht. */
  furnish({ box, solids }: ViewSpace, extra: readonly Solid[]): void {
    this.space = { box, solids: [...solids, ...extra] };
    this.farSpace = { ...this.space, box: { ...box, minY: Math.max(box.minY, FAR_MIN_Y) } };
  }

  /** So weit schaut die Kamera an der eigenen Figur vorbei. */
  private get aside(): number {
    return this.talking ? TALK_YAW : 0;
  }

  /** Der Spieler dreht den Blick, Winkel im Bogenmaß. */
  turn(yaw: number, pitch: number): void {
    this.yaw = angleTo(0, this.yaw + yaw);
    this.pitch = clamp(this.pitch + pitch, PITCH.min, PITCH.max);
    this.quietMs = 0;
  }

  /** Wie `turn`, aber weich verteilt auf die nächsten Bilder. */
  drag(yaw: number, pitch: number): void {
    const { rest } = this;
    if (rest.ease !== EASE_LOOK) this.rest = { yaw: 0, pitch: 0, ease: EASE_LOOK };
    this.rest.yaw += yaw;
    // Über den Anschlag hinaus sammelt sich nichts an, sonst klebte der Blick dort fest.
    this.rest.pitch = clamp(this.pitch + this.rest.pitch + pitch, PITCH.min, PITCH.max) - this.pitch;
    this.quietMs = 0;
  }

  /** Zurück hinter die Figur, im üblichen Abstand. */
  center(heading: number): void {
    this.wish = DISTANCE;
    this.rest = { yaw: angleTo(this.yaw, heading + this.aside), pitch: PITCH.start - this.pitch, ease: EASE_CENTER };
  }

  /** Ein Bild weiter mit dem, was von `drag` und `center` noch aussteht. */
  glide(dtMs: number, calm: boolean): void {
    const { yaw, pitch, ease } = this.rest;
    if (yaw === 0 && pitch === 0) return;
    const share = calm || Math.hypot(yaw, pitch) < 1e-4 ? 1 : 1 - Math.exp((-ease * dtMs) / 1000);
    this.turn(yaw * share, pitch * share);
    this.rest = { yaw: yaw * (1 - share), pitch: pitch * (1 - share), ease };
  }

  private before: number | null = null;

  /** Mit den eigenen Augen, etwa aus dem Fenster oder hinunter zum Kater. Danach gilt wieder der alte Abstand. */
  peek(on: boolean, pitch = 0.02): void {
    if (on === (this.before !== null)) return;
    if (on) this.before = this.wish;
    this.wish = on ? ZOOM.min : this.before ?? DISTANCE;
    if (!on) this.before = null;
    if (on) this.rest = { yaw: this.rest.yaw, pitch: pitch - this.pitch, ease: EASE_CENTER };
  }

  /** Kamera heran oder weg, `by` ist der Faktor. */
  zoom(by: number): void {
    // Unter dieser Nähe füllt die Figur nur das Bild, also gleich bis zu den Augen.
    const next = this.wish * by;
    this.wish = by < 1 && next < HIDE_AT ? ZOOM.min : by > 1 && this.wish < HIDE_AT ? HIDE_AT + 0.15 : Math.min(next, ZOOM.max);
  }

  /** Nach einem Tipp darf sich die Kamera wieder selbst ausrichten. */
  release(): void {
    this.quietMs = HANDS_OFF_MS;
  }

  /** Sofort hinter die Figur, ohne Fahrt. */
  snap(heading: number): void {
    this.yaw = heading + this.aside;
    this.pitch = PITCH.start;
    this.distance = this.range = this.wish;
    this.rest = { yaw: 0, pitch: 0, ease: EASE_LOOK };
    this.shoulder = null;
  }

  /** Dreht sich langsam hinter die gehende Figur. Kommt sie auf die Kamera zu, bleibt der Blick stehen. */
  follow(dtMs: number, heading: number, going: boolean): void {
    this.quietMs += dtMs;
    if (!going || this.quietMs < HANDS_OFF_MS) return;
    const off = angleTo(this.yaw, heading + this.aside);
    if (Math.abs(off) > 2.7) return;
    this.yaw = angleTo(0, this.yaw + off * (1 - Math.exp((-2.4 * dtMs) / 1000)));
    this.pitch += (PITCH.start - this.pitch) * (1 - Math.exp((-0.8 * dtMs) / 1000));
  }

  place(at: Spot, headY: number, aspect: number, dtMs: number): Eye {
    const dir = { x: Math.sin(this.yaw) * Math.cos(this.pitch), y: Math.sin(this.pitch), z: Math.cos(this.yaw) * Math.cos(this.pitch) };
    const ahead = (from: Vec3): Vec3 => ({ x: from.x + dir.x, y: from.y + dir.y, z: from.z + dir.z });
    const right = { x: -Math.cos(this.yaw), z: Math.sin(this.yaw) };
    const y = headY + 0.06;
    this.range += (this.wish - this.range) * (1 - Math.exp((-EASE_ZOOM * dtMs) / 1000));
    if (Math.abs(this.wish - this.range) < 0.002) this.range = this.wish;
    const { range } = this;
    const back = { x: -dir.x, y: -dir.y, z: -dir.z };
    const side = reach({ x: at.x, y, z: at.z }, { x: right.x, y: 0, z: right.z }, this.space);
    const pivotAt = (shoulder: number): Vec3 => ({ x: at.x + right.x * shoulder, y, z: at.z + right.z * shoulder });
    const freeAt = (shoulder: number): number => {
      const from = pivotAt(shoulder);
      const near = Math.min(reach(from, back, this.space), range, DISTANCE);
      // Erst jenseits des üblichen Abstands zählt die höhere Grenze, sonst spränge die Kamera beim Herauszoomen heran.
      return range > DISTANCE ? Math.max(near, Math.min(reach(from, back, this.farSpace), range)) : near;
    };
    // Dicht an einer Wand rückt die Kamera näher hinter die Figur, sonst hätte sie dort gar keinen Platz.
    const most = Math.min((aspect < 1 ? SHOULDER.tall : SHOULDER.wide) * Math.min(range, 1), side);
    let best = 0;
    for (let i = 1, top = freeAt(0); i <= SHOULDER_STEPS; i += 1) {
      const shoulder = (most * i) / SHOULDER_STEPS;
      const worth = freeAt(shoulder) + shoulder * SHOULDER_WORTH;
      if (worth > top) [best, top] = [shoulder, worth];
    }
    const now = this.shoulder ?? best;
    this.shoulder = Math.min(now + (best - now) * (1 - Math.exp((-EASE_SIDE * dtMs) / 1000)), most);
    // Während die Schulter nachrückt, darf der Weg nach hinten nicht kurz zuschnappen.
    if (freeAt(this.shoulder) < freeAt(best) - 0.05) this.shoulder = best;
    const pivot = pivotAt(this.shoulder);
    const free = freeAt(this.shoulder);
    this.distance = free < this.distance ? free : this.distance + (free - this.distance) * (1 - Math.exp((-EASE_OUT * dtMs) / 1000));
    const eye = { x: pivot.x - dir.x * this.distance, y: pivot.y - dir.y * this.distance, z: pivot.z - dir.z * this.distance };
    return { eye, target: ahead(eye), showsSelf: Math.hypot(eye.x - at.x, eye.z - at.z) > HIDE_AT };
  }
}
