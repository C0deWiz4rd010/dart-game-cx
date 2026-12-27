import { rivalById } from '../../game/ai/roster';
import { accept, canSwapErrand, errandById, errandLimit, errandsOf, giveBack, isFull, offerOf, swapErrand } from '../../game/extras/errands';
import { localDay } from '../../game/systems/day';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import { extrasDe } from '../texts/extras.de';

const t = extrasDe.errands;

/** Offene Aufträge mit Fortschritt. Ohne Auftrag nichts, damit die Startseite kurz bleibt. */
export const errandList = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const { open } = errandsOf(app.save);
  if (open.length === 0) return null;
  return h(
    'section',
    { class: 'errands' },
    h('h2', {}, t.title),
    h('ul', {}, ...open.flatMap(({ id, n }) => {
      const errand = errandById(id);
      if (!errand) return [];
      const back = button('×', () => {
        app.change((save) => void (save.errands = giveBack(save, id)));
        refresh();
      }, 'ghost');
      back.setAttribute('aria-label', `${t.back}: ${t.textOf(id)}`);
      back.title = t.back;
      const swap = canSwapErrand(app.save, localDay()) && button(t.swap, () => {
        app.change((save) => void (save.errands = swapErrand(save, id, localDay())));
        refresh();
      }, 'ghost');
      if (swap) swap.setAttribute('aria-label', `${t.swap}: ${t.textOf(id)}`);
      return [h('li', {}, h('div', {}, h('strong', {}, t.textOf(id)), h('small', {}, `${t.from(rivalById(errand.from).name)}${errand.target > 1 ? ` · ${t.progress(n, errand.target)}` : ''}`)), swap, back)];
    }))
  );
};

/** Auf der Karte eines Gastes: was er möchte und der Knopf dazu. */
export const errandOffer = (app: AppPort, who: string, again: () => void): { says?: string; text?: string; action?: { label: string; text: string; run: () => void } } => {
  const offer = offerOf(app.save, who);
  if (!offer) return {};
  const { errand: { id, target }, coins, n } = offer;
  if (n !== null) return { text: t.open(t.textOf(id), n, target) };
  if (isFull(app.save)) return { text: t.full(errandLimit(app.save)) };
  return {
    says: t.saysOf(id),
    action: { label: t.offer, text: t.offerText(t.textOf(id), coins), run: () => {
      app.change((save) => void (save.errands = accept(save, who)));
      again();
    } }
  };
};
