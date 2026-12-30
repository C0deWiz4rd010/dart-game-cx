import type { TipId } from '../../game/save/schema';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { tipsText } from '../texts/tips';

const closeButton = (run: () => void): HTMLElement => h('button', { type: 'button', class: 'tip__close', 'aria-label': tipsText.done, title: tipsText.done, onclick: run }, icon('check'));

/** Kurze Sprechblase beim ersten Besuch. Der Rest klappt auf Wunsch auf, nach dem Haken kommt sie nicht wieder. */
export const tip = (app: AppPort, id: TipId, again: () => void, more: HTMLElement | null = null): HTMLElement | null => {
  if (app.save.tips?.includes(id)) return null;
  const { title, points: [first, ...rest] } = tipsText.list[id];
  return h(
    'section',
    { class: 'tip', 'aria-label': title },
    h('span', { class: 'tip__mark', 'aria-hidden': 'true' }, icon('help')),
    h('h2', {}, title),
    h('p', {}, first),
    rest.length > 0 && h('details', {}, h('summary', {}, tipsText.more), ...rest.map((point) => h('p', {}, point))),
    closeButton(() => {
      app.change((save) => void (save.tips = [...(save.tips ?? []), id]));
      again();
      // Der Knopf ist weg, weiter geht es am Anfang des Bildschirms.
      const next = document.querySelector<HTMLElement>('.screen:not([hidden]) .bar__card:not([hidden]) .bar__close') ?? document.querySelector<HTMLElement>('.screen:not([hidden]) .back');
      next?.focus({ preventScroll: true });
    }),
    more
  );
};
