import { shirtStars } from '../../game/rpg/lift';
import { rpgOf } from '../../game/rpg/player';
import { DECOR, type DecorId } from '../../game/bar/decor';
import { UNLOCKS, buy } from '../../game/career/career';
import { SHELF_IDS, goodOf, newGoods, seenShelf, shelf, type Good, type ShelfId } from '../../game/career/shop';
import { siftBy } from '../../game/rpg/sift';
import { avatarOf, avatarSpec } from '../../game/characters/avatar';
import { winClip } from '../../game/characters/gestures';
import { dartSetById } from '../../game/darts/catalogue';
import { printOf } from '../../game/darts/print';
import { dressedSet, gearFor, statSources, totals, withGear } from '../../game/rpg/gear';
import { PART_SHIFT, partById, type Part, type Parts } from '../../game/rpg/parts';
import { adorned } from '../../game/rpg/wear';
import { AvatarStage } from '../../game/three/AvatarStage';
import { DartStage } from '../../game/three/DartStage';
import { prefersReducedMotion } from '../a11y/motion';
import { button, h, seal } from '../dom';
import { coinChip } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { barText } from '../texts/bar';
import { careerText } from '../texts/career';
import { rpgText } from '../texts/rpg';
import { shopText as t } from '../texts/shop';
import { createFrame, type FramedScreen } from './frame';
import { sift, siftBar, siftNote } from './siftBar';
import { isPrintGood } from './printSheet';
import { imageOf, softly, statChips, titleOf, tryThrow, wayTo } from './goods';

/** Farbe für eigene Muster. Benutzt wird sie an der Werkbank. */
const isInk = ({ id }: Good): boolean => id.startsWith('farbe:');

/** Wo der Laden aufgeht, z. B. am Regal mit den Teilen. */
export const shopStart: { shelf: ShelfId | null } = { shelf: null };

/** Der Laden: Regale mit allem, was es gibt, davor die Bühne zum Ansehen. Gekauft wird wie überall mit `buy`. */
export const createShop = (router: Router, app: AppPort): FramedScreen => {
  let at: ShelfId = 'set';
  let shown = '';
  /** Neu war es beim Hereinkommen. Sobald man davorsteht, merkt sich der Spielstand, dass man es kennt. */
  let fresh = new Set<string>();
  let darts: DartStage | null = null;
  let figure: AvatarStage | null = null;
  const dartHost = h('div', { class: 'shop__stage' });
  const figureHost = h('div', { class: 'shop__stage' });
  const photo = h('img', { alt: '', width: 480, height: 330 });
  const photoHost = h('div', { class: 'shop__stage shop__photo' }, h('span', {}, photo));

  const worn = () => dartSetById(app.save.owner.dart.barrelId);
  const partOf = ({ key }: Good): Part | null => partById(key);
  const partsWith = (part: Part): Parts => ({ ...gearFor(app.save, worn().id).parts, [part.kind]: part.id });
  const goodNow = (): Good => goodOf(app.save, UNLOCKS.find(({ id }) => id === shown) ?? UNLOCKS[0]);

  /** Stellt die Ware auf die Bühne. Es läuft immer nur eine. */
  const present = (good: Good): void => {
    const calm = prefersReducedMotion(app.save.settings.reducedMotion);
    const part = partOf(good);
    const print = isPrintGood(good);
    const isDart = good.shelf === 'set' || part !== null || print !== null;
    const isFigure = good.shelf === 'outfit' || good.shelf === 'geste';
    dartHost.hidden = !isDart;
    figureHost.hidden = !isFigure;
    photoHost.hidden = isDart || isFigure;
    if (!isDart) {
      darts?.dispose();
      darts = null;
    }
    if (!isFigure) {
      figure?.dispose();
      figure = null;
    }
    if (isDart) {
      darts ??= new DartStage(dartHost, calm);
      const set = good.shelf === 'set' ? good.key : worn().id;
      void darts.show(dressedSet(app.save, set, { ...gearFor(app.save, set), ...(part && { parts: partsWith(part) }), ...(print && { print: printOf(print) }) }));
    } else if (isFigure) {
      const isNew = !figure;
      figure ??= new AvatarStage(figureHost, calm);
      const { avatar, handedness, posture } = app.save.owner;
      const look = avatarOf('owner', avatar);
      const stage = figure;
      stage.focus(good.shelf === 'geste' ? 'party' : 'body', isNew);
      void stage.show(adorned({ ...avatarSpec(good.shelf === 'outfit' ? { ...look, outfit: Number(good.key) } : look, handedness, shirtStars(rpgOf(app.save))), posture }, app.save)).then(() => {
        if (stage === figure) stage.play(good.shelf === 'geste' ? winClip(good.key) : 'good');
      });
    } else {
      photo.src = imageOf(good);
    }
  };

  const isUsed = (good: Good): boolean => {
    const { shelf: kind, key } = good;
    const { owner } = app.save;
    if (isPrintGood(good)) return gearFor(app.save, worn().id).print?.motif === key;
    const part = partById(key);
    if (kind === 'set') return worn().id === key;
    if (part) return gearFor(app.save, worn().id).parts[part.kind] === part.id;
    if (kind === 'outfit') return avatarOf('owner', owner.avatar).outfit === Number(key);
    return kind === 'geste' && owner.gesture === key;
  };
  const take = (good: Good): void => {
    const { shelf: kind, key } = good;
    const part = partOf(good);
    const print = isPrintGood(good);
    if (kind === 'deko') return router.go('bar');
    app.change((save) => {
      if (kind === 'set') save.owner.dart.barrelId = key;
      else if (print) save.rpg = withGear(save, worn().id, { print: printOf(print) });
      else if (part) save.rpg = withGear(save, worn().id, { parts: partsWith(part) });
      else if (kind === 'outfit') save.owner.avatar = { ...structuredClone(avatarOf('owner', save.owner.avatar)), outfit: Number(key) };
      else if (kind === 'geste') save.owner.gesture = key;
    });
  };

  /** Was es bringt: Werte im Vergleich oder ein Satz. */
  const effect = (good: Good): (Node | null)[] => {
    const part = partOf(good);
    if (good.shelf === 'set' || part) {
      const mine = worn();
      const before = totals(statSources(app.save, mine));
      const set = part ? mine : dartSetById(good.key);
      const after = totals(statSources(app.save, set, { ...gearFor(app.save, set.id), ...(part && { parts: partsWith(part) }) }));
      return [
        h('p', {}, part ? t.onSet(mine.name) : set === mine ? set.story : t.versus(mine.name)),
        statChips(after, before)
      ];
    }
    if (isPrintGood(good) || isInk(good)) return [h('p', {}, rpgText.print.onShop)];
    if (good.shelf === 'deko') {
      const [, says] = barText.shop.decor[good.key as DecorId];
      return [h('p', {}, says), h('p', {}, DECOR.find(({ id }) => id === good.key)?.site ? t.arcade : t.pub)];
    }
    return [h('p', {}, good.shelf === 'outfit' ? t.outfit : t.gesture)];
  };

  const screen: FramedScreen = createFrame(
    router,
    'shop',
    t.title,
    (refresh) => {
      const onShelf = (): Good[] => (at === 'set' ? siftBy(shelf(app.save, at), ({ key }) => dartSetById(key), app.save, sift.by) : shelf(app.save, at));
      const goods = onShelf();
      if (!goods.some(({ id }) => id === shown)) shown = goods[0].id;
      const tag = (good: Good): string =>
        good.state === 'owned' ? t.owned : good.isPrize ? t.prize : careerText.coins(good.price);
      const foot = h('section', { class: 'shop__foot', 'aria-live': 'polite' });
      /** Nach Kauf oder Anlegen neu, der Fokus bleibt auf dem nächsten Knopf. */
      const again = (): void => {
        const { scrollTop } = grid.parentElement as HTMLElement;
        refresh();
        const body = screen.el.querySelector<HTMLElement>('.screen__body');
        if (body) body.scrollTop = scrollTop;
        screen.el.querySelector<HTMLElement>('.shop__foot button')?.focus({ preventScroll: true });
      };
      const describe = (): void => {
        const good = goodNow();
        const part = partOf(good);
        const name = titleOf(good);
        const price = careerText.coins(good.price);
        const main =
          good.state === 'ready'
            ? button(t.buy(price), () => {
                app.change((save) => void (save.wallet = buy(save, good.id) ?? save.wallet));
                const isWorn = app.save.wearBought === true && good.shelf !== 'deko';
                if (isWorn && !isInk(good)) take(good);
                app.tell(isWorn ? t.boughtAndUsed(name) : t.bought(name));
                again();
              }, 'primary')
            : good.state === 'owned'
              ? isInk(good)
                ? button(t.bench, () => router.go('workshop'), 'primary')
                : isUsed(good)
                ? part || isPrintGood(good) ? button(t.bench, () => router.go('workshop')) : null
                : button(t.use[good.shelf], () => {
                    take(good);
                    if (good.shelf !== 'deko') again();
                  }, 'primary')
              : wayTo(router, app, good);
        const status =
          good.state === 'owned' ? (isUsed(good) ? t.inUse[good.shelf] : t.owned)
            : good.state === 'locked' ? `${careerText.shop.needs(good.needs)}.${good.needs === 'lose' ? '' : ` ${good.isPrize ? t.prizeText : price}`}`
              : good.state === 'short' ? `${price}. ${t.missing(careerText.coins(good.missing))}` : '';
        const test = good.shelf === 'set' || part ? button(t.test, () => {
          const set = part ? worn().id : good.key;
          const parts = part ? partsWith(part) : gearFor(app.save, set).parts;
          tryThrow(app, set, parts);
        }, 'ghost') : null;
        // Der Haken bleibt gesetzt, bis man ihn wieder wegnimmt.
        const atOnce = good.state === 'ready' && good.shelf !== 'deko' && h(
          'label',
          { class: 'shop__once' },
          h('input', { type: 'checkbox', checked: app.save.wearBought === true, onchange: (event: Event) => {
            const { checked } = event.target as HTMLInputElement;
            app.change((save) => {
              if (checked) save.wearBought = true;
              else delete save.wearBought;
            });
          } }),
          h('span', {}, t.atOnce[good.shelf])
        );
        foot.replaceChildren(
          h('h2', {}, name, part && h('small', {}, rpgText.bench.shift(rpgText.stats[part.up], rpgText.stats[part.down], PART_SHIFT))),
          ...effect(good).filter((node) => node !== null),
          ...(status ? [h('p', { class: `shop__status shop__status--${good.state}` }, status)] : []),
          ...(atOnce ? [atOnce] : []),
          h('div', { class: 'shop__buttons' }, main, test)
        );
      };
      const tabs = h(
        'fieldset',
        { class: 'tabs shop__tabs' },
        h('legend', { class: 'sr-only' }, t.pick),
        ...SHELF_IDS.map((id) =>
          h('label', {}, h('input', { type: 'radio', name: 'regal', value: id, checked: id === at, onchange: () => {
            at = id;
            shown = '';
            enterShelf();
            refresh();
            (screen.el.querySelector<HTMLElement>('.screen__body') as HTMLElement).scrollTop = 0;
            screen.el.querySelector<HTMLInputElement>('.shop__tabs input:checked')?.focus({ preventScroll: true });
          } }), h('span', {}, t.shelves[id], id !== at && shelf(app.save, id).some(({ id: good }) => fresh.has(good)) && seal(t.isNew)))
        )
      );
      const grid = h(
        'fieldset',
        { class: `shop__goods shop__goods--${at}` },
        h('legend', { class: 'sr-only' }, t.goods)
      );
      const fill = (list: readonly Good[]): void => grid.replaceChildren(
        grid.children[0],
        ...list.map((good) =>
          h(
            'label',
            { class: `good good--${good.state}` },
            h('input', { type: 'radio', name: 'ware', value: good.id, checked: good.id === shown, onchange: () => {
              shown = good.id;
              describe();
              present(good);
            } }),
            h(
              'span',
              { class: 'good__card' },
              h('img', { src: imageOf(good), alt: '', width: 120, height: 80, loading: 'lazy' }),
              h('strong', {}, softly(titleOf(good))),
              at === 'set' && sift.by && h('small', { class: 'good__stat' }, siftNote(app.save, dartSetById(good.key), sift.by)),
              h('span', { class: 'good__tag' }, tag(good)),
              fresh.has(good.id) && good.state !== 'owned' && h('i', { class: 'good__new' }, t.isNew)
            )
          )
        )
      );
      fill(goods);
      /** Nach dem Ordnen liegt das Beste vorn und gleich in der Auslage. */
      const sieve = at === 'set' ? siftBar(() => {
        const list = onShelf();
        shown = list[0].id;
        fill(list);
        describe();
        present(goodNow());
      }, false) : null;
      describe();
      present(goodNow());
      return [tabs, sieve, grid, foot];
    },
    {
      headEnd: () => coinChip(app.save.wallet.coins),
      onEnter: () => app.preview(null),
      onLeave: () => {
        darts?.dispose();
        figure?.dispose();
        darts = figure = null;
      }
    }
  );
  screen.view.append(dartHost, figureHost, photoHost);

  /** Was in diesem Regal liegt, kennt man ab jetzt. */
  const enterShelf = (): void => {
    const known = seenShelf(app.save, at);
    if (known.length !== app.save.shopSeen?.length) app.change((save) => void (save.shopSeen = known));
  };
  const { enter } = screen;
  screen.enter = () => {
    if (shopStart.shelf) {
      at = shopStart.shelf;
      shown = '';
      shopStart.shelf = null;
    }
    fresh = new Set(newGoods(app.save).map(({ id }) => id));
    enterShelf();
    enter?.();
  };
  return screen;
};
