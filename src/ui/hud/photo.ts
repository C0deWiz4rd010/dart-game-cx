import { h } from '../dom';

/** Foto aus der Ecke: springt bei großen Momenten kurz heraus und verdeckt nie die Scheibe. */
export class Photo {
  readonly el: HTMLElement;
  private readonly name = h('figcaption');
  private readonly slot = h('div', { class: 'photo__slot' });

  constructor() {
    this.el = h('figure', { class: 'photo', 'aria-hidden': 'true' }, this.slot, this.name);
  }

  /** Die Leinwand, in die gezeichnet wird. */
  use(canvas: HTMLCanvasElement): void {
    this.slot.replaceChildren(canvas);
  }

  show(name: string, own: boolean): void {
    this.name.textContent = name;
    this.el.classList.toggle('photo--own', own);
    this.el.classList.add('photo--on');
  }

  hide(): void {
    this.el.classList.remove('photo--on');
  }
}
