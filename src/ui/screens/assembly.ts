import { UNLOCKS, buy } from '../../game/career/career';
import { goodOf } from '../../game/career/shop';
import type { FlightPrint } from '../../game/darts/print';
import { PIECES, type PieceId } from '../../game/darts/assembly';
import { gearFor, statSources, totals } from '../../game/rpg/gear';
import { NO_PARTS, PARTS, PART_KINDS, PART_SHIFT, partById, partKey, type PartKind, type Parts } from '../../game/rpg/parts';
import { button, h } from '../dom';
import { strings } from '../strings';
import { careerText } from '../texts/career';
import { rpgText } from '../texts/rpg';
import { shopText } from '../texts/shop';
import { change, type Bench } from './bench';
import { partImage, printImage, setImage, softly, statChips } from './goods';
import { printSheet, sheetSwitch } from './printSheet';
import { shopStart } from './shop';

const t = rpgText.bench;
const NONE = 'ohne';

/** Bild des Teils. Das eigene Teil eines Sets ist ein Ausschnitt aus dessen Bild. */
const picture = (set: string, piece: PieceId, part: string | null, print: FlightPrint | null = null): HTMLElement =>
  print && !part
    ? h('span', { class: 'piece' }, h('img', { src: printImage(print.motif), alt: '', width: 120, height: 80 }))
    : part
    ? h('span', { class: 'piece' }, h('img', { src: partImage(part), alt: '', width: 120, height: 80 }))
    : h('span', { class: `piece piece--${piece}` }, h('img', { src: setImage(set), alt: '', width: 240, height: 160 }));

/** Darts zusammenbauen: oben ein Teil wählen, darunter liegen die passenden, unten steht, was sich ändert. */
export const partsTab = (bench: Bench): (Node | null)[] => {
  const { app, router, set, draft, piece } = bench;
  const { save } = app;
  const gear = gearFor(save, set.id);
  const shown = draft ?? gear.parts;
  const print = bench.print ?? gear.print ?? null;
  const goodFor = (id: string) => goodOf(save, UNLOCKS.find((unlock) => unlock.id === partKey(id)) ?? UNLOCKS[0]);
  const owned = (id: string | null): boolean => id === null || goodFor(id).state === 'owned';
  const nameOf = (id: string | null): string => (id ? t.parts[id] : t.original);
  const fit = (parts: Parts, kind: PartKind | null): void => {
    const usable = PART_KINDS.every((other) => owned(parts[other]));
    if (usable) change(bench, { parts });
    bench.tryOn(usable ? null : parts, kind);
  };

  const slots = h(
    'fieldset',
    { class: 'places' },
    h('legend', { class: 'sr-only' }, t.pickPiece),
    ...PIECES.map((id) => {
      const part = id === 'barrel' ? null : shown[id];
      return h(
        'label',
        {},
        h('input', { type: 'radio', name: 'platz', value: id, checked: id === piece, onchange: () => bench.setPiece(id) }),
        h('span', {}, picture(set.id, id, part, id === 'flight' ? print : null), h('strong', {}, t.pieces[id]), h('small', {}, id === 'barrel' ? set.name : id === 'flight' && print && !part ? rpgText.print.motifs[print.motif] : nameOf(part)))
      );
    })
  );

  const kind = piece === 'barrel' ? null : piece;
  const fitted = kind && shown[kind];
  const cards = kind && h(
    'fieldset',
    { class: 'shop__goods' },
    h('legend', { class: 'sr-only' }, t.fitting(t.kinds[kind])),
    ...[null, ...PARTS.filter((part) => part.kind === kind)].map((part) => {
      const id = part?.id ?? null;
      const good = id ? goodFor(id) : null;
      const tag = good && good.state !== 'owned' ? careerText.coins(good.price) : id === gear.parts[kind] ? t.isFitted : t.own;
      return h(
        'label',
        { class: `good good--${good?.state ?? 'owned'}` },
        h('input', { type: 'radio', name: `teil-${kind}`, value: id ?? NONE, checked: id === fitted, onchange: () => fit({ ...shown, [kind]: id }, kind) }),
        h(
          'span',
          { class: 'good__card' },
          picture(set.id, kind, id),
          h('span', { class: 'good__name' }, h('strong', {}, softly(nameOf(id))), h('small', {}, part ? t.shift(rpgText.stats[part.up], rpgText.stats[part.down], PART_SHIFT) : t.stock)),
          h('span', { class: 'good__tag' }, tag)
        )
      );
    })
  );

  const now = totals(statSources(save, set, { ...gear, parts: shown }));
  /** Verglichen wird mit dem, was gerade angebaut ist, sonst mit dem Original. */
  const other: Parts = draft ? gear.parts : kind ? { ...shown, [kind]: null } : { ...NO_PARTS };
  const before = totals(statSources(save, set, { ...gear, parts: other }));
  const missing = PART_KINDS.map((id) => shown[id]).find((id) => !owned(id)) ?? null;
  const good = missing ? goodFor(missing) : null;
  const price = good ? careerText.coins(good.price) : '';
  const main = good && missing
    ? good.state === 'ready'
      ? button(shopText.buy(price), () => {
          app.change((next) => void (next.wallet = buy(next, good.id) ?? next.wallet));
          app.tell(shopText.bought(nameOf(missing)));
          fit(shown, partById(missing)?.kind ?? null);
        }, 'primary')
      : button(good.state === 'short' ? shopText.earn : careerText.toCareer, () => router.go('career'))
    : button(shopText.open, () => {
        shopStart.shelf = piece === 'flight' ? 'flight' : 'teil';
        router.go('shop');
      });
  const part = kind && partById(shown[kind]);
  const foot = h(
    'section',
    { class: 'shop__foot', 'aria-live': 'polite' },
    h('h2', {}, kind ? nameOf(fitted) : set.name),
    h('p', {}, kind ? (part || draft ? t.versus(draft ? nameOf(gear.parts[kind]) : t.original) : t.originalText) : t.barrelText(strings.dart.grips[set.grip.pattern], strings.dart.grams(set.stats.weightG))),
    statChips(now, before),
    good && h('p', { class: `shop__status shop__status--${good.state}` },
      good.state === 'locked' ? `${careerText.shop.needs(good.needs)}. ${price}` : good.state === 'short' ? `${price}. ${shopText.missing(careerText.coins(good.missing))}` : t.tryOn(nameOf(missing))),
    h('div', { class: 'shop__buttons' }, main, button(shopText.test, () => bench.test(shown), 'ghost'))
  );

  if (piece === 'flight' && bench.sheet === 'print') return [slots, sheetSwitch(bench), ...printSheet(bench)];

  const names = (parts: Parts): string => PART_KINDS.flatMap((id) => (parts[id] ? [nameOf(parts[id])] : [])).join(', ') || t.original;
  const saved = ([0, 1] as const).map((i) => {
    const kept = gear.saved[i];
    const keep = button(t.save, () => {
      change(bench, { saved: i === 0 ? [gear.parts, gear.saved[1]] : [gear.saved[0], gear.parts] });
      bench.again();
    }, 'ghost');
    const load = button(t.load, () => kept && fit(kept, null), 'ghost');
    [keep, load].forEach((node, k) => node.setAttribute('aria-label', `${t.slot(i + 1)}: ${[t.save, t.load][k]}`));
    load.disabled = kept === null;
    return h('li', {}, h('span', {}, h('strong', {}, t.slot(i + 1)), h('small', {}, kept ? names(kept) : t.empty)), keep, load);
  });
  return [
    slots,
    piece === 'flight' ? sheetSwitch(bench) : null,
    cards,
    kind === 'tip' ? h('p', { class: 'note' }, t.softTip) : null,
    foot,
    h('h3', {}, t.saved),
    h('ul', { class: 'slots' }, ...saved),
    Object.values(shown).some(Boolean) ? button(t.strip, () => fit({ ...NO_PARTS }, null), 'ghost') : null
  ];
};
