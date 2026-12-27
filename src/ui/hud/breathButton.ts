import { h } from '../dom';
import { icon } from '../icons';
import { pressureDe as t } from '../texts/pressure.de';

/** So lange dauert ein tiefer Atemzug. */
const BREATH_MS = 750;

/** Gedrückt halten, bis der Ring voll ist. Wer mit der Tastatur auf dem Knopf steht, drückt einfach Enter. */
export class BreathButton {
  readonly el: HTMLButtonElement;
  readonly note = h('p', { class: 'breath__note', role: 'status', hidden: true }, t.tip);
  private timer = 0;

  constructor(private readonly onBreath: () => void) {
    this.el = h('button', {
      type: 'button',
      class: 'breath',
      hidden: true,
      'aria-label': t.breathe,
      'aria-keyshortcuts': 'E',
      onpointerdown: (event: PointerEvent) => {
        this.el.setPointerCapture(event.pointerId);
        this.hold(true);
      },
      onpointerup: () => this.hold(false),
      onpointercancel: () => this.hold(false),
      onclick: (event: MouseEvent) => {
        if (event.detail === 0) this.done();
      }
    });
    this.el.style.setProperty('--breath', `${BREATH_MS}ms`);
    this.el.append(icon('puls'), h('span', { 'aria-hidden': 'true' }, t.breathe), h('small', { 'aria-hidden': 'true' }, t.hold));
  }

  /** Sprechblase am Knopf, bis man geworfen oder durchgeatmet hat. */
  explain(on: boolean): void {
    this.note.hidden = !on || this.el.hidden;
  }

  set shown(on: boolean) {
    if (this.el.hidden === !on) return;
    this.el.hidden = !on;
    if (!on) {
      this.hold(false);
      this.note.hidden = true;
    }
  }

  hold(on: boolean): void {
    clearTimeout(this.timer);
    const active = on && !this.el.hidden;
    this.el.classList.toggle('breath--held', active);
    if (active) this.timer = window.setTimeout(() => this.done(), BREATH_MS);
  }

  private done(): void {
    this.hold(false);
    this.onBreath();
  }
}
