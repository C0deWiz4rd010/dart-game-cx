import { DECOR, type DecorId } from '../../game/bar/decor';
import { UNLOCKS, buy } from '../../game/career/career';
import { SHELF_IDS, goodOf, newGoods, seenShelf, shelf, type Good, type ShelfId } from '../../game/career/shop';
import { avatarOf, avatarSpec } from '../../game/characters/avatar';
import { winClip } from '../../game/characters/gestures';
import { dartSetById } from '../../game/darts/catalogue';
import { TEST_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import { dressedSet, gearFor, statSources, totals, trialGear, withGear } from '../../game/rpg/gear';
import { PART_SHIFT, partById, type Part, type Parts } from '../../game/rpg/parts';
import { STAT_IDS } from '../../game/rpg/state';
import { banded } from '../../game/rpg/wear';
import { AvatarStage } from '../../game/three/AvatarStage';
import { DartStage } from '../../game/three/DartStage';
import { assetUrl } from '../../game/three/assets';
import { prefersReducedMotion } from '../a11y/motion';
import { button, h, seal } from '../dom';
import { coinChip, pictureUrl } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { barDe } from '../texts/bar.de';
import { careerDe } from '../texts/career.de';
import { rpgDe } from '../texts/rpg.de';
import { shopDe as t } from '../texts/shop.de';
import { createFrame, type FramedScreen } from './frame';

const signed = (n: number): string => (n > 0 ? `+${n}` : `−${-n}`);

/** Wo der Laden aufgeht, z. B. am Regal mit den Teilen. */
export const shopStart: { shelf: ShelfId | null } = { shelf: null };

const imageOf = ({ shelf: at, key }: Good): string =>
  ({
    set: () => assetUrl(`dart/${key}-bild.webp`),
    teil: () => assetUrl(`dart/teile/${key}.webp`),
    flight: () => assetUrl(`dart/teile/${key}.webp`),
    outfit: () => assetUrl(`portraits/teile/outfit-${key}.webp`),
    geste: () => assetUrl(`portraits/${key}.webp`),
    deko: () => pictureUrl(`deko-${key}`)
  })[at]();

const titleOf = ({ id, shelf: at, key }: Good): string => (at === 'set' ? dartSetById(key).name : (careerDe.unlockName(id) ?? key));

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
    const isDart = good.shelf === 'set' || part !== null;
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
      const set = part ? worn().id : good.key;
      void darts.show(dressedSet(app.save, set, { ...gearFor(app.save, set), ...(part && { parts: partsWith(part) }) }));
    } else if (isFigure) {
      const isNew = !figure;
      figure ??= new AvatarStage(figureHost, calm);
      const { avatar, handedness, posture } = app.save.owner;
      const look = avatarOf('owner', avatar);
      const stage = figure;
      stage.focus(good.shelf === 'geste' ? 'party' : 'body', isNew);
      void stage.show(banded({ ...avatarSpec(good.shelf === 'outfit' ? { ...look, outfit: Number(good.key) } : look, handedness), posture }, app.save)).then(() => {
        if (stage === figure) stage.play(good.shelf === 'geste' ? winClip(good.key) : 'good');
      });
    } else {
      photo.src = imageOf(good);
    }
  };

  const isUsed = ({ shelf: kind, key }: Good): boolean => {
    const { owner } = app.save;
    const part = partById(key);
    if (kind === 'set') return worn().id === key;
    if (part) return gearFor(app.save, worn().id).parts[part.kind] === part.id;
    if (kind === 'outfit') return avatarOf('owner', owner.avatar).outfit === Number(key);
    return kind === 'geste' && owner.gesture === key;
  };
  const take = (good: Good): void => {
    const { shelf: kind, key } = good;
    const part = partOf(good);
    if (kind === 'deko') return router.go('bar');
    app.change((save) => {
      if (kind === 'set') save.owner.dart.barrelId = key;
      else if (part) save.rpg = withGear(save, worn().id, { parts: partsWith(part) });
      else if (kind === 'outfit') save.owner.avatar = { ...structuredClone(avatarOf('owner', save.owner.avatar)), outfit: Number(key) };
      else save.owner.gesture = key;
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
        h(
          'ul',
          { class: 'shop__stats' },
          ...STAT_IDS.map((id) => {
            const change = after[id] - before[id];
            return h('li', {}, h('span', {}, rpgDe.stats[id]), h('b', {}, String(after[id])), change !== 0 && h('small', { class: change > 0 ? 'up' : 'down' }, signed(change)));
          })
        )
      ];
    }
    if (good.shelf === 'deko') {
      const [, says] = barDe.shop.decor[good.key as DecorId];
      return [h('p', {}, says), h('p', {}, DECOR.find(({ id }) => id === good.key)?.site ? t.arcade : t.pub)];
    }
    return [h('p', {}, good.shelf === 'outfit' ? t.outfit : t.gesture)];
  };

  const screen: FramedScreen = createFrame(
    router,
    'shop',
    t.title,
    (refresh) => {
      const goods = shelf(app.save, at);
      if (!goods.some(({ id }) => id === shown)) shown = goods[0].id;
      const tag = (good: Good): string =>
        good.state === 'owned' ? t.owned : good.isPrize ? t.prize : careerDe.coins(good.price);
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
        const price = careerDe.coins(good.price);
        const main =
          good.state === 'ready'
            ? button(t.buy(price), () => {
                app.change((save) => void (save.wallet = buy(save, good.id) ?? save.wallet));
                app.tell(t.bought(name));
                again();
              }, 'primary')
            : good.state === 'owned'
              ? isUsed(good)
                ? part ? button(t.bench, () => router.go('workshop')) : null
                : button(t.use[good.shelf], () => {
                    take(good);
                    if (good.shelf !== 'deko') again();
                  }, 'primary')
              : button(good.state === 'short' ? t.earn : careerDe.toCareer, () => router.go('career'));
        const status =
          good.state === 'owned' ? (isUsed(good) ? t.inUse[good.shelf] : t.owned)
            : good.state === 'locked' ? `${careerDe.shop.needs(good.needs)}. ${good.isPrize ? t.prizeText : price}`
              : good.state === 'short' ? `${price}. ${t.missing(careerDe.coins(good.missing))}` : '';
        const test = good.shelf === 'set' || part ? button(t.test, () => {
          const set = part ? worn().id : good.key;
          const parts = part ? partsWith(part) : gearFor(app.save, set).parts;
          app.play({ format: TEST_FORMAT, seats: [{ ...humanSeat(app.save.owner.name, 'owner'), gear: trialGear(app.save, set, parts), trial: parts }] });
        }, 'ghost') : null;
        foot.replaceChildren(
          h('h2', {}, name, part && h('small', {}, rpgDe.bench.shift(rpgDe.stats[part.up], rpgDe.stats[part.down], PART_SHIFT))),
          ...effect(good).filter((node) => node !== null),
          ...(status ? [h('p', { class: `shop__status shop__status--${good.state}` }, status)] : []),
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
        h('legend', { class: 'sr-only' }, t.goods),
        ...goods.map((good) =>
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
              h('strong', {}, titleOf(good)),
              h('span', { class: 'good__tag' }, tag(good)),
              fresh.has(good.id) && good.state !== 'owned' && h('i', { class: 'good__new' }, t.isNew)
            )
          )
        )
      );
      describe();
      present(goodNow());
      return [tabs, grid, foot];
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
