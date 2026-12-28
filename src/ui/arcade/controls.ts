import { IDLE, type Pad } from '../../game/arcade/core';
import { h } from '../dom';
import { cabinetDe as t } from '../texts/cabinet.de';
import type { Touch } from './face';

type Dir = 'links' | 'rechts' | 'hoch' | 'runter';
type Key = Dir | 'a' | 'b';

const KEYS: Record<string, Key> = {
  ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'hoch', KeyW: 'hoch', ArrowDown: 'runter', KeyS: 'runter',
  Space: 'a', Enter: 'a', KeyJ: 'a', ShiftLeft: 'b', ShiftRight: 'b', KeyK: 'b'
};

/** Am Flipper gehören die Tasten zu den beiden Fingern. */
const TABLE_KEYS: Record<string, Key> = {
  ArrowLeft: 'a', KeyA: 'a', ShiftLeft: 'a', KeyY: 'a', KeyZ: 'a', ArrowRight: 'b', KeyD: 'b', ShiftRight: 'b', KeyM: 'b', ArrowDown: 'runter', KeyS: 'runter', Space: 'runter', Enter: 'runter', ArrowUp: 'hoch', KeyW: 'hoch'
};
/** So weit nach oben gewischt ist ein Stups. */
const NUDGE_PX = 46;

/** So weit vor dem Finger fährt der Schläger beim Lufthockey. */
const AHEAD_CM = 9;

/** So weit muss der Finger rutschen, damit es eine neue Richtung ist. */
const SWIPE_PX = 14;
/** So weit zieht der Daumen für vollen Einschlag. */
const WHEEL_PX = 58;

/** Steuerkreuz, Knöpfe, Tasten und Finger auf dem Bild, zusammen ein einziger Zustand. */
export class Controls {
  /** Wie viele Finger und Tasten halten gerade diesen Knopf? */
  private readonly held: Record<Key, number> = { links: 0, rechts: 0, hoch: 0, runter: 0, a: 0, b: 0 };
  private readonly down = new Set<string>();
  /** Kurz getippt und schon wieder los, bevor gerechnet wurde. Der Druck zählt trotzdem einen Schritt lang. */
  private readonly flash = new Set<Key>();
  private point: Pad['point'] = null;
  private readonly keys: Record<string, Key>;
  /** Finger am Flipper: welche Hälfte sie halten und wo sie angefangen haben. */
  private readonly thumbs = new Map<number, { key: 'a' | 'b'; y: number }>();
  readonly desk: HTMLElement;
  /** Dreht sich mit, damit man sieht, wie weit man einschlägt. */
  private readonly wheel = h('div', { class: 'cab__wheel', 'aria-hidden': 'true' }, h('i', {}));

  constructor(labels: { a?: string; b?: string }, private readonly screen: HTMLElement, private readonly touchMode: Touch, private readonly toGame: (x: number, y: number) => Pad['point']) {
    this.keys = touchMode === 'tisch' ? TABLE_KEYS : KEYS;
    const knob = (key: Key, label: string, name: string, text = ''): HTMLButtonElement => {
      const el = h('button', { type: 'button', class: `cab__${name}`, 'aria-label': label, tabindex: '-1' }, text);
      const fingers = new Set<number>();
      const free = ({ pointerId }: PointerEvent): void => {
        if (!fingers.delete(pointerId)) return;
        this.held[key] -= 1;
        el.classList.toggle('is-down', fingers.size > 0);
      };
      el.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        if (fingers.has(event.pointerId)) return;
        el.setPointerCapture(event.pointerId);
        fingers.add(event.pointerId);
        this.held[key] += 1;
        this.flash.add(key);
        el.classList.add('is-down');
      });
      el.addEventListener('pointerup', free);
      el.addEventListener('pointercancel', free);
      return el;
    };
    const { stick } = t;
    this.desk = h(
      'div',
      { class: 'cab__desk' },
      touchMode === 'lenkrad' ? this.wheel : h('div', { class: 'cab__cross' }, ...(['hoch', 'links', 'rechts', 'runter'] as const).map((dir) => knob(dir, stick[dir], `dir cab__dir--${dir}`))),
      h('div', { class: 'cab__knobs' }, labels.b ? knob('b', labels.b, 'knob cab__knob--b', labels.b) : null, labels.a ? knob('a', labels.a, 'knob cab__knob--a', labels.a) : null)
    );
    if (touchMode === 'tisch') {
      screen.addEventListener('pointerdown', this.thumb);
      screen.addEventListener('pointermove', this.push);
      for (const name of ['pointerup', 'pointercancel'] as const) screen.addEventListener(name, this.raise);
    } else if (touchMode === 'schieber') {
      screen.addEventListener('pointerdown', this.grab);
      screen.addEventListener('pointermove', this.drag);
      for (const name of ['pointerup', 'pointercancel'] as const) screen.addEventListener(name, this.loose);
    } else if (touchMode === 'lenkrad') {
      screen.addEventListener('pointerdown', this.steer);
      screen.addEventListener('pointermove', this.steer);
      for (const name of ['pointerup', 'pointercancel'] as const) screen.addEventListener(name, this.letGo);
    } else if (touchMode !== 'pult') {
      screen.addEventListener('pointerdown', this.touch);
      screen.addEventListener('pointermove', this.touch);
      for (const name of ['pointerup', 'pointercancel'] as const) screen.addEventListener(name, this.lift);
    }
    window.addEventListener('keydown', this.press, { capture: true });
    window.addEventListener('keyup', this.release, { capture: true });
    window.addEventListener('blur', this.clear);
  }

  private readonly thumb = (event: PointerEvent): void => {
    if (!this.active || this.thumbs.has(event.pointerId) || (event.target instanceof Element && event.target.closest('button, .cab__panel'))) return;
    this.screen.setPointerCapture(event.pointerId);
    const box = this.screen.getBoundingClientRect();
    const key = event.clientX < box.left + box.width / 2 ? 'a' : 'b';
    this.thumbs.set(event.pointerId, { key, y: event.clientY });
    this.held[key] += 1;
    this.flash.add(key);
  };

  private readonly push = (event: PointerEvent): void => {
    const thumb = this.thumbs.get(event.pointerId);
    if (!thumb || thumb.y - event.clientY < NUDGE_PX) return;
    thumb.y = event.clientY;
    this.flash.add('hoch');
  };

  private readonly raise = (event: PointerEvent): void => {
    const thumb = this.thumbs.get(event.pointerId);
    if (!thumb) return;
    this.thumbs.delete(event.pointerId);
    this.held[thumb.key] -= 1;
  };

  /** Zwei Leute teilen sich Bildschirm und Tasten. */
  isDuo = false;
  /** Finger am Lufthockeytisch und wem sie gehören. */
  private readonly hands = new Map<number, 'point' | 'other'>();
  private other: Pad['point'] = null;

  private readonly grab = (event: PointerEvent): void => {
    if (!this.active || (event.target instanceof Element && event.target.closest('button, .cab__panel'))) return;
    this.screen.setPointerCapture(event.pointerId);
    const spot = this.toGame(event.clientX, event.clientY);
    this.hands.set(event.pointerId, this.isDuo && spot && spot.y < 0 ? 'other' : 'point');
    this.drag(event);
  };

  private readonly drag = (event: PointerEvent): void => {
    const isMouse = event.pointerType === 'mouse';
    const whose = this.hands.get(event.pointerId) ?? (isMouse && this.active ? 'point' : null);
    if (!whose) return;
    const spot = this.toGame(event.clientX, event.clientY);
    // Der Finger soll den Schläger nicht verdecken, darum fährt der ein Stück voraus.
    this[whose] = spot && { x: spot.x, y: spot.y + (isMouse ? 0 : whose === 'other' ? AHEAD_CM : -AHEAD_CM) };
  };

  private readonly loose = (event: PointerEvent): void => {
    const whose = this.hands.get(event.pointerId);
    if (!whose || !this.hands.delete(event.pointerId) || event.pointerType === 'mouse') return;
    if (![...this.hands.values()].includes(whose)) this[whose] = null;
  };

  /** Beim Wischen: von hier aus zählt die nächste Richtung. */
  private anchor: { x: number; y: number } | null = null;
  private swipe: Dir | null = null;

  private readonly touch = (event: PointerEvent): void => {
    if (event.type === 'pointermove' && !this.point && !this.anchor) return;
    if (event.type === 'pointerdown') {
      if (!this.active || (event.target instanceof Element && event.target.closest('button, .cab__panel'))) return;
      this.screen.setPointerCapture(event.pointerId);
    }
    if (this.touchMode === 'finger') return void (this.point = this.toGame(event.clientX, event.clientY));
    const now = { x: event.clientX, y: event.clientY };
    if (!this.anchor || event.type === 'pointerdown') return void (this.anchor = now);
    const [dx, dy] = [now.x - this.anchor.x, now.y - this.anchor.y];
    if (Math.hypot(dx, dy) < SWIPE_PX) return;
    this.swipe = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'links' : 'rechts') : dy < 0 ? 'hoch' : 'runter';
    this.flash.add(this.swipe);
    this.anchor = now;
  };

  /** Der Finger am Lenkrad und die Stelle, an der es gerade steht. */
  private pilot: { id: number; x: number } | null = null;

  private readonly steer = (event: PointerEvent): void => {
    if (event.type === 'pointerdown') {
      if (!this.active || this.pilot || (event.target instanceof Element && event.target.closest('button, .cab__panel'))) return;
      this.screen.setPointerCapture(event.pointerId);
      this.pilot = { id: event.pointerId, x: event.clientX };
    }
    if (this.pilot?.id !== event.pointerId) return;
    const off = event.clientX - this.pilot.x;
    // Zieht der Daumen weiter als nötig, wandert die Mitte mit. So wirkt Gegenlenken sofort.
    if (Math.abs(off) > WHEEL_PX) this.pilot.x = event.clientX - Math.sign(off) * WHEEL_PX;
    const share = Math.max(Math.min(off / WHEEL_PX, 1), -1);
    this.point = { x: Math.sign(share) * Math.abs(share) ** 1.25, y: 0 };
  };

  private readonly letGo = (event: PointerEvent): void => {
    if (this.pilot?.id !== event.pointerId) return;
    this.pilot = null;
    this.point = null;
  };

  private readonly lift = (): void => {
    this.pilot = null;
    this.hands.clear();
    this.other = null;
    this.point = null;
    this.anchor = null;
    this.swipe = null;
  };

  private readonly press = (event: KeyboardEvent): void => {
    const key = this.keys[event.code];
    // Auf einem Knopf im Menü soll die Leertaste ihn drücken und nicht schießen.
    if (!key || !this.active || (event.target instanceof HTMLElement && event.target.closest('.cab__panel'))) return;
    event.preventDefault();
    event.stopPropagation();
    if (this.down.has(event.code)) return;
    this.down.add(event.code);
    this.held[key] += 1;
    this.flash.add(key);
  };

  private readonly release = (event: KeyboardEvent): void => {
    const key = this.keys[event.code];
    if (key && this.down.delete(event.code)) this.held[key] -= 1;
  };

  readonly clear = (): void => {
    for (const code of this.down) this.held[this.keys[code]] -= 1;
    for (const { key } of this.thumbs.values()) this.held[key] -= 1;
    this.thumbs.clear();
    this.down.clear();
    this.flash.clear();
    this.lift();
  };

  /** Nur während des Spiels gehören die Tasten dem Automaten. */
  active = false;

  read(): Pad {
    const is = (key: Key): boolean => this.held[key] > 0 || this.flash.has(key) || this.swipe === key;
    const axis = (low: Key, high: Key): -1 | 0 | 1 => (is(low) === is(high) ? 0 : is(low) ? -1 : 1);
    const code = (low: string, high: string): -1 | 0 | 1 => (this.down.has(low) === this.down.has(high) ? 0 : this.down.has(low) ? -1 : 1);
    const own = this.isDuo ? { x: code('ArrowLeft', 'ArrowRight'), y: code('ArrowUp', 'ArrowDown') } : { x: axis('links', 'rechts'), y: axis('hoch', 'runter') };
    // Wer lieber Tasten nimmt, soll nicht gegen eine liegen gebliebene Maus spielen.
    if ((own.x || own.y) && this.hands.size === 0) this.point = null;
    const pad: Pad = { ...IDLE, ...own, a: is('a'), b: is('b'), point: this.point, ...(this.isDuo && { second: { x: code('KeyA', 'KeyD'), y: code('KeyW', 'KeyS'), point: this.other } }) };
    this.flash.clear();
    if (this.touchMode === 'lenkrad') this.wheel.style.setProperty('--turn', `${Math.round((pad.point?.x ?? pad.x) * 80)}deg`);
    return pad;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.press, { capture: true });
    window.removeEventListener('keyup', this.release, { capture: true });
    window.removeEventListener('blur', this.clear);
  }
}
