import { h } from '../dom';
import { face } from '../screens/face';

export interface WagerView {
  /** Wer dagegen wettet. */
  who: string;
  name: string;
  /** Kurz auf dem Schild, etwa „D16“. */
  goal: string;
  task: string;
  prize: string;
  art: HTMLElement;
  /** Genau dieser Dart kann sie gewinnen. */
  isNear: boolean;
}

const SAY_MS = 4200;
const TOLD_MS = 7000;
const BYE_MS = 2900;

/** Wer gewettet hat, bleibt am Rand der Scheibe sitzen, schaut zu und redet dazwischen. Ein Tipp zeigt die ganze Wette. */
export class Wager {
  private readonly bubble = h('span', { class: 'wager__say', role: 'status', hidden: true });
  private readonly seat = h('button', { type: 'button', class: 'wager__seat', onclick: () => this.toggle() });
  readonly el = h('div', { class: 'wager', hidden: true }, this.seat, this.bubble);
  private view: WagerView | null = null;
  private key = '';
  private timer = 0;
  private isLeaving = false;

  /** `lineOf` liefert, was die Figur in diesem Moment sagt. */
  constructor(private readonly onUse: () => void, private readonly lineOf: (who: string, moment: 'taken' | 'near') => string, private readonly labelOf: (view: WagerView) => string) {}

  set(view: WagerView | null): void {
    // Sie verabschiedet sich noch.
    if (this.isLeaving) return;
    const wasNear = this.view?.isNear ?? false;
    this.view = view;
    if (!view) return this.hide();
    const key = `${view.who}|${view.task}`;
    if (key !== this.key) {
      const isFresh = this.key === '';
      this.key = key;
      this.seat.replaceChildren(face(view.who, view.name), h('span', { class: 'wager__prize', 'aria-hidden': 'true' }, view.art), h('b', {}, view.goal));
      this.seat.setAttribute('aria-label', this.labelOf(view));
      this.el.hidden = false;
      if (isFresh) this.say(this.lineOf(view.who, 'taken'));
    }
    this.el.classList.toggle('wager--near', view.isNear);
    if (view.isNear && !wasNear) this.say(this.lineOf(view.who, 'near'));
  }

  /** Letzter Satz, dann steht sie auf. */
  leave(text: string): void {
    if (this.el.hidden) return;
    this.isLeaving = true;
    this.el.classList.remove('wager--near');
    this.el.classList.add('wager--done');
    this.say(text, BYE_MS, () => {
      this.isLeaving = false;
      this.hide();
    });
  }

  /** Neues Match: kein Abschied von vorhin. */
  clear(): void {
    this.isLeaving = false;
    this.hide();
  }

  private hide(): void {
    window.clearTimeout(this.timer);
    this.key = '';
    this.view = null;
    this.el.hidden = true;
    this.bubble.hidden = true;
    this.el.classList.remove('wager--near', 'wager--done');
  }

  private say(text: string | Node[], forMs = SAY_MS, after?: () => void): void {
    window.clearTimeout(this.timer);
    this.bubble.replaceChildren(...[text].flat());
    this.bubble.classList.toggle('wager__say--told', typeof text !== 'string');
    // Neu einhängen, damit die Blase jedes Mal aufspringt.
    this.bubble.hidden = true;
    void this.bubble.offsetWidth;
    this.bubble.hidden = false;
    this.timer = window.setTimeout(() => {
      this.bubble.hidden = true;
      after?.();
    }, forMs);
  }

  private toggle(): void {
    const { view, bubble } = this;
    if (view && !this.isLeaving) {
      if (bubble.classList.contains('wager__say--told') && !bubble.hidden) bubble.hidden = true;
      else this.say([h('strong', {}, view.task), h('small', {}, view.prize)], TOLD_MS);
    }
    this.onUse();
  }
}
