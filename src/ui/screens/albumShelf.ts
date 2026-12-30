import type { Medal } from '../../game/album/medals';
import { hasMedal, honourOf, MAX_PINS, medalById, MEDALS, medalShare, withPin } from '../../game/album/medals';
import { COASTERS, COASTER_ROWS, coasterById, coasterShare, coastersOf, hasCoaster } from '../../game/album/coasters';
import { PLUSH, plushById, type PlushId } from '../../game/arcade/plush';
import { CANS, type CanId } from '../../game/arcade/vending';
import { button, h } from '../dom';
import { canPicture, plushPicture } from '../hallPicture';
import { coasterPicture, medalPicture } from '../medalPicture';
import type { AppPort } from '../port';
import { coasterText } from '../texts/coasters';
import { careerText } from '../texts/career';
import { medalText } from '../texts/medals';
import { greiferText } from '../texts/greifer';
import { hallText } from '../texts/hall';
import { quoted } from '../../i18n/lang';

/** Ein Reiter des Albums. */
export interface Shelf {
  ids: readonly string[];
  nameOf(id: string): string;
  has(id: string): boolean;
  share(): number;
  /** Rand, Bild und Zeile unter dem Namen. */
  look(id: string, got: boolean): { mark: string; image: HTMLElement; note: string; spoken?: string };
  page(id: string): (Node | null)[];
  /** Überschrift der Gruppe, zu der ein Eintrag gehört. */
  group?(id: string): string;
}

const bar = (have: number, goal: number, label: string): HTMLElement => {
  const text = medalText.progress(have, goal);
  return h('div', { class: 'album__share' }, h('progress', { max: goal, value: Math.min(have, goal), 'aria-label': `${label}: ${text}` }), h('small', {}, text));
};

const isSecret = ({ group }: Medal): boolean => group === 'geheim';

export const medalShelf = (app: AppPort, redraw: () => void): Shelf => {
  const has = (id: string): boolean => hasMedal(app.save, id);
  const medal = (id: string): Medal => medalById(id) as Medal;
  /** Tragen: bis zu drei Orden und ein Titel. */
  const wearing = (id: string): HTMLElement => {
    const honour = honourOf(app.save);
    const title = medalText.titleOf(id);
    const pinned = honour.pins.includes(id);
    const set = (next: typeof honour, at: number): void => {
      app.change((save) => void (save.honour = next));
      redraw();
      document.querySelectorAll<HTMLElement>('.wearing button')[at]?.focus({ preventScroll: true });
    };
    return h(
      'div',
      { class: 'wearing' },
      button(pinned ? medalText.unpin : medalText.pin, () => set(withPin(honour, id), 0), pinned ? 'ghost' : 'primary'),
      button(honour.title === id ? medalText.unwear : medalText.wear(title), () => set({ ...honour, title: honour.title === id ? null : id }, 1), honour.title === id ? 'ghost' : undefined),
      h('p', { class: 'note', role: 'status' }, medalText.pinNote(honour.pins.length, MAX_PINS))
    );
  };
  return {
    ids: MEDALS.map(({ id }) => id),
    has,
    nameOf: (id) => (has(id) || !isSecret(medal(id)) ? medalText.nameOf(id) : medalText.secret),
    share: () => medalShare(app.save),
    group: (id) => medalText.groups[medal(id).group],
    look: (id) => ({ mark: `sticker--${medal(id).metal}`, image: medalPicture(id), note: medalText.metals[medal(id).metal] }),
    page: (id) => {
      const entry = medal(id);
      const got = has(id);
      const hidden = isSecret(entry) && !got;
      const [have, goal] = entry.progress(app.save);
      return [
        h('p', { class: `seal seal--${entry.metal}` }, `${medalText.metals[entry.metal]} · ${medalText.groups[entry.group]}`),
        h('p', { class: 'album__lead' }, hidden ? medalText.hints[id] : medalText.list[id][1]),
        got ? h('p', { class: 'note' }, medalText.since(app.save.achievements[id])) : hidden ? null : bar(have, goal, medalText.nameOf(id)),
        hidden ? null : h('p', { class: 'note' }, `${medalText.grants}: ${quoted(medalText.titleOf(id))}`),
        got ? wearing(id) : null
      ];
    }
  };
};

export const coasterShelf = (app: AppPort): Shelf => {
  const has = (id: string): boolean => hasCoaster(app.save, id);
  const rowOf = (id: string): (typeof COASTER_ROWS)[number] => COASTER_ROWS.find(({ coasters }) => coasters.some((entry) => entry.id === id)) ?? COASTER_ROWS[0];
  return {
    ids: COASTERS.map(({ id }) => id),
    has,
    nameOf: coasterText.nameOf,
    share: () => coasterShare(app.save),
    group: (id) => coasterText.rows[rowOf(id).id],
    look: (id) => ({ mark: 'sticker--coaster', image: coasterPicture(id), note: '' }),
    page: (id) => {
      const source = coasterById(id)?.source;
      const row = rowOf(id);
      const { found, paid } = coastersOf(app.save);
      const { unlock, coins } = row.prize;
      const [have, goal] = source?.kind === 'lohn' ? source.progress(app.save) : [0, 0];
      const big = coasterPicture(id);
      big.classList.add('coaster--big');
      if (!has(id)) big.classList.add('is-open');
      return [
        big,
        h('p', { class: 'seal' }, coasterText.source[source?.kind ?? 'lohn']),
        h('p', { class: 'album__lead' }, coasterText.textOf(id)),
        has(id) ? h('p', { class: 'note' }, coasterText.since(found[id])) : goal > 0 ? bar(have, goal, coasterText.nameOf(id)) : null,
        h(
          'div',
          {},
          h('h3', {}, coasterText.rows[row.id]),
          h('div', { class: 'coasters' }, ...row.coasters.map((entry) => {
            const small = coasterPicture(entry.id);
            if (!has(entry.id)) small.classList.add('is-open');
            return small;
          })),
          h('p', { class: 'note' }, `${medalText.count(row.coasters.filter((entry) => has(entry.id)).length, row.coasters.length)} · ${paid.includes(row.id) ? coasterText.paid : coasterText.prize(unlock ? coasterText.prizes[unlock] : careerText.coins(coins))}`)
        )
      ];
    }
  };
};

const isCan = (id: string): id is CanId => (CANS as readonly string[]).includes(id);

/** Fundstücke aus der Spielhalle: Plüschtiere und Dosen. */
export const findShelf = (app: AppPort): Shelf => {
  const ids: readonly string[] = [...PLUSH.map(({ id }) => id), ...CANS];
  const t = hallText.album;
  const countOf = (id: string): number => (isCan(id) ? app.save.arcade?.cans?.[id] : app.save.arcade?.plush?.[id as PlushId]) ?? 0;
  const imageOf = (id: string): HTMLElement => (isCan(id) ? canPicture(id) : plushPicture(id as PlushId));
  const [nameOf, lineOf] = [0, 1].map((at) => (id: string): string => (isCan(id) ? hallText.cans[id] : greiferText.toys[id as PlushId])[at]);
  const has = (id: string): boolean => countOf(id) > 0;
  return {
    ids,
    has,
    nameOf,
    share: () => ids.filter(has).length / ids.length,
    group: (id) => t.groups[isCan(id) ? 'cans' : 'plush'],
    look: (id, got) => ({ mark: `sticker--find${isCan(id) ? '' : ` sticker--rim${plushById(id as PlushId).tier + 1}`}`, image: imageOf(id), note: got && countOf(id) > 1 ? `× ${countOf(id)}` : '' }),
    page: (id) => {
      const big = imageOf(id);
      big.classList.add('find--big');
      if (!has(id)) big.classList.add('is-open');
      return [
        big,
        h('p', { class: 'seal' }, t.groups[isCan(id) ? 'cans' : 'plush']),
        has(id) ? h('p', { class: 'album__lead' }, lineOf(id)) : null,
        h('p', { class: 'note' }, has(id) ? t.count(countOf(id)) : isCan(id) ? t.canFrom : t.plushFrom)
      ];
    }
  };
};
