import type { TipId } from '../../game/save/schema';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import { tipsDe } from '../texts/tips.de';

/** Kurze Einführung beim ersten Besuch. Nach „Verstanden“ kommt sie nicht wieder. */
export const tip = (app: AppPort, id: TipId, again: () => void, more: HTMLElement | null = null): HTMLElement | null => {
  if (app.save.tips?.includes(id)) return null;
  const { title, points } = tipsDe.list[id];
  return h(
    'section',
    { class: 'tip', 'aria-label': title },
    h('h2', {}, title),
    h('ul', {}, ...points.map((point) => h('li', {}, point))),
    button(tipsDe.done, () => {
      app.change((save) => void (save.tips = [...(save.tips ?? []), id]));
      again();
      // Der Knopf ist weg, weiter geht es am Anfang des Bildschirms.
      const next = document.querySelector<HTMLElement>('.screen:not([hidden]) .bar__card:not([hidden]) .bar__close') ?? document.querySelector<HTMLElement>('.screen:not([hidden]) .back');
      next?.focus({ preventScroll: true });
    }, 'ghost'),
    more
  );
};
