import { FULL_CHARGE, type StyleId } from '../../game/rpg/style';
import { h } from '../dom';
import { icon } from '../icons';
import { styleDe as t } from '../texts/style.de';

export interface SparkModel {
  style: StyleId;
  charge: number;
  armed: boolean;
  /** Der eigene Dart ist an der Reihe. */
  usable: boolean;
}

/** Runder Knopf neben der Scheibe: Der Ring füllt sich, voll lässt sich der Kniff zünden. */
export class SparkButton {
  readonly el: HTMLButtonElement;
  private key = '';

  constructor(onPress: () => void) {
    this.el = h('button', { type: 'button', class: 'spark', hidden: true, 'aria-keyshortcuts': 'Q', onclick: onPress });
  }

  render(model: SparkModel | null): void {
    const key = JSON.stringify(model);
    if (key === this.key) return;
    const was = this.key === '' ? null : (JSON.parse(this.key) as SparkModel | null);
    this.key = key;
    const { el } = this;
    el.hidden = model === null;
    if (!model) return;
    const { style, charge, armed, usable } = model;
    const { trick } = t.list[style];
    const full = charge >= FULL_CHARGE;
    if (was?.style !== style) el.replaceChildren(icon(style), h('span', {}, trick));
    el.style.setProperty('--charge', String(charge / FULL_CHARGE));
    el.classList.toggle('spark--full', full);
    el.classList.toggle('spark--armed', armed);
    // Nicht sperren: Ein gesperrter Knopf verlöre den Fokus, und der Tipp ginge auf die Scheibe durch.
    el.setAttribute('aria-disabled', String(!full || !usable));
    el.setAttribute('aria-pressed', String(armed));
    el.setAttribute('aria-label', !full ? t.button.loading(trick, Math.floor(charge)) : armed ? t.button.armed(trick) : t.button.ready(trick));
  }
}
