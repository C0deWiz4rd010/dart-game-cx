import type { PointMm } from '../../game/rules/board';
import { HoldMachine, type HoldEvent } from '../../game/throw/HoldMachine';
import { KeyboardAim } from '../../game/throw/KeyboardAim';
import type { InputKind } from '../../game/throw/timing';
import { isControl, type KeyRouter } from '../a11y/keys';

export interface ThrowInputPort {
  /** Zielen erlaubt, also kein Menü offen und keine Pause. */
  canAim(): boolean;
  /** Der nächste Dart liegt bereit. */
  canHold(): boolean;
  boardAt(clientX: number, clientY: number): PointMm | null;
  pressToThrow(): boolean;
  /** Jede Berührung und jeder Tastendruck, damit der Ton freigeschaltet werden kann. */
  onGesture(): void;
  onThrow(aim: PointMm, holdMs: number, kind: InputKind): void;
  onAbort(reason: 'early' | 'cancel'): void;
}

const THROW_KEYS = [' ', 'Enter'];

/** Bindet Finger, Maus und Tastatur an dieselbe Wurflogik. */
export class ThrowInput {
  readonly machine = new HoldMachine();
  /** Womit zuletzt gezielt wurde. Danach richten sich die Erklärungen. */
  device: InputKind = window.matchMedia('(hover: hover) and (pointer: fine)').matches ? 'mouse' : 'touch';
  private readonly keyboard = new KeyboardAim(this.machine);
  private pointerId: number | null = null;
  private throwKey: string | null = null;
  /** „Tippen statt Halten“: ausgeholt, ohne dass etwas gedrückt ist. */
  private latched = false;
  private hover: { x: number; y: number } | null = null;

  constructor(
    private readonly stage: HTMLElement,
    keys: KeyRouter,
    private readonly port: ThrowInputPort
  ) {
    stage.addEventListener('contextmenu', (event) => event.preventDefault());
    stage.addEventListener('pointerdown', (event) => this.pointerDown(event));
    stage.addEventListener('pointermove', (event) => this.pointerMove(event));
    stage.addEventListener('pointerup', (event) => this.pointerUp(event));
    stage.addEventListener('pointercancel', (event) => this.pointerLost(event));
    stage.addEventListener('lostpointercapture', (event) => this.pointerLost(event));
    window.addEventListener('blur', () => this.cancel());
    keys.push({ onKeyDown: (event) => this.keyDown(event), onKeyUp: (event) => this.keyUp(event) });
  }

  /** Je Bild. `now` hat dieselbe Zeitbasis wie `event.timeStamp`. */
  frame(now: number, dtMs: number): void {
    if (!this.port.canAim()) return;
    this.keyboard.step(dtMs, now);
    // Beim Tippen statt Halten darf der Finger beliebig ruhen, erst ein Tipp holt aus.
    const restHolds = !(this.port.pressToThrow() && this.machine.kindInUse === 'touch');
    this.machine.tick(now, this.port.canHold() && restHolds);
    // Bewegt sich die Kamera, wandert das Ziel mit dem stillstehenden Mauszeiger mit.
    if (this.hover && this.machine.state === 'idle') {
      const at = this.port.boardAt(this.hover.x, this.hover.y);
      if (at) this.machine.setAim(at);
    }
  }

  /** Bricht Ausholen und Zielen ab, der Dart bleibt in der Hand. `silent` bricht ohne Hinweis ab, wenn schon etwas Wichtigeres auf dem Schirm steht. */
  cancel(silent = false): void {
    const wasHolding = this.machine.state === 'holding';
    this.machine.abort();
    this.keyboard.clear();
    this.pointerId = null;
    this.throwKey = null;
    this.latched = false;
    if (wasHolding && !silent) this.port.onAbort('cancel');
  }

  private pointerDown(event: PointerEvent): void {
    this.port.onGesture();
    if (!this.port.canAim() || event.button !== 0) return;
    if (this.latched) {
      this.latched = false;
      this.finish(this.machine.up(event.timeStamp));
      return;
    }
    if (this.pointerId !== null) {
      // Ein zweiter Finger bricht ab.
      this.cancel();
      return;
    }
    if (this.throwKey) return;
    const mouse = event.pointerType === 'mouse';
    this.device = mouse ? 'mouse' : 'touch';
    this.hover = mouse ? { x: event.clientX, y: event.clientY } : null;
    if (mouse && !this.port.canHold()) return;
    this.pointerId = event.pointerId;
    try {
      this.stage.setPointerCapture(event.pointerId);
    } catch {
      // Der Zeiger ist schon wieder weg, dann endet der Griff über pointerup oder pointercancel.
    }
    const at = mouse ? this.port.boardAt(event.clientX, event.clientY) : null;
    if (at) this.machine.setAim(at);
    this.machine.down({ x: event.clientX, y: event.clientY }, event.timeStamp, mouse ? 'mouse' : 'touch');
  }

  private pointerMove(event: PointerEvent): void {
    const mouse = event.pointerType === 'mouse';
    if (mouse) {
      this.hover = { x: event.clientX, y: event.clientY };
      if (this.pointerId === null) return;
    }
    if (event.pointerId !== this.pointerId || !this.port.canAim()) return;
    const coalesced = event.getCoalescedEvents?.() ?? [];
    for (const sample of coalesced.length ? coalesced : [event]) {
      const at = mouse ? this.port.boardAt(sample.clientX, sample.clientY) : null;
      this.machine.move({ x: sample.clientX, y: sample.clientY }, sample.timeStamp, at);
    }
  }

  private pointerUp(event: PointerEvent): void {
    this.port.onGesture();
    if (event.pointerId !== this.pointerId) return;
    this.pointerId = null;
    if (this.port.pressToThrow() && this.machine.state === 'holding') {
      this.latched = true;
      return;
    }
    if (this.port.pressToThrow() && event.pointerType !== 'mouse') {
      if (this.machine.up(event.timeStamp).type === 'place' && this.port.canHold()) {
        this.machine.latch(event.timeStamp);
        this.latched = true;
      }
      return;
    }
    const at = event.pointerType === 'mouse' ? null : this.port.boardAt(event.clientX, event.clientY);
    this.finish(this.machine.up(event.timeStamp, at));
  }

  private pointerLost(event: PointerEvent): void {
    if (event.pointerId === this.pointerId) this.cancel();
  }

  private keyDown(event: KeyboardEvent): boolean {
    this.port.onGesture();
    if (!this.port.canAim() || isControl(event.target) || event.ctrlKey || event.altKey || event.metaKey) return false;
    if (event.key === 'Escape') {
      if (this.machine.state !== 'holding') return false;
      this.cancel();
      return true;
    }
    if (THROW_KEYS.includes(event.key)) {
      this.device = 'key';
      if (event.repeat) return true;
      if (this.latched) {
        this.latched = false;
        this.finish(this.machine.up(event.timeStamp));
      } else if (this.machine.state === 'idle' && this.port.canHold()) {
        this.throwKey = event.key;
        this.hover = null;
        this.machine.down({ x: 0, y: 0 }, event.timeStamp, 'key');
      }
      return true;
    }
    if (!this.keyboard.keydown(event.key, event.shiftKey, event.repeat, event.timeStamp)) return false;
    this.hover = null;
    this.device = 'key';
    return true;
  }

  private keyUp(event: KeyboardEvent): boolean {
    this.keyboard.keyup(event.key);
    if (event.key !== this.throwKey) return false;
    this.throwKey = null;
    if (this.port.pressToThrow() && this.machine.state === 'holding') this.latched = true;
    else this.finish(this.machine.up(event.timeStamp));
    return true;
  }

  private finish(event: HoldEvent): void {
    if (event.type === 'throw') this.port.onThrow(event.aim, event.holdMs, event.kind);
    else if (event.type === 'abort') this.port.onAbort('early');
  }
}
