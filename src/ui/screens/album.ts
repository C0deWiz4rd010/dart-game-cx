import { ARCADE_RIVALS } from '../../game/ai/roster';
import { CARD_IDS, STAGES, cardMatch, cardOpponent, isStageOpen, knowledge, quirksOf, recordOf, rimOf, rivalShare, whereToMeet, type Stage } from '../../game/album/rivals';
import { isCollected, rarityOf, setShare, throwersOf } from '../../game/album/sets';
import { cardCoins } from '../../game/career/career';
import { DART_SETS, dartSetById, type DartSet } from '../../game/darts/catalogue';
import { emptySetStats, setQuotes } from '../../game/darts/setStats';
import { dressedSet, statSources } from '../../game/rpg/gear';
import { setLevel } from '../../game/rpg/setLevel';
import { STAT_IDS } from '../../game/rpg/state';
import { assetUrl } from '../../game/three/assets';
import { DartStage } from '../../game/three/DartStage';
import { MedalStage } from '../../game/three/MedalStage';
import { hasMedal, medalById, MEDALS, type Medal } from '../../game/album/medals';
import { prefersReducedMotion } from '../a11y/motion';
import { button, facts, h, selectField } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { radar, type StatValues } from '../radar';
import type { Router } from '../router';
import { strings } from '../strings';
import { albumText as t } from '../texts/album';
import { careerText } from '../texts/career';
import { rpgText } from '../texts/rpg';
import { extrasText } from '../texts/extras';
import { isSide, isSideDone } from '../../game/tale/sides';
import { keepsake } from '../tale/sideCard';
import { errandOffer } from './errandCard';
import { face } from './face';
import { coasterShelf, findShelf, medalShelf, type Shelf } from './albumShelf';
import { createFrame, type FramedScreen } from './frame';
import { levelBar } from './levelBar';
import { lockBox } from './lock';
import { statistics } from './workshop';
import { quoted } from '../../i18n/lang';

export type Tab = keyof typeof t.tabs;
type Filter = keyof typeof t.filters;
const TABS = Object.keys(t.tabs) as Tab[];
const ALONE = '';

/** Welcher Reiter beim nächsten Öffnen vorn liegt. */
export const albumStart: { tab: Tab | null } = { tab: null };

export const mottoOf = (id: string): string => careerText.opponents[id] ?? strings.rivals[id]?.text ?? '';
const isArcade = (id: string): boolean => ARCADE_RIVALS.some((rival) => rival.id === id);
const setPicture = (id: string): HTMLElement => h('img', { src: assetUrl(`dart/${id}-bild.webp`), alt: '', width: 120, height: 80, loading: 'lazy' });

/** Sammelalbum: Übersicht zum Blättern und je Eintrag eine eigene Seite. */
export const createAlbum = (router: Router, app: AppPort): FramedScreen => {
  let tab: Tab = 'sets';
  let filter: Filter = 'all';
  let query = '';
  /** Aufgeschlagener Eintrag, `null` in der Übersicht. */
  let open: string | null = null;
  let against = ALONE;
  let stage3d: DartStage | MedalStage | null = null;
  let stage: Stage = 1;
  const box = h('div', { class: 'stack album' });

  const isMet = (id: string): boolean => knowledge(recordOf(app.save, id)) > 0;
  const nameOf = (id: string): string => shelves[tab].nameOf(id);
  const has = (id: string): boolean => shelves[tab].has(id);
  const all = (): readonly string[] => shelves[tab].ids;
  const listed = (): string[] => all().filter((id) => (filter === 'all' || has(id) === (filter === 'got')) && nameOf(id).toLowerCase().includes(query.trim().toLowerCase()));

  // --- Übersicht ---------------------------------------------------------------

  const sticker = (id: string): HTMLElement => {
    const got = has(id);
    const look = shelves[tab].look(id, got);
    return h(
      'li',
      {},
      h(
        'button',
        { type: 'button', class: `sticker ${look.mark}${got ? '' : ' sticker--open'}`, 'data-id': id, 'aria-label': [nameOf(id), got ? look.note : t.set.missing, look.spoken].filter(Boolean).join(', '), onclick: () => show(id) },
        look.image,
        // Weiche Trennstelle für das einzige Wort, das nicht auf die Karte passt
        h('strong', {}, nameOf(id).replace('Haifisch', 'Haifisch\u00AD')),
        look.note ? h('small', {}, look.note) : null
      )
    );
  };

  const overview = (): Node[] => {
    const grid = h('ul', { class: 'album__page' });
    const none = h('p', { class: 'note', role: 'status' });
    const fill = (): void => {
      const ids = listed();
      const { group } = shelves[tab];
      let last = '';
      grid.replaceChildren(
        ...ids.flatMap((id) => {
          const head = group?.(id) ?? '';
          const fresh = head !== last;
          last = head;
          return [...(fresh ? [h('li', { class: 'album__row' }, h('h2', {}, head))] : []), sticker(id)];
        })
      );
      grid.hidden = ids.length === 0;
      none.textContent = ids.length === 0 ? t.nothing : '';
    };
    const share = Math.floor(shelves[tab].share() * 100);
    const label = t.progress(all().filter(has).length, all().length, share);
    const search = h('input', { type: 'search', value: query, placeholder: t.search, 'aria-label': t.search, autocomplete: 'off', maxLength: 20, oninput: () => {
      query = search.value;
      fill();
    } });
    fill();
    return [
      tabs(),
      h('div', { class: 'album__share' }, h('progress', { max: 100, value: share, 'aria-label': label }), h('small', {}, label)),
      h(
        'div',
        { class: 'album__tools' },
        search,
        h('select', { 'aria-label': t.filter, onchange: (event: Event) => {
          filter = (event.target as HTMLSelectElement).value as Filter;
          fill();
        } }, ...(Object.keys(t.filters) as Filter[]).map((id) => h('option', { value: id, selected: id === filter }, t.filters[id])))
      ),
      none,
      grid
    ];
  };

  const tabs = (): HTMLElement =>
    h(
      'fieldset',
      { class: 'tabs' },
      h('legend', { class: 'sr-only' }, t.title),
      ...TABS.map((id) =>
        h('label', {}, h('input', { type: 'radio', name: 'album', value: id, checked: id === tab, onchange: () => {
          tab = id;
          query = '';
          draw();
          box.querySelector<HTMLInputElement>('.tabs input:checked')?.focus({ preventScroll: true });
        } }), h('span', {}, t.tabs[id]))
      )
    );

  // --- Pfeil -------------------------------------------------------------------

  const valuesOf = (set: DartSet): StatValues => {
    const sources = statSources(app.save, set);
    return Object.fromEntries(STAT_IDS.map((id) => [id, sources[id].total])) as StatValues;
  };

  const versus = (one: DartSet, two: DartSet): HTMLElement => {
    const [a, b] = [valuesOf(one), valuesOf(two)];
    const perDart = (set: DartSet): number => setQuotes(app.save.setStats?.[set.id] ?? emptySetStats()).pointsPerDart ?? 0;
    const level = (set: DartSet): number => setLevel(app.save.setStats?.[set.id]).level;
    const row = (name: string, x: number, y: number, text: (n: number) => string = String, better = true): HTMLElement =>
      h('tr', {}, h('td', { class: better && x > y ? 'up' : undefined }, text(x)), h('th', { scope: 'row' }, name), h('td', { class: better && y > x ? 'up' : undefined }, text(y)));
    const head = (set: DartSet): HTMLElement => h('th', { scope: 'col', class: isCollected(app.save, set.id) ? undefined : 'is-open' }, setPicture(set.id), set.name);
    return h(
      'table',
      { class: 'versus' },
      h('thead', {}, h('tr', {}, head(one), h('td'), head(two))),
      h(
        'tbody',
        {},
        ...STAT_IDS.map((id) => row(rpgText.stats[id], a[id], b[id])),
        row(strings.dart.weight, one.stats.weightG, two.stats.weightG, strings.dart.grams, false),
        row(t.set.level, level(one), level(two)),
        row(strings.dart.record.perDart, perDart(one), perDart(two), (n) => (n === 0 ? '–' : strings.number(n)))
      )
    );
  };

  const setPage = (id: string): (Node | null)[] => {
    const set = dartSetById(id);
    const got = isCollected(app.save, id);
    const other = against && against !== id ? dartSetById(against) : null;
    const throwers = throwersOf(id).map((who) =>
      isMet(who)
        ? h('button', { type: 'button', class: 'thrower', onclick: () => jump('rivals', who) }, face(cardOpponent(who).portrait, cardOpponent(who).name), cardOpponent(who).name)
        : h('span', { class: 'thrower thrower--open' }, face(null, ''), t.set.stranger)
    );
    return [
      h('p', { class: `seal seal--${rarityOf(id)}` }, t.rarity[rarityOf(id)]),
      got ? levelBar(setLevel(app.save.setStats?.[id])) : null,
      h('p', { class: 'note' }, set.story),
      lockBox(router, app, `set:${id}`, draw),
      throwers.length > 0 ? h('div', {}, h('h3', {}, t.set.throwers), ...throwers) : null,
      h(
        'div',
        {},
        h('h3', {}, strings.dart.values),
        radar(valuesOf(set), other ? valuesOf(other) : undefined),
        selectField(t.set.compare, { [ALONE]: t.set.alone, ...Object.fromEntries(DART_SETS.filter((entry) => entry.id !== id).map((entry) => [entry.id, entry.name])) }, other ? against : ALONE, (value) => {
          against = value;
          draw();
          box.querySelector<HTMLSelectElement>('.field select')?.focus({ preventScroll: true });
        }),
        other ? versus(set, other) : facts([...STAT_IDS.map((stat) => [rpgText.stats[stat], String(valuesOf(set)[stat])] as const), [strings.dart.weight, strings.dart.grams(set.stats.weightG)]])
      ),
      got ? h('div', {}, h('h3', {}, strings.dart.record.title), statistics(app, set)) : null
    ];
  };

  // --- Gegner ------------------------------------------------------------------

  const rivalPage = (id: string): (Node | null)[] => {
    const r = t.rival;
    const record = recordOf(app.save, id);
    const known = knowledge(record);
    const where = h('p', { class: 'note' }, r.where[whereToMeet(id)]);
    if (known === 0) return [where];
    const opponent = cardOpponent(id);
    const rim = rimOf(record);
    if (!isStageOpen(record, stage)) stage = 1;
    const go = button(r.rematch, () => {
      const match = cardMatch(app.save, id, stage);
      if (match) app.playCareer(match.id);
    }, 'primary');
    go.classList.add('sticky');
    const errand = errandOffer(app, id, draw);
    const dart = dartSetById(opponent.dart);
    return [
      h('p', { class: `seal seal--rim${rim}` }, r.rim[rim]),
      h('p', {}, mottoOf(id)),
      where,
      facts([
        [r.strength, careerText.strength(opponent.strength)],
        [r.record, r.won(record.won, record.lost)],
        [r.high, record.high > 0 ? String(record.high) : '–'],
        [r.own, record.own > 0 ? String(record.own) : '–']
      ]),
      h('button', { type: 'button', class: 'thrower thrower--dart', onclick: () => jump('sets', dart.id) }, setPicture(dart.id), h('span', {}, h('small', {}, r.dart), dart.name)),
      h('div', {}, h('h3', {}, r.quirks), known >= 2 ? h('ul', { class: 'quirks' }, ...quirksOf(id).map((quirk) => h('li', {}, t.quirks[quirk]))) : h('p', { class: 'note' }, r.quirksOpen)),
      h('div', {}, h('h3', {}, r.story), h('p', { class: known >= 3 ? 'story' : 'note' }, known >= 3 ? t.stories[id] : r.storyOpen(3 - record.won))),
      h(
        'fieldset',
        { class: 'options options--stages' },
        h('legend', {}, r.rematch),
        ...STAGES.map((n) => {
          const free = isStageOpen(record, n);
          const coins = cardCoins(app.save, id, n);
          return h(
            'label',
            { class: free ? 'options__item' : 'options__item options__item--far' },
            h('input', { type: 'radio', name: 'stufe', value: String(n), checked: n === stage, disabled: !free, onchange: () => {
              stage = n;
              void preview();
            } }),
            h('span', {}, h('strong', {}, r.stage(n)), h('small', {}, free ? r.stageNote(cardOpponent(id, n).strength, coins, record.stages[n - 1] > 0) : r.stageLocked((n - 1) as Stage)))
          );
        })
      ),
      isSide(id) && isSideDone(app.save.career, id) ? keepsake(id) : null,
      errand.text || errand.action ? h('div', { class: 'album__errand' }, h('h3', {}, extrasText.errands.title), errand.says ? h('p', {}, quoted(errand.says)) : null, h('p', { class: 'note' }, errand.text ?? errand.action?.text ?? ''), errand.action ? button(errand.action.label, errand.action.run, 'ghost') : null) : null,
      go
    ];
  };

  const shelves: Record<Tab, Shelf> = {
    sets: {
      ids: DART_SETS.map(({ id }) => id),
      nameOf: (id) => dartSetById(id).name,
      has: (id) => isCollected(app.save, id),
      share: () => setShare(app.save),
      look: (id, got) => ({ mark: `sticker--${rarityOf(id)}`, image: setPicture(id), note: got ? rpgText.level(setLevel(app.save.setStats?.[id]).level) : t.rarity[rarityOf(id)] }),
      page: setPage
    },
    rivals: {
      ids: CARD_IDS,
      nameOf: (id) => (isMet(id) ? cardOpponent(id).name : t.unknown),
      has: isMet,
      share: () => rivalShare(app.save),
      look: (id, got) => {
        const rim = rimOf(recordOf(app.save, id));
        return { mark: `sticker--rim${rim}`, image: face(got ? cardOpponent(id).portrait : null, cardOpponent(id).name), note: got ? careerText.strength(cardOpponent(id).strength) : '', spoken: got ? t.rival.rim[rim] : undefined };
      },
      page: rivalPage
    },
    medals: medalShelf(app, () => draw()),
    coasters: coasterShelf(app),
    finds: findShelf(app)
  };

  // --- Seite -------------------------------------------------------------------

  const page = (id: string): Node[] => {
    const ids = all();
    const turn = (by: number) => (): void => {
      open = ids[(ids.indexOf(id) + by + ids.length) % ids.length];
      stage = 1;
      draw();
      box.querySelectorAll<HTMLButtonElement>('.album__head button')[by < 0 ? 0 : 1].focus({ preventScroll: true });
    };
    const arrow = (side: 'left' | 'right', label: string, by: number): HTMLElement => h('button', { type: 'button', class: 'round', 'aria-label': label, title: label, onclick: turn(by) }, icon(side));
    return [
      h('div', { class: 'album__head' }, arrow('left', t.previous, -1), h('h2', { tabIndex: -1, 'aria-live': 'polite' }, nameOf(id)), arrow('right', t.next, 1)),
      ...shelves[tab].page(id).filter((node): node is Node => node !== null)
    ];
  };

  /** Der zuletzt verliehene Orden, sonst der erste. */
  const newest = (): Medal => {
    const { achievements } = app.save;
    const own = MEDALS.filter(({ id }) => id in achievements);
    return own.reduce<Medal | null>((best, medal) => (best && achievements[best.id] >= achievements[medal.id] ? best : medal), null) ?? MEDALS[0];
  };

  const preview = async (): Promise<void> => {
    const { view } = screen;
    const calm = prefersReducedMotion(app.save.settings.reducedMotion);
    const set = tab === 'sets' ? dartSetById(open ?? app.save.owner.dart.barrelId) : null;
    const medal = tab === 'medals' ? medalById(open ?? '') ?? newest() : null;
    view.classList.toggle('is-open', (set !== null && !isCollected(app.save, set.id)) || (medal !== null && !hasMedal(app.save, medal.id)));
    if (!set || !(stage3d instanceof DartStage)) {
      if (!medal || !(stage3d instanceof MedalStage)) {
        stage3d?.dispose();
        stage3d = null;
      }
    }
    if (medal) {
      app.preview(null);
      stage3d ??= new MedalStage(view, calm);
      return (stage3d as MedalStage).show(medal, !hasMedal(app.save, medal.id));
    }
    if (tab === 'coasters' || tab === 'finds') return app.preview(null);
    if (!set) {
      const known = open !== null && isMet(open);
      const match = known ? cardMatch(app.save, open as string, stage) ?? undefined : undefined;
      return app.preview(match?.opponent ?? null, match, open !== null && isArcade(open) ? 'soft' : 'steel');
    }
    app.preview(null);
    stage3d ??= new DartStage(view, calm);
    await (stage3d as DartStage).show(dressedSet(app.save, set.id));
  };

  const draw = (): void => {
    screen.el.classList.toggle('album--page', open !== null);
    screen.el.classList.toggle('album--model', tab === 'sets' || tab === 'medals');
    screen.el.classList.toggle('album--flat', tab === 'coasters' || tab === 'finds');
    box.replaceChildren(...(open === null ? overview() : page(open)));
    screen.dock();
    void preview();
  };

  const scroller = (): HTMLElement => box.parentElement as HTMLElement;
  let scrolled = 0;
  const close = (): void => {
    const last = open;
    open = null;
    draw();
    scroller().scrollTop = scrolled;
    box.querySelector<HTMLElement>(`[data-id="${last}"]`)?.focus({ preventScroll: true });
  };
  /** Zurück schließt zuerst die Seite. */
  const show = (id: string): void => {
    scrolled = scroller().scrollTop;
    open = id;
    stage = 1;
    router.cover(close);
    draw();
    scroller().scrollTop = 0;
    box.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };
  const jump = (to: Tab, id: string): void => {
    tab = to;
    query = '';
    filter = 'all';
    open = id;
    stage = 1;
    draw();
    scroller().scrollTop = 0;
    box.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };

  const screen: FramedScreen = createFrame(router, 'album', t.title, () => [box], {
    onEnter: () => {
      open = null;
      if (albumStart.tab) {
        tab = albumStart.tab;
        filter = 'all';
        query = '';
        albumStart.tab = null;
      }
      draw();
    },
    onLeave: () => {
      stage3d?.dispose();
      stage3d = null;
    }
  });
  return screen;
};
