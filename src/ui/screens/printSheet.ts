import { UNLOCKS, buy, isUnlocked } from '../../game/career/career';
import { goodOf, type Good } from '../../game/career/shop';
import { INKS, INK_IDS, MAX_LETTERS, NEON_INKS, NEON_KEY, PRINT_IDS, isPrintId, lettersOf, printKey, printOf, type FlightPrint, type InkId, type PrintId } from '../../game/darts/print';
import { gearFor } from '../../game/rpg/gear';
import type { SaveV2 } from '../../game/save/schema';
import { button, h } from '../dom';
import { careerText } from '../texts/career';
import { rpgText } from '../texts/rpg';
import { shopText } from '../texts/shop';
import { change, type Bench } from './bench';
import { printImage, setImage, softly } from './goods';

const t = rpgText.print;
const NONE = 'ohne';

/** Ware zum Muster, `null` für die vier freien. */
const goodFor = (save: SaveV2, id: PrintId): Good | null => {
  const unlock = UNLOCKS.find((entry) => entry.id === printKey(id));
  return unlock ? goodOf(save, unlock) : null;
};
const isMine = (save: SaveV2, id: PrintId): boolean => (goodFor(save, id)?.state ?? 'owned') === 'owned';

/** Flight selbst gestalten: Muster, zwei Farben, Buchstaben. Am Modell sieht man jede Änderung sofort. */
export const printSheet = (bench: Bench): (Node | null)[] => {
  const { app, router, set } = bench;
  const { save } = app;
  const { print: fitted = null } = gearFor(save, set.id);
  const shown = bench.print ?? fitted;
  const put = (next: FlightPrint | null): void => {
    if (next && !isMine(app.save, next.motif)) return bench.tryPrint(next);
    change(bench, { print: next ?? undefined });
    bench.tryPrint(null);
  };

  const cards = h(
    'fieldset',
    { class: 'shop__goods' },
    h('legend', { class: 'sr-only' }, t.pick),
    ...[null, ...PRINT_IDS].map((id) => {
      const good = id && goodFor(save, id);
      const isOwned = !good || good.state === 'owned';
      return h(
        'label',
        { class: `good good--${good?.state ?? 'owned'}` },
        h('input', { type: 'radio', name: 'druck', value: id ?? NONE, checked: id === (shown?.motif ?? null), onchange: () => put(id && { ...printOf(id), text: shown?.text ?? '' }) }),
        h(
          'span',
          { class: 'good__card' },
          id ? h('span', { class: 'piece' }, h('img', { src: printImage(id), alt: '', width: 120, height: 80 })) : h('span', { class: 'piece piece--flight' }, h('img', { src: setImage(set.id), alt: '', width: 240, height: 160 })),
          h('strong', {}, id ? softly(t.motifs[id]) : t.stock),
          h('span', { class: 'good__tag' }, !isOwned && good ? careerText.coins(good.price) : id === (fitted?.motif ?? null) ? rpgText.bench.isFitted : rpgText.bench.own)
        )
      );
    })
  );
  if (!shown) return [cards, h('p', { class: 'note' }, t.text)];

  const good = goodFor(save, shown.motif);
  const inks = (name: 'ground' | 'main'): HTMLElement => {
    const other = name === 'ground' ? 'main' : 'ground';
    const pick = (id: InkId): void =>
      // Dieselbe Farbe für beides tauscht die beiden, sonst wäre das Muster weg.
      put({ ...shown, [name]: id, ...(shown[other] === id && { [other]: shown[name] }) });
    return h(
      'fieldset',
      { class: 'inks' },
      h('legend', {}, t[name]),
      // Neonfarben erst, wenn Lotte sie herausgerückt hat
      ...INK_IDS.filter((id) => !NEON_INKS.includes(id) || isUnlocked(save.wallet, NEON_KEY)).map((id) =>
        h('label', { title: t.inks[id] }, h('input', { type: 'radio', name: `farbe-${name}`, value: id, checked: shown[name] === id, 'aria-label': t.inks[id], onchange: () => pick(id) }), h('span', { style: `--farbe:${INKS[id]}` }))
      )
    );
  };
  const letters = h(
    'label',
    { class: 'letters' },
    h('span', {}, t.letters, h('small', {}, t.lettersHint)),
    h('input', {
      type: 'text', name: 'buchstaben', value: shown.text, maxlength: MAX_LETTERS, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, enterkeyhint: 'done',
      onchange: (event: Event) => put({ ...shown, text: lettersOf((event.target as HTMLInputElement).value) }),
      onkeydown: (event: KeyboardEvent) => {
        if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
      }
    })
  );
  const name = t.motifs[shown.motif];
  const foot = good && good.state !== 'owned' && h(
    'section',
    { class: 'shop__foot', 'aria-live': 'polite' },
    h('h2', {}, name),
    h('p', { class: `shop__status shop__status--${good.state}` },
      good.state === 'locked' ? `${careerText.shop.needs(good.needs)}. ${careerText.coins(good.price)}` : good.state === 'short' ? shopText.missing(careerText.coins(good.missing)) : t.tryOn(name)),
    h(
      'div',
      { class: 'shop__buttons' },
      good.state === 'ready'
        ? button(shopText.buy(careerText.coins(good.price)), () => {
            app.change((next) => void (next.wallet = buy(next, good.id) ?? next.wallet));
            app.tell(shopText.bought(name));
            put(shown);
          }, 'primary')
        : button(good.state === 'short' ? shopText.earn : careerText.toCareer, () => router.go('career'))
    )
  );
  return [cards, inks('ground'), inks('main'), letters, h('p', { class: 'note' }, t.text), foot || null];
};

/** Umschalter zwischen Form und Druck, nur beim Flight. */
export const sheetSwitch = (bench: Bench): HTMLElement =>
  h(
    'fieldset',
    { class: 'tabs tabs--small' },
    h('legend', { class: 'sr-only' }, t.choose),
    ...(['form', 'print'] as const).map((id) => h('label', {}, h('input', { type: 'radio', name: 'blatt', value: id, checked: bench.sheet === id, onchange: () => bench.setSheet(id) }), h('span', {}, t[id])))
  );

export const isPrintGood = ({ id, key }: Good): PrintId | null => (id.startsWith('druck:') && isPrintId(key) ? key : null);
