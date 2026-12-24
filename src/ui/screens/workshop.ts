import { UNLOCKS, buy, isAvailable, isUnlocked } from '../../game/career/career';
import { DART_SETS, dartSetById, type DartSet } from '../../game/darts/catalogue';
import { emptySetStats, setQuotes } from '../../game/darts/setStats';
import { assetUrl } from '../../game/three/assets';
import { DartStage } from '../../game/three/DartStage';
import { prefersReducedMotion } from '../a11y/motion';
import { button, h } from '../dom';
import { formatName } from '../hud/matchView';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { careerDe } from '../texts/career.de';
import { createFrame, type FramedScreen } from './frame';

const t = de.dart;
const lockId = (set: DartSet): string => `set:${set.id}`;
const signed = (n: number): string => (n === 0 ? '±0' : n > 0 ? `+${n}` : `−${-n}`);

/** Unter 40 und über 90 wirkt ein Wert nicht mehr, der Balken zeigt genau diesen Bereich. */
const share = (value: number): string => `${((value - 40) / 50) * 100}%`;

const facts = (entries: readonly (readonly [string, string])[]): HTMLElement =>
  h('dl', { class: 'facts' }, ...entries.map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, value))));

const values = (set: DartSet, worn: DartSet): HTMLElement => {
  const compare = set !== worn;
  const row = (name: string, text: string, value: string, change: number, bar: [number, number] | null): HTMLElement =>
    h(
      'li',
      {},
      h('span', { class: 'values__name' }, name, h('small', {}, text)),
      bar &&
        h(
          'span',
          { class: 'values__bar', 'aria-hidden': 'true' },
          h('i', { style: `width:${share(bar[0])}` }),
          compare && h('b', { style: `left:${share(bar[1])}` })
        ),
      h('strong', {}, value, compare && h('small', { class: !bar ? undefined : change > 0 ? 'up' : change < 0 ? 'down' : undefined }, signed(change)))
    );
  return h(
    'ul',
    { class: 'values' },
    ...(Object.keys(t.stats) as (keyof typeof t.stats)[]).map((key) => {
      const [name, text] = t.stats[key];
      return row(name, text, String(set.stats[key]), set.stats[key] - worn.stats[key], [set.stats[key], worn.stats[key]]);
    }),
    row(t.weight, t.weightText, t.grams(set.stats.weightG), set.stats.weightG - worn.stats.weightG, null)
  );
};

const statistics = (app: AppPort, set: DartSet): HTMLElement => {
  const r = t.record;
  const stats = app.save.setStats?.[set.id] ?? emptySetStats();
  if (stats.darts === 0) return h('p', { class: 'note' }, r.empty);
  const quotes = setQuotes(stats);
  const percent = (value: number | null): string => (value === null ? '–' : de.percent(value));
  return facts([
    [r.darts, String(stats.darts)],
    [r.perDart, quotes.pointsPerDart === null ? '–' : de.number(quotes.pointsPerDart)],
    [r.trebles, percent(quotes.trebles)],
    [r.doubles, percent(quotes.doubles)],
    [r.bull, percent(quotes.bull)],
    [r.stuck, percent(quotes.stuck)],
    [r.count180, String(stats.count180)],
    [r.legs, String(stats.legs)],
    ...Object.entries(stats.bestLegs).map(([format, darts]) => [r.best(formatName(format)), r.bestDarts(darts)] as const)
  ]);
};

/** Dart-Sets ansehen, vergleichen und auswählen. Ansehen geht immer, in die Hand nehmen nur, was freigespielt ist. */
export const createWorkshop = (router: Router, app: AppPort): FramedScreen => {
  let stage: DartStage | null = null;
  let shown = DART_SETS[0];
  const worn = (): DartSet => dartSetById(app.save.owner.dart.barrelId);
  const unlocked = (set: DartSet): boolean => isUnlocked(app.save.wallet, lockId(set));

  /** Was man tun muss, um ein gesperrtes Set zu bekommen. */
  const lock = (set: DartSet, done: () => void): HTMLElement | null => {
    const unlock = UNLOCKS.find(({ id }) => id === lockId(set));
    if (!unlock || unlocked(set)) return null;
    const { career, wallet } = app.save;
    const price = careerDe.coins(unlock.price);
    const lines = isAvailable(career, unlock)
      ? [t.price(price, careerDe.coins(wallet.coins)), wallet.coins < unlock.price ? t.earn : null]
      : [`${careerDe.shop.needs(unlock.needs)}.`, t.later(unlock.price > 0 ? price : null)];
    const purchase = button(careerDe.shop.buy, () => {
      app.change((save) => void (save.wallet = buy(save, unlock.id) ?? save.wallet));
      done();
    }, 'primary');
    return h('div', { class: 'lock' }, h('strong', {}, t.locked), ...lines.map((line) => line && h('p', {}, line)), buy(app.save, unlock.id) && purchase);
  };

  const screen: FramedScreen = createFrame(
    router,
    'workshop',
    t.title,
    (refresh) => {
      const again = (): void => {
        refresh();
        centre();
        screen.el.querySelector<HTMLInputElement>('.sets input:checked')?.focus({ preventScroll: true });
      };
      const details = (): Node[] => {
        const mine = worn();
        const take = button(t.take, () => {
          app.change((save) => void (save.owner.dart.barrelId = shown.id));
          again();
        }, 'primary');
        take.classList.add('sticky');
        return [
          h('div', { class: 'bio' }, h('h2', {}, shown.name), h('p', {}, shown.story)),
          lock(shown, again),
          h('div', {}, h('h3', {}, t.values), shown !== mine && h('p', { class: 'note' }, t.versus(mine.name)), values(shown, mine)),
          h('div', {}, h('h3', {}, t.record.title), statistics(app, shown)),
          h(
            'div',
            {},
            h('h3', {}, t.build),
            facts([[t.grip, t.grips[shown.grip.pattern]], [t.tip, t.tips[shown.tip.shape]], [t.flight, t.flights[shown.flight.shape]]])
          ),
          shown !== mine && unlocked(shown) ? take : null
        ].filter((node) => node !== null);
      };
      const box = h('div', { class: 'stack workshop' }, ...details());
      const pick = (set: DartSet): void => {
        shown = set;
        box.replaceChildren(...details());
        void stage?.show(set);
      };
      const strip = h(
        'fieldset',
        { class: 'sets' },
        h('legend', { class: 'sr-only' }, t.sets),
        ...DART_SETS.map((set) =>
          h(
            'label',
            { class: 'sets__item' },
            h('input', { type: 'radio', name: 'dartset', value: set.id, checked: set === shown, onchange: () => pick(set) }),
            h(
              'span',
              { class: unlocked(set) ? 'sets__card' : 'sets__card sets__card--locked' },
              h('img', { src: assetUrl(`dart/${set.id}-bild.webp`), alt: '', width: 120, height: 80, loading: 'lazy' }),
              h('strong', {}, set.name),
              h('small', {}, set === worn() ? t.worn : unlocked(set) ? t.grams(set.stats.weightG) : t.locked)
            )
          )
        )
      );
      return [strip, box];
    },
    {
      onEnter: () => {
        app.preview(null);
        stage ??= new DartStage(screen.view, prefersReducedMotion(app.save.settings.reducedMotion));
        void stage.show(shown);
        centre();
      },
      onLeave: () => {
        stage?.dispose();
        stage = null;
      }
    }
  );

  /** Rückt das gewählte Set in die Mitte der Leiste. */
  const centre = (): void => {
    const strip = screen.el.querySelector<HTMLElement>('.sets');
    const card = strip?.querySelector<HTMLElement>('input:checked')?.parentElement;
    if (strip && card) strip.scrollLeft = card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
  };

  const { enter } = screen;
  screen.enter = () => {
    shown = worn();
    enter?.();
  };
  return screen;
};
