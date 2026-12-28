import type { FigureId } from '../../game/characters/figures';
import { h } from '../dom';
import { face } from '../screens/face';
import { taleDe as t } from '../texts/tale.de';

/** So lange steht der Zuruf da. */
const SAY_MS = 3200;

/** Wer in deiner Ecke steht, hilft einmal im Match. Danach verschwindet der Knopf. */
export class HelperButton {
  readonly el: HTMLButtonElement;
  readonly note = h('p', { class: 'helper__note', role: 'status', hidden: true });
  private who: FigureId | null = null;
  private name = '';
  private timer = 0;

  constructor(onHelp: () => void) {
    this.el = h('button', { type: 'button', class: 'helper', hidden: true, 'aria-keyshortcuts': 'R', onclick: onHelp });
  }

  show(who: FigureId | null, name = ''): void {
    if (who && who !== this.who) {
      this.who = who;
      this.name = name;
      this.el.setAttribute('aria-label', t.help.label(name));
      this.el.replaceChildren(face(who, name), h('span', { 'aria-hidden': 'true' }, t.help.call));
    }
    this.el.hidden = who === null;
  }

  /** `pick` wählt einen der Sprüche. */
  say(pick: number): void {
    if (!this.who) return;
    const lines = t.help.says[this.who] ?? t.help.anyone;
    this.note.replaceChildren(face(this.who, this.name), h('span', {}, h('strong', {}, this.name), lines[pick % lines.length]));
    this.note.hidden = false;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void (this.note.hidden = true), SAY_MS);
  }
}
