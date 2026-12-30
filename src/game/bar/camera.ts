import type { Vec3 } from '../throw/flightPath';
import type { Solid } from './decor';
import { follow as chase, smooth, type Spring } from '../systems/spring';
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
/** Rückt etwas heran, weicht die Kamera zügig. Zurück darf sie sich Zeit lassen. */
const EASE_IN = 12;
const EASE_OUT = 5;
const EASE_SIDE = 7;
/** Die Kamera läuft der Figur kaum merklich nach. Das schluckt jeden kleinen Stoß an Hockern und Kanten. */
const EASE_ANCHOR = 22;
/** So weit schaut sie nach links und rechts voraus, ob gleich ein Möbel in den Weg kommt, und so früh weicht sie aus: Bogenmaß und Meter je Bogenmaß. */
const WATCH = { steps: 12, step: 0.03, slope: 5.2 };
/** Vor einer Wand wird sie schon auf diesem Stück langsamer, in Metern. */
const WALL_SOFT = 0.5;
/** Streift der Blick eine Seitenwand, rutscht die Kamera so weit daran entlang, bevor sie näher heranrückt. */
const WALL_SLIDE = 0.4;
/** Wer weiter als das auf einmal versetzt wurde, bekommt einen Schnitt statt einer Fahrt. */
const CUT = { m: 0.6, yaw: 0.6 };
/** Drehung hinter die gehende Figur: Tempo je Bogenmaß Abstand, höchstes Tempo und wie weich sie anläuft. */
const FOLLOW = { pull: 2.4, most: 2.2, ease: 7 };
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

/** Das Kleinere von beiden, aber ohne Knick. */
const softMin = (a: number, b: number, soft: number): number => {
  const h = Math.max(soft - Math.abs(a - b), 0) / soft;
  return Math.min(a, b) - (h * h * soft) / 4;
};

/** In den Grenzen, zum Rand hin immer langsamer statt mit einem Anschlag. */
const within = (value: number, min: number, max: number, soft: number): number => Math.max(-softMin(-softMin(value, max, soft), -min, soft), min);

/** Möbel an der Wand reichen für die Kamera in die Wand hinein. Sonst käme sie beim Entlangrutschen dahinter heraus. */
const toTheWall = (box: Solid, solids: readonly Solid[]): Solid[] =>
  solids.map((solid) => ({
    ...solid,
    minX: solid.minX < box.minX + 0.3 ? box.minX - 2 : solid.minX,
    maxX: solid.maxX > box.maxX - 0.3 ? box.maxX + 2 : solid.maxX,
    minZ: solid.minZ < box.minZ + 0.3 ? box.minZ - 2 : solid.minZ,
    maxZ: solid.maxZ > box.maxZ - 0.3 ? box.maxZ + 2 : solid.maxZ
  }));

const isInside = ({ x, y, z }: Vec3, { solids }: ViewSpace): boolean => solids.some((box) => x > box.minX && x < box.maxX && y > box.minY && y < box.maxY && z > box.minZ && z < box.maxZ);

/** Wie weit es bis zur Wand ist. Dreht man sich, ändert sich das nur stetig. */
const toWall = (from: Vec3, dir: Vec3, { box }: ViewSpace, slide = 0): number => {
  const along = (at: number, step: number, min: number, max: number): number => (step > 1e-6 ? (max - at) / step : step < -1e-6 ? (min - at) / step : Infinity);
  return Math.max(Math.min(along(from.x, dir.x, box.minX - slide, box.maxX + slide), along(from.y, dir.y, box.minY, box.maxY), along(from.z, dir.z, box.minZ - slide, box.maxZ + slide)), 0);
};

/** Wie weit es bis zum nächsten Möbel ist. Steckt der Anfang in einem, zählt es nicht. */
const toSolid = (from: Vec3, dir: Vec3, { solids }: ViewSpace): number => {
  let near = Infinity;
  for (const box of solids) {
    let enter = -Infinity;
    let leave = Infinity;
    for (let axis = 0; axis < 3; axis += 1) {
      const at = axis === 0 ? from.x : axis === 1 ? from.y : from.z;
      const step = axis === 0 ? dir.x : axis === 1 ? dir.y : dir.z;
      const min = axis === 0 ? box.minX : axis === 1 ? box.minY : box.minZ;
      const max = axis === 0 ? box.maxX : axis === 1 ? box.maxY : box.maxZ;
      if (Math.abs(step) < 1e-6) {
        if (at < min || at > max) enter = Infinity;
        continue;
      }
      const a = (min - at) / step;
      const b = (max - at) / step;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter < leave && enter > 0 && enter < near) near = enter;
  }
  return near;
};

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
  private space: ViewSpace = { box: PUB_VIEW.box, solids: toTheWall(PUB_VIEW.box, PUB_VIEW.solids) };
  private farSpace: ViewSpace = { ...PUB_VIEW, box: { ...PUB_VIEW.box, minY: FAR_MIN_Y } };
  /** So weit weg möchte der Spieler die Kamera haben. */
  private wish = DISTANCE;
  /** So weit ist der Zoom schon. */
  private range = DISTANCE;
  /** Drehung, die noch aussteht. */
  private rest = { yaw: 0, pitch: 0, ease: EASE_LOOK };
  private distance: Spring = { at: DISTANCE, speed: 0 };
  private shoulder: Spring = { at: 0, speed: 0 };
  /** Dem folgt die Kamera, dicht hinter der Figur. `null` heißt: beim nächsten Bild sofort an ihren Platz. */
  private anchor: Spot | null = null;
  private lastYaw = 0;
  /** Drehung hinter die Figur in Bogenmaß/s. */
  private swing = 0;
  private quietMs = HANDS_OFF_MS;

  constructor(public yaw: number) {}

  /** In welchem Raum man ist und was außer den festen Möbeln noch darin steht. */
  furnish({ box, solids }: ViewSpace, extra: readonly Solid[]): void {
    this.space = { box, solids: toTheWall(box, [...solids, ...extra]) };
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

  /** Schwenkt weich zu dem, worum es gerade geht. Der gewählte Abstand bleibt. */
  aim(heading: number): void {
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
    this.rest = { yaw: this.rest.yaw, pitch: (on ? pitch : PITCH.start) - this.pitch, ease: EASE_CENTER };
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
    this.range = this.wish;
    this.rest = { yaw: 0, pitch: 0, ease: EASE_LOOK };
    this.anchor = null;
    this.swing = 0;
  }

  /** Dreht sich langsam hinter die gehende Figur, mit weichem Anlauf und Auslauf. Kommt sie auf die Kamera zu, bleibt der Blick stehen. */
  follow(dtMs: number, heading: number, going: boolean): void {
    this.quietMs += dtMs;
    const free = this.quietMs >= HANDS_OFF_MS;
    const off = angleTo(this.yaw, heading + this.aside);
    const pull = going && free ? clamp(off * FOLLOW.pull, -FOLLOW.most, FOLLOW.most) * (1 - smooth(Math.abs(off), 2.4, 2.9)) : 0;
    if (!free) this.swing = 0;
    const share = 1 - Math.exp((-FOLLOW.ease * dtMs) / 1000);
    this.swing += (pull - this.swing) * share;
    if (Math.abs(this.swing) < 1e-5) this.swing = 0;
    this.yaw = angleTo(0, this.yaw + (this.swing * dtMs) / 1000);
    if (going && free) this.pitch += (PITCH.start - this.pitch) * (1 - Math.exp((-0.8 * dtMs) / 1000));
  }

  place(at: Spot, headY: number, aspect: number, dtMs: number): Eye {
    const last = this.anchor;
    const isCut = last === null || Math.hypot(at.x - last.x, at.z - last.z) > CUT.m || Math.abs(angleTo(this.lastYaw, this.yaw)) > CUT.yaw;
    this.lastYaw = this.yaw;
    const lag = isCut || !last ? 0 : Math.exp((-EASE_ANCHOR * dtMs) / 1000);
    const foot = { x: at.x + ((last?.x ?? at.x) - at.x) * lag, z: at.z + ((last?.z ?? at.z) - at.z) * lag };
    this.anchor = foot;
    this.range += (this.wish - this.range) * (1 - Math.exp((-EASE_ZOOM * dtMs) / 1000));
    if (Math.abs(this.wish - this.range) < 0.002) this.range = this.wish;
    const { range } = this;
    const y = headY + 0.06;
    const [flat, up] = [Math.cos(this.pitch), Math.sin(this.pitch)];
    const right = { x: -Math.cos(this.yaw), z: Math.sin(this.yaw) };
    const pivotAt = (shoulder: number): Vec3 => ({ x: foot.x + right.x * shoulder, y, z: foot.z + right.z * shoulder });
    const backAt = (yaw: number): Vec3 => ({ x: -Math.sin(yaw) * flat, y: -up, z: -Math.cos(yaw) * flat });
    const back = backAt(this.yaw);
    const wallAt = (from: Vec3): number => {
      const cut = (space: ViewSpace, most: number): number => softMin(toWall(from, back, space, WALL_SLIDE), most, Math.min(WALL_SOFT, most));
      const near = cut(this.space, Math.min(range, DISTANCE));
      // Erst jenseits des üblichen Abstands zählt die höhere Grenze, sonst spränge die Kamera beim Herauszoomen heran.
      return range > DISTANCE ? Math.max(near, cut(this.farSpace, range)) : near;
    };
    /** Bis zum nächsten Möbel hinter der Kamera. Was erst seitlich steht, zählt schon ein wenig mit, darum springt nichts. */
    const clearAt = (from: Vec3): number => {
      let near = toSolid(from, back, this.space);
      for (let i = 1; i <= WATCH.steps; i += 1) {
        const turn = i * WATCH.step;
        const more = turn * WATCH.slope;
        if (more >= Math.min(near, range)) break;
        near = Math.min(near, toSolid(from, backAt(this.yaw + turn), this.space) + more, toSolid(from, backAt(this.yaw - turn), this.space) + more);
      }
      return near;
    };
    // Dicht an einer Wand rückt die Kamera näher hinter die Figur, sonst hätte sie dort gar keinen Platz.
    const side = toWall({ x: foot.x, y, z: foot.z }, { x: right.x, y: 0, z: right.z }, this.space);
    const most = Math.min((aspect < 1 ? SHOULDER.tall : SHOULDER.wide) * Math.min(range, 1), side);
    let best = 0;
    let goal = 0;
    for (let i = 0, top = -Infinity; i <= SHOULDER_STEPS; i += 1) {
      const shoulder = (most * i) / SHOULDER_STEPS;
      const from = pivotAt(shoulder);
      if (i > 0 && isInside(from, this.space)) break;
      const free = Math.min(wallAt(from), clearAt(from));
      const worth = free + shoulder * SHOULDER_WORTH;
      if (worth > top + 1e-9) [best, top, goal] = [shoulder, worth, free];
    }
    if (isCut) this.shoulder = { at: best, speed: 0 };
    const shoulder = clamp(chase(this.shoulder, best, EASE_SIDE, dtMs), 0, most);
    const pivot = pivotAt(shoulder);
    if (isCut) this.distance = { at: goal, speed: 0 };
    const distance = Math.max(chase(this.distance, goal, goal < this.distance.at ? EASE_IN : EASE_OUT, dtMs), 0);
    // Durch die Wand geht es nie, auch wenn die Kamera noch unterwegs ist.
    const { box } = this.space;
    const low = distance > DISTANCE ? this.farSpace.box.minY : box.minY;
    const eye = {
      x: within(pivot.x + back.x * distance, box.minX, box.maxX, WALL_SOFT),
      y: within(pivot.y + back.y * distance, Math.min(low, y), box.maxY, 0.2),
      z: within(pivot.z + back.z * distance, box.minZ, box.maxZ, WALL_SOFT)
    };
    return { eye, target: { x: eye.x - back.x, y: eye.y - back.y, z: eye.z - back.z }, showsSelf: Math.hypot(eye.x - at.x, eye.z - at.z) > HIDE_AT };
  }
}
