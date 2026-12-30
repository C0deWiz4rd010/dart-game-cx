import { cardOpponent } from '../../game/album/rivals';
import { accept, canSwapErrand, errandById, errandLimit, errandsOf, giveBack, isFull, offerOf, swapErrand } from '../../game/extras/errands';
import { localDay } from '../../game/systems/day';
import { h } from '../dom';
import { icon, type IconId } from '../icons';
import type { AppPort } from '../port';
import { extrasText } from '../texts/extras';
import { face } from './face';
import { goalBoard } from './goalBoard';
import type { BarAction } from './barCards';
import { postit, type NoteColor } from './stickies';

const t = extrasText.errands;

/** Jeder Gast schreibt auf seiner Farbe. */
const COLORS: Record<string, NoteColor> = { heinz: 'mint', mia: 'rosa', kalle: 'blau', bruno: 'mint', selma: 'blau', rex: 'rosa', lotte: 'mint' };

const small = (id: IconId, label: string, run: () => void): HTMLElement => h('button', { type: 'button', class: 'postit__button', 'aria-label': label, title: label, onclick: run }, icon(id));

const errandNotes = (app: AppPort, refresh: () => void): HTMLElement[] =>
  errandsOf(app.save).open.flatMap(({ id, n }) => {
    const errand = errandById(id);
    if (!errand) return [];
    const { name, portrait } = cardOpponent(errand.from);
    return [postit({
      color: COLORS[errand.from] ?? 'mint',
      from: t.from(name),
      face: face(portrait, name),
      title: t.textOf(id),
      done: n,
      target: errand.target,
      progress: t.progress(n, errand.target),
      actions: [
        canSwapErrand(app.save, localDay()) && small('umtausch', `${t.swap}: ${t.textOf(id)}`, () => {
          app.change((save) => void (save.errands = swapErrand(save, id, localDay())));
          refresh();
        }),
        small('close', `${t.back}: ${t.textOf(id)}`, () => {
          app.change((save) => void (save.errands = giveBack(save, id)));
          refresh();
        })
      ]
    })];
  });

/** Tagestafel, Stempelkarte und alle offenen Aufträge. Ohne beides nichts, damit die Seite kurz bleibt. */
export const noteBoard = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const goals = goalBoard(app, refresh);
  const errands = errandNotes(app, refresh);
  if (!goals && errands.length === 0) return null;
  return h('div', {}, goals, errands.length > 0 && h('section', { class: 'notes' }, h('h2', {}, t.title), h('ul', {}, ...errands)));
};

/** Auf der Karte eines Gastes: was er möchte und der Knopf dazu. */
export const errandOffer = (app: AppPort, who: string, again: () => void): { says?: string; text?: string; action?: BarAction } => {
  const offer = offerOf(app.save, who);
  if (!offer) return {};
  const { errand: { id, target }, coins, n } = offer;
  if (n !== null) return { text: t.open(t.textOf(id), n, target) };
  if (isFull(app.save)) return { text: t.full(errandLimit(app.save)) };
  return {
    says: t.saysOf(id),
    action: { label: t.offer, text: t.textOf(id), kind: 'errand', gain: coins, run: () => {
      app.change((save) => void (save.errands = accept(save, who)));
      again();
    } }
  };
};
