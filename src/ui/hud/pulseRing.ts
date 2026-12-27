import { h } from '../dom';
import { icon } from '../icons';

const CALM_BPM = 66;
/** Voller Druck, als Herzschlag gezeigt. */
export const bpmOf = (felt: number): number => Math.round(CALM_BPM + 92 * Math.min(Math.max(felt, 0), 1));
/** Ab hier steht Schweiß auf der Stirn. */
export const SWEAT_FROM = 0.5;

/** Messingring um das Porträt. Farbe, Länge und Zahl sagen dasselbe, so hilft er auch ohne Farbsehen. */
export class PulseRing {
  readonly el: HTMLElement;
  private readonly count: HTMLElement;
  private shown = -1;

  constructor() {
    this.count = h('b');
    this.el = h('span', { class: 'pulse', hidden: true, 'aria-hidden': 'true' }, h('i', { class: 'pulse__ring' }), h('i', { class: 'pulse__drop' }), h('span', { class: 'pulse__beat' }, icon('puls'), this.count));
  }

  /** `null` ohne Druck. Wird in jedem Bild gerufen und schreibt nur, was sich geändert hat. */
  set(felt: number | null): void {
    const step = felt === null ? -1 : Math.round(felt * 100);
    if (step === this.shown) return;
    this.shown = step;
    this.el.hidden = felt === null;
    if (felt === null) return;
    const bpm = bpmOf(felt);
    this.count.textContent = String(bpm);
    this.el.style.setProperty('--felt', String(step / 100));
    this.el.style.setProperty('--heat', `hsl(${Math.round(140 - 135 * Math.min(felt / 0.8, 1))} 72% 56%)`);
    this.el.style.setProperty('--beat', `${(60 / bpm).toFixed(2)}s`);
    this.el.classList.toggle('pulse--sweat', felt >= SWEAT_FROM);
  }
}
