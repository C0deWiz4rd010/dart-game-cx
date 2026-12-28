/** Alle Automatenspiele rechnen in festen Schritten. So spielt es sich auf jedem Gerät gleich schnell, und ein Testspieler kommt zum selben Ergebnis. */
export const STEP_S = 1 / 60;

export type MachineId = 'weltraum' | 'keksklau' | 'faust' | 'block' | 'flipper' | 'greifer' | 'rennen' | 'hockey' | 'ping';

/** Was gerade gedrückt ist. `point` ist die Stelle auf dem Bildschirm in Spielpunkten, solange dort ein Finger liegt. */
export interface Pad {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
  a: boolean;
  b: boolean;
  point: { x: number; y: number } | null;
  /** Die zweite Person an Geräten für zwei. */
  second?: Pick<Pad, 'x' | 'y' | 'point'>;
  /** Der Automat spielt im Stand allein. */
  demo?: true;
}
export const IDLE: Pad = { x: 0, y: 0, a: false, b: false, point: null };

export type Cue = 'start' | 'shot' | 'boom' | 'bigBoom' | 'hurt' | 'pick' | 'bonus' | 'level' | 'step' | 'turn' | 'drop' | 'line' | 'punch' | 'block' | 'warn' | 'over';

/** Ein laufendes Spiel. Regeln und Zeichnung sind getrennt, darum kennt es weder Bildschirm noch Ton. */
export interface Run {
  readonly score: number;
  /** Leben, Versuche oder Kraft für die Anzeige, `null` wenn es das hier nicht gibt. */
  readonly lives: number | null;
  readonly level: number;
  readonly over: boolean;
  step(pad: Pad): void;
  /** Klänge seit dem letzten Abholen. */
  takeCues(): Cue[];
}

/** Gemeinsames Gerüst: Punkte, Leben, Klänge und der erste Druck auf einen Knopf. */
export abstract class Game implements Run {
  score = 0;
  lives: number | null = 3;
  level = 1;
  over = false;
  /** Zwei Leute an einem Gerät. */
  readonly forTwo: boolean = false;
  /** Schritte seit dem Start. */
  time = 0;
  private cues: Cue[] = [];
  private was: Pad = IDLE;
  /** Nur in dem Schritt wahr, in dem der Knopf heruntergeht. */
  protected tap = { a: false, b: false, x: 0 as Pad['x'], y: 0 as Pad['y'] };

  step(pad: Pad): void {
    if (this.over) return;
    const { was } = this;
    this.tap = { a: pad.a && !was.a, b: pad.b && !was.b, x: pad.x !== was.x ? pad.x : 0, y: pad.y !== was.y ? pad.y : 0 };
    this.was = pad;
    this.time += 1;
    this.tick(pad);
  }

  protected abstract tick(pad: Pad): void;

  protected cue(id: Cue): void {
    if (!this.cues.includes(id)) this.cues.push(id);
  }

  takeCues(): Cue[] {
    const { cues } = this;
    this.cues = [];
    return cues;
  }

  protected end(): void {
    this.over = true;
    this.cue('over');
  }
}

export const clamp = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);
