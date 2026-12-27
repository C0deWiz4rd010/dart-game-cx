import { cardOpponent } from '../../game/album/rivals';
import { dailyCoins } from '../../game/career/career';
import { canSwapGoal, swapGoal } from '../../game/career/dailyGoal';
import { hasTalent } from '../../game/rpg/talents';
import { rpgOf } from '../../game/rpg/player';
import { accept, canSwapErrand, errandById, errandLimit, errandsOf, giveBack, isFull, offerOf, swapErrand } from '../../game/extras/errands';
import { localDay } from '../../game/systems/day';
import { h } from '../dom';
import { icon, type IconId } from '../icons';
import type { AppPort } from '../port';
import { careerDe } from '../texts/career.de';
import { extrasDe } from '../texts/extras.de';
import { face } from './face';
import { dailyView } from './statsView';
import type { BarAction } from './barCards';
import { postit, type NoteColor } from './stickies';

const t = extrasDe.errands;

/** Jeder Gast schreibt auf seiner Farbe. */
const COLORS: Record<string, NoteColor> = { heinz: 'mint', mia: 'rosa', kalle: 'blau', bruno: 'mint', selma: 'blau', rex: 'rosa', lotte: 'mint' };

const small = (id: IconId, label: string, run: () => void): HTMLElement => h('button', { type: 'button', class: 'postit__button', 'aria-label': label, title: label, onclick: run }, icon(id));

const dailyNote = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const daily = dailyView(app.save);
  if (!daily) return null;
  const { text, progress, target, done } = daily;
  const { daily: d } = careerDe;
  return postit({
    color: 'gelb',
    from: d.title,
    title: done ? d.done : text,
    done: progress,
    target,
    progress: done ? `+${careerDe.coins(dailyCoins(rpgOf(app.save)))}` : d.progress(progress, target),
    isDone: done,
    actions: [hasTalent(rpgOf(app.save), 'nachschlag') && canSwapGoal(app.save.daily, localDay()) && small('dice', `${d.title}: ${d.swap}`, () => {
      app.change((save) => void (save.daily = save.daily && swapGoal(save.daily)));
      refresh();
    })]
  });
};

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

/** Zettelwand: das Tagesziel und alle offenen Aufträge. Ohne beides nichts, damit die Seite kurz bleibt. */
export const noteBoard = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const daily = dailyNote(app, refresh);
  const errands = errandNotes(app, refresh);
  if (!daily && errands.length === 0) return null;
  return h('section', { class: 'notes' }, h('h2', {}, errands.length === 0 ? careerDe.daily.title : daily ? t.board : t.title), h('ul', {}, daily, ...errands));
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
