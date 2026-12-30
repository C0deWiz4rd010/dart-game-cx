import { fieldById, isDarkSegment, type FieldId } from '../../game/rules/board';
import { h } from '../dom';
import { strings } from '../strings';
import { shortField, type HudDart, type HudModel } from './matchView';

const SLOTS = 3;
/** Ab hier glänzt die Summe, ab der zweiten Zahl feiert sie. */
const FINE = 100;
const GREAT = 140;

interface Slot {
  root: HTMLElement;
  dart: HTMLImageElement;
  field: HTMLElement;
  points: HTMLElement;
  key: string;
}

const put = (el: HTMLElement, text: string): void => {
  if (el.textContent !== text) el.textContent = text;
};

/** Leiste unter dem Punktestand: die eigenen Darts, nach dem Wurf das Schild des getroffenen Felds, daneben der Weg auf null. */
export class Strip {
  private readonly slots: Slot[] = Array.from({ length: SLOTS }, () => {
    const dart = h('img', { alt: '', width: 56, height: 24 });
    const field = h('b');
    const points = h('small', { 'aria-hidden': 'true' });
    return { root: h('span', { class: 'slot' }, dart, h('span', { class: 'slot__plate' }, field, points)), dart, field, points, key: '' };
  });
  private readonly sum = h('span', { class: 'strip__sum' });
  private readonly tip = h('span', { class: 'strip__tip', 'aria-hidden': 'true' });
  readonly root = h('div', { class: 'strip' }, ...this.slots.map(({ root }) => root), h('span', { class: 'sr-only' }, strings.hud.sum), this.sum, this.tip);
  private image = '';
  private shown = '';

  /** Mit welchem Set gerade geworfen wird. */
  setDart(url: string): void {
    if (url === this.image) return;
    this.image = url;
    for (const { dart } of this.slots) dart.src = url;
  }

  render({ darts, slots, sum, bust, route, tip }: HudModel): void {
    this.slots.forEach((slot, i) => {
      slot.root.hidden = i >= slots;
      slot.root.classList.toggle('slot--next', i === darts.length);
      this.plate(slot, darts[i]);
    });
    this.root.classList.toggle('strip--bust', bust);
    put(this.sum, sum);
    this.sum.dataset.level = bust ? '' : Number(sum) >= GREAT ? '2' : Number(sum) >= FINE ? '1' : '';
    this.showTip(route, tip);
  }

  private plate(slot: Slot, dart: HudDart | undefined): void {
    const key = dart ? [dart.kind, dart.text, dart.points].join('|') : '';
    if (key === slot.key) return;
    slot.key = key;
    const { root } = slot;
    root.classList.toggle('slot--thrown', dart !== undefined);
    root.dataset.kind = dart?.kind ?? '';
    root.dataset.tone = dart?.dark ? 'dark' : 'light';
    put(slot.field, dart?.text ?? '');
    // Bei einem Einfachfeld stünde dieselbe Zahl zweimal da.
    put(slot.points, dart && dart.points !== dart.text ? dart.points : '');
  }

  private showTip(route: readonly FieldId[], tip: string): void {
    const key = route.length > 0 ? route.join() : tip;
    if (key === this.shown) return;
    this.shown = key;
    this.tip.classList.toggle('strip__tip--route', route.length > 0);
    if (route.length === 0) this.tip.replaceChildren(tip);
    else this.tip.replaceChildren(...route.map((id) => {
      const { ring, segment } = fieldById(id);
      return h('span', { class: 'aim', 'data-kind': ring, 'data-tone': isDarkSegment(segment) ? 'dark' : 'light' }, shortField(id));
    }));
  }
}
