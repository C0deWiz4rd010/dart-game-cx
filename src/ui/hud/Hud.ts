import { de } from '../strings.de';
import type { HudModel, HudSide } from './matchView';
import type { Message } from './messageQueue';

export interface CardAction {
  label: string;
  run: () => void;
  primary?: boolean;
}

export interface CardContent {
  title: string;
  lines?: string[];
  /** Zeilen mit Bezeichnung und je einem Wert pro Platz. */
  table?: { head: string[]; rows: string[][] };
  actions: CardAction[];
  /** Unten statt in der Mitte, damit die Figur dahinter zu sehen ist. */
  low?: boolean;
}

export interface HistoryEntry {
  name: string;
  score: string;
  rest: string;
}

interface SideView {
  root: HTMLElement;
  initial: HTMLElement;
  name: HTMLElement;
  score: HTMLElement;
  note: HTMLElement;
  units: HTMLElement;
}

const SIDE = `<div class="side-card">
  <span class="portrait" aria-hidden="true"></span>
  <span class="side-card__name"></span>
  <span class="side-card__units"></span>
  <span class="side-card__score"></span>
  <span class="side-card__note"></span>
</div>`;

/** Schreibt nur, was sich geändert hat. Namen kommen vom Spieler und gehen deshalb nie durch innerHTML. */
const put = (el: HTMLElement, text: string): void => {
  if (el.textContent !== text) el.textContent = text;
};

export class Hud {
  readonly root = document.createElement('div');
  readonly stage: HTMLDivElement;
  private readonly bar: HTMLElement;
  private readonly sides: SideView[];
  private readonly title: HTMLElement;
  private readonly info: HTMLElement;
  private readonly slots: HTMLElement[];
  private readonly sum: HTMLElement;
  private readonly tip: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastText: HTMLElement;
  private readonly toastSub: HTMLElement;
  private readonly skip: HTMLButtonElement;
  private readonly card: HTMLElement;
  private readonly history: HTMLElement;
  private message: Message | null = null;
  private cardKey: string | null = null;

  constructor(onSkip: () => void) {
    const { root } = this;
    root.className = 'hud';
    root.innerHTML = `
      <div class="bar">${SIDE}<div class="bar__middle"><span class="bar__title"></span><span class="bar__info"></span></div>${SIDE}</div>
      <div class="strip">
        <span class="slot"></span><span class="slot"></span><span class="slot"></span>
        <span class="strip__sum" aria-label="${de.hud.sum}"></span>
        <span class="strip__tip"></span>
      </div>
      <div class="stage" data-ui="stage" tabindex="0" role="application" aria-label="${de.hud.board}">
        <div class="toast" data-ui="toast" role="status" hidden><strong></strong><span></span></div>
      </div>
      <button class="skip" hidden>${de.hud.skip}</button>
      <section class="card" role="dialog" aria-labelledby="card-title" hidden></section>
      <aside class="side"><h2>${de.hud.history}</h2><ol class="history"></ol></aside>
    `;
    const find = <T extends HTMLElement = HTMLElement>(selector: string): T => root.querySelector(selector) as T;
    this.stage = find<HTMLDivElement>('.stage');
    this.bar = find('.bar');
    this.sides = [...root.querySelectorAll<HTMLElement>('.side-card')].map((side) => ({
      root: side,
      initial: side.querySelector('.portrait') as HTMLElement,
      name: side.querySelector('.side-card__name') as HTMLElement,
      score: side.querySelector('.side-card__score') as HTMLElement,
      note: side.querySelector('.side-card__note') as HTMLElement,
      units: side.querySelector('.side-card__units') as HTMLElement
    }));
    this.title = find('.bar__title');
    this.info = find('.bar__info');
    this.slots = [...root.querySelectorAll<HTMLElement>('.slot')];
    this.sum = find('.strip__sum');
    this.tip = find('.strip__tip');
    this.toast = find('.toast');
    this.toastText = find('.toast strong');
    this.toastSub = find('.toast span');
    this.skip = find<HTMLButtonElement>('.skip');
    this.card = find('.card');
    this.history = find('.history');
    this.skip.addEventListener('click', onSkip);
  }

  render(model: HudModel): void {
    this.bar.classList.toggle('bar--solo', model.sides.length === 1);
    this.sides.forEach((view, i) => this.renderSide(view, model.sides[i], model, i));
    put(this.title, model.title);
    put(this.info, model.info);
    this.slots.forEach((slot, i) => {
      put(slot, model.darts[i] ?? '');
      slot.classList.toggle('slot--next', i === model.darts.length);
    });
    put(this.sum, model.sum);
    put(this.tip, model.tip);
  }

  private renderSide(view: SideView, side: HudSide | undefined, model: HudModel, index: number): void {
    view.root.hidden = !side;
    if (!side) return;
    const active = model.active === index && model.sides.length > 1;
    view.root.classList.toggle('side-card--active', active);
    if (active) view.root.setAttribute('aria-current', 'true');
    else view.root.removeAttribute('aria-current');
    if (!view.initial.firstElementChild) put(view.initial, side.name.slice(0, 1).toUpperCase());
    put(view.name, side.name);
    put(view.score, side.score);
    put(view.note, side.note);
    put(view.units, model.unitsToWin > 1 ? de.hud.legs(side.units) : '');
  }

  /** Lebendiges Bild statt des Anfangsbuchstabens, `null` bringt den Buchstaben zurück. */
  setPortrait(seat: number, image: HTMLElement | null): void {
    const { initial } = this.sides[seat];
    if (image ? initial.firstElementChild === image : !initial.firstElementChild) return;
    initial.replaceChildren(...(image ? [image] : []));
  }

  setMessage(message: Message | null): void {
    if (message === this.message) return;
    this.message = message;
    this.toast.hidden = message === null;
    if (!message) return;
    this.toast.dataset.kind = message.kind;
    this.toastText.textContent = message.text;
    this.toastSub.textContent = message.sub ?? '';
    this.toast.classList.remove('toast-pop');
    void this.toast.offsetWidth;
    this.toast.classList.add('toast-pop');
  }

  setSkippable(on: boolean): void {
    this.skip.hidden = !on;
  }

  /** `key` verhindert, dass dieselbe Karte neu aufgebaut wird und den Fokus verliert. */
  showCard(key: string, content: CardContent): void {
    if (this.cardKey === key) return;
    this.cardKey = key;
    this.card.classList.toggle('card--low', content.low === true);
    const parts: HTMLElement[] = [];
    const add = (tag: string, text = '', parent?: HTMLElement): HTMLElement => {
      const el = document.createElement(tag);
      el.textContent = text;
      if (parent) parent.append(el);
      else parts.push(el);
      return el;
    };
    add('h2', content.title).id = 'card-title';
    for (const line of content.lines ?? []) add('p', line);
    if (content.table) {
      const table = add('table');
      const head = add('tr', '', table);
      for (const cell of ['', ...content.table.head]) add('th', cell, head);
      for (const [label, ...values] of content.table.rows) {
        const row = add('tr', '', table);
        add('th', label, row);
        for (const value of values) add('td', value, row);
      }
    }
    const actions = add('div');
    actions.className = 'card__actions';
    for (const action of content.actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.label;
      if (action.primary) button.className = 'primary';
      button.addEventListener('click', action.run);
      actions.append(button);
    }
    this.card.replaceChildren(...parts);
    this.card.hidden = false;
    this.focusTarget.focus({ preventScroll: true });
  }

  /** Wohin der Tastaturfokus gehört: auf eine offene Karte, sonst auf die Scheibe. */
  get focusTarget(): HTMLElement {
    return (this.cardKey !== null && this.card.querySelector<HTMLElement>('.primary')) || this.stage;
  }

  hideCard(): void {
    if (this.cardKey === null) return;
    this.cardKey = null;
    this.card.hidden = true;
    this.card.replaceChildren();
    this.stage.focus({ preventScroll: true });
  }

  setHistory(entries: readonly HistoryEntry[]): void {
    this.history.replaceChildren(
      ...entries.slice(0, 40).map((entry) => {
        const item = document.createElement('li');
        for (const [tag, text] of [['span', entry.name], ['strong', entry.score], ['span', entry.rest]]) {
          const el = document.createElement(tag);
          el.textContent = text;
          item.append(el);
        }
        return item;
      })
    );
  }
}
