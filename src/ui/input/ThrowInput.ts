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
  onThrow(aim: PointMm, holdMs: number, kind: InputKind, from: PointMm): void;
  /** Es läuft gerade etwas, das sich vorspulen lässt. */
  canSkip(): boolean;
  onSkip(): void;
  /** Taste S: Punkte der Aufnahme sichern. */
  onBank(): void;
  onSpark(): void;
  /** Taste zum Luftholen, gedrückt oder losgelassen. */
  onBreath(down: boolean): void;
  onHelper(): void;
  onAbort(reason: 'early' | 'cancel'): void;
}

const THROW_KEYS = [' ', 'Enter'];
/** Mehr Weg oder Zeit als das ist kein Tipp zum Vorspulen. */
const SKIP_TAP = { px: 10, ms: 400 };
/** Eine gehaltene Taste meldet sich laufend. Bleibt das aus, ist ihr Loslassen untergegangen, etwa in einem Dialog. */
const KEY_SILENCE_MS = 1100;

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
  /** Zu früh gedrückt und noch unten: Ausgeholt wird, sobald der nächste Dart bereitliegt. */
  private early = false;
  /** Druck auf die Bühne, während es etwas vorzuspulen gibt. */
  private tap: { id: number; x: number; y: number; t: number } | null = null;
  private hover: { x: number; y: number } | null = null;
  /** Finger, Maus oder Taste, die unten sind, ohne dass daraus schon ein Zielen wurde. */
  private grip: { id: number | string; kind: InputKind; x: number; y: number; t: number; seen: number } | null = null;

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
    window.addEventListener('blur', () => {
      this.grip = null;
      this.cancel();
    });
    keys.push({ onKeyDown: (event) => this.keyDown(event), onKeyUp: (event) => this.keyUp(event) });
  }

  /** Je Bild. `now` hat dieselbe Zeitbasis wie `event.timeStamp`. */
  frame(now: number, dtMs: number): void {
    if (!this.port.canAim()) return;
    this.adopt(now);
    this.keyboard.step(dtMs, now);
    if (this.early && this.port.canHold()) this.catchUp(now);
    // Beim Tippen statt Halten darf der Finger beliebig ruhen, erst ein Tipp holt aus.
    const restHolds = !(this.port.pressToThrow() && this.machine.kindInUse === 'touch');
    this.machine.tick(now, this.port.canHold() && restHolds);
    // Bewegt sich die Kamera, wandert das Ziel mit dem stillstehenden Mauszeiger mit.
    if (this.hover && this.machine.state === 'idle') {
      const at = this.port.boardAt(this.hover.x, this.hover.y);
      if (at) this.machine.setAim(at);
    }
  }

  /** Wer im Zug des Gegners schon drückt, zielt, sobald er dran ist. Kürzeres könnte noch ein Tipp zum Vorspulen sein. */
  private adopt(now: number): void {
    const { grip } = this;
    if (grip?.kind === 'key' && now - grip.seen > KEY_SILENCE_MS) this.grip = null;
    if (!this.grip || !grip || !this.port.canHold() || now - grip.t <= SKIP_TAP.ms || this.latched || this.throwKey || this.pointerId !== null || this.machine.state !== 'idle') return;
    this.grip = null;
    this.device = grip.kind;
    if (typeof grip.id === 'string') {
      this.throwKey = grip.id;
      this.early = true;
      return;
    }
    this.pointerId = grip.id;
    if (grip.kind === 'mouse') this.early = true;
    else this.machine.down({ x: grip.x, y: grip.y }, now, 'touch', false);
  }

  /** Holt den zu frühen Druck nach. Die Haltezeit zählt erst ab jetzt. */
  private catchUp(now: number): void {
    this.early = false;
    if (this.throwKey) return this.machine.down({ x: 0, y: 0 }, now, 'key');
    const { x, y } = this.hover ?? { x: 0, y: 0 };
    const at = this.hover && this.port.boardAt(x, y);
    if (at) this.machine.setAim(at);
    this.machine.down({ x, y }, now, 'mouse');
  }

  /** Bricht Ausholen und Zielen ab, der Dart bleibt in der Hand. `silent` bricht ohne Hinweis ab, wenn schon etwas Wichtigeres auf dem Schirm steht. */
  cancel(silent = false): void {
    const wasHolding = this.machine.state === 'holding';
    this.machine.abort();
    this.keyboard.clear();
    this.pointerId = null;
    this.throwKey = null;
    this.latched = false;
    this.early = false;
    // Beim Wechsel der Phase darf liegen bleiben, was schon unten ist.
    if (!silent) this.grip = null;
    if (wasHolding && !silent) this.port.onAbort('cancel');
  }

  private pointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const mouse = event.pointerType === 'mouse';
    const second = this.grip !== null;
    // Ein zweiter Finger nimmt den Griff zurück.
    this.grip = second ? null : { id: event.pointerId, kind: mouse ? 'mouse' : 'touch', x: event.clientX, y: event.clientY, t: event.timeStamp, seen: event.timeStamp };
    this.tap = this.tap === null && this.pointerId === null && this.port.canSkip() ? { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp } : null;
    if (!this.port.canAim()) {
      this.capture(event.pointerId);
      return;
    }
    if (this.latched) {
      this.grip = null;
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
    this.device = mouse ? 'mouse' : 'touch';
    this.hover = mouse ? { x: event.clientX, y: event.clientY } : null;
    this.pointerId = event.pointerId;
    this.capture(event.pointerId);
    this.early = mouse && !this.port.canHold();
    if (this.early) return;
    const at = mouse ? this.port.boardAt(event.clientX, event.clientY) : null;
    if (at) this.machine.setAim(at);
    this.machine.down({ x: event.clientX, y: event.clientY }, event.timeStamp, mouse ? 'mouse' : 'touch');
  }

  private capture(id: number): void {
    try {
      this.stage.setPointerCapture(id);
    } catch {
      // Der Zeiger ist schon wieder weg, dann endet der Griff über pointerup oder pointercancel.
    }
  }

  private pointerMove(event: PointerEvent): void {
    const mouse = event.pointerType === 'mouse';
    if (this.grip?.id === event.pointerId) Object.assign(this.grip, { x: event.clientX, y: event.clientY });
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
    const { tap } = this;
    if (this.grip?.id === event.pointerId) this.grip = null;
    if (tap?.id === event.pointerId) {
      this.tap = null;
      if (event.timeStamp - tap.t <= SKIP_TAP.ms && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= SKIP_TAP.px && this.port.canSkip()) {
        this.cancel(true);
        return this.port.onSkip();
      }
    }
    if (event.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.early = false;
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
    if (event.type === 'pointercancel') this.tap = null;
    if (this.grip?.id === event.pointerId) this.grip = null;
    if (event.pointerId === this.pointerId) this.cancel();
  }

  private keyDown(event: KeyboardEvent): boolean {
    if (isControl(event.target) || event.ctrlKey || event.altKey || event.metaKey) return false;
    if (THROW_KEYS.includes(event.key)) {
      if (event.repeat && this.grip?.id === event.key) this.grip.seen = event.timeStamp;
      else if (!event.repeat && typeof this.grip?.id !== 'number') this.grip = { id: event.key, kind: 'key', x: 0, y: 0, t: event.timeStamp, seen: event.timeStamp };
    }
    if (THROW_KEYS.includes(event.key) && !event.repeat && this.throwKey === null && this.port.canSkip()) {
      this.port.onSkip();
      return true;
    }
    if (!this.port.canAim()) return false;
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
        this.grip = null;
        this.finish(this.machine.up(event.timeStamp));
      } else if (this.machine.state === 'idle' && this.pointerId === null) {
        this.throwKey = event.key;
        this.hover = null;
        this.early = !this.port.canHold();
        if (!this.early) this.machine.down({ x: 0, y: 0 }, event.timeStamp, 'key');
      }
      return true;
    }
    if (event.key.toLowerCase() === 's' && !event.repeat) {
      this.port.onBank();
      return true;
    }
    if (event.key.toLowerCase() === 'q' && !event.repeat) {
      this.port.onSpark();
      return true;
    }
    if (event.key.toLowerCase() === 'r' && !event.repeat && !event.ctrlKey && !event.metaKey) {
      this.port.onHelper();
      return true;
    }
    if (event.key.toLowerCase() === 'e') {
      if (!event.repeat) this.port.onBreath(true);
      return true;
    }
    if (!this.keyboard.keydown(event.key, event.shiftKey, event.repeat, event.timeStamp)) return false;
    this.hover = null;
    this.device = 'key';
    return true;
  }

  private keyUp(event: KeyboardEvent): boolean {
    this.keyboard.keyup(event.key);
    if (this.grip?.id === event.key) this.grip = null;
    if (event.key.toLowerCase() === 'e') this.port.onBreath(false);
    if (event.key !== this.throwKey) return false;
    this.throwKey = null;
    this.early = false;
    if (this.port.pressToThrow() && this.machine.state === 'holding') this.latched = true;
    else this.finish(this.machine.up(event.timeStamp));
    return true;
  }

  private finish(event: HoldEvent): void {
    if (event.type === 'throw') this.port.onThrow(event.aim, event.holdMs, event.kind, event.from);
    else if (event.type === 'abort') this.port.onAbort('early');
    else if (event.type === 'left') this.port.onAbort('cancel');
  }
}
