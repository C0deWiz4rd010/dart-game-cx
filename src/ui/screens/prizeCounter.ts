import { missingToys, PRIZES, redeem, ROLL_TICKETS, ticketsOf, WISH_TICKETS, type PrizeId, type Swap } from '../../game/arcade/prizes';
import type { PlushId } from '../../game/arcade/plush';
import { ROLL } from '../../game/arcade/purse';
import { localDay } from '../../game/systems/day';
import { button, h } from '../dom';
import { plushPicture } from '../hallPicture';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import { cabinetText } from '../texts/cabinet';
import { hallText } from '../texts/hall';
import { assetUrl } from '../../game/three/assets';
import { printImage, softly } from './goods';

const t = hallText.prizes;
type Row = PrizeId | 'tier' | 'rolle';
const ROWS: readonly Row[] = [...PRIZES.map(({ id }) => id), 'tier', 'rolle'];

const photo = (src: string): HTMLElement => h('img', { src, alt: '', width: 120, height: 80 });
const art = (row: Row, toy: PlushId): HTMLElement =>
  ({
    'farbe:neon': () => picture('neonfarben' satisfies PictureId),
    'druck:pixel': () => photo(printImage('pixel')),
    'geste:lotte': () => photo(assetUrl('portraits/lotte.webp')),
    'deko:pluesch': () => plushPicture('krake'),
    tier: () => plushPicture(toy),
    rolle: () => picture('marke')
  })[row]();

/** Lottes Gewinntheke: links wählen, unten eintauschen. Zeichnet sich nach jedem Tausch selbst neu. */
export const prizeCounter = (app: AppPort): HTMLElement => {
  const el = h('div', { class: 'prizes' });
  let row: Row = 'farbe:neon';
  let toy: PlushId | null = null;
  let news = '';
  const owned = (id: Row): boolean => app.save.wallet.unlocked.includes(id) || (id === 'tier' && missingToys(app.save.arcade?.plush).length === 0);
  const swapOf = (): Swap | null => (row === 'rolle' ? 'rolle' : row === 'tier' ? toy && { toy } : { prize: row });
  const draw = (focus = ''): void => {
    const held = app.save.arcade?.tickets ?? 0;
    const open = missingToys(app.save.arcade?.plush);
    if (!toy || !open.includes(toy)) toy = open[0] ?? null;
    const swap = swapOf();
    const price = swap ? ticketsOf(swap) : 0;
    const [name, text] = row === 'rolle' ? [t.roll(ROLL.tokens), t.rollText] : row === 'tier' ? [t.wish, toy ? t.wishText : t.wishDone] : t.list[row];
    const card = (id: Row): HTMLElement => {
      const isOwned = owned(id);
      const cost = id === 'rolle' ? ROLL_TICKETS : id === 'tier' ? 0 : ticketsOf({ prize: id });
      return h('label', { class: `good good--${isOwned ? 'owned' : (cost || WISH_TICKETS[0]) <= held ? 'ready' : 'short'}` },
        h('input', { type: 'radio', name: 'gewinn', value: id, checked: id === row, onchange: () => {
          row = id;
          news = '';
          draw(`input[value="${id}"]`);
        } }),
        h('span', { class: 'good__card' },
          h('span', { class: 'prizes__art' }, art(id, toy ?? 'drache')),
          h('strong', {}, softly(id === 'rolle' ? t.roll(ROLL.tokens) : id === 'tier' ? t.wish : t.list[id][0])),
          h('span', { class: 'good__tag' }, isOwned ? t.got : id === 'tier' ? t.from(WISH_TICKETS[0]) : hallText.lots(cost))));
    };
    const trade = (): void => {
      if (!swap) return;
      let ok = false;
      app.change((save) => void (ok = redeem(save, swap, localDay())));
      if (!ok) return;
      app.sound('jackpot');
      const what = swap === 'rolle' ? t.roll(ROLL.tokens) : 'toy' in swap ? hallText.toy(swap.toy) : t.list[swap.prize][0];
      news = `${t.done(what)}${swap !== 'rolle' && 'prize' in swap ? ` ${t.where[swap.prize]}` : ''}`;
      draw('.prizes__swap button, input:checked');
    };
    el.replaceChildren(
      h('p', { class: 'bar__purse' }, picture('los'), h('b', {}, hallText.lots(held)), picture('marke'), h('b', {}, cabinetText.tokens(app.save.arcade?.tokens ?? 0))),
      h('fieldset', { class: 'shop__goods' }, h('legend', { class: 'sr-only' }, t.pick), ...ROWS.map(card)),
      h('div', { class: 'prizes__swap', 'aria-live': 'polite' },
        h('h3', {}, name),
        h('p', {}, news || text),
        row === 'tier' && open.length > 0 && h('div', { class: 'prizes__toys', role: 'group', 'aria-label': t.wish }, ...open.map((id) =>
          h('button', { type: 'button', 'aria-pressed': String(id === toy), 'aria-label': `${hallText.toy(id)}, ${hallText.lots(ticketsOf({ toy: id }))}`, 'data-toy': id, onclick: () => {
            toy = id;
            news = '';
            draw(`[data-toy="${id}"]`);
          } }, plushPicture(id), h('small', {}, String(ticketsOf({ toy: id })))))),
        !swap || owned(row) ? null : price <= held ? button(t.swap(price), trade, 'primary') : h('p', { class: 'prizes__short' }, t.missing(price - held)))
    );
    if (focus) el.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  draw();
  return el;
};
