import { isUnlocked } from '../../game/career/career';
import type { DartSet } from '../../game/darts/catalogue';
import { gearFor, statSources, totals, validPolish, withGear } from '../../game/rpg/gear';
import { NO_PARTS, PARTS, PART_KINDS, PART_SHIFT, partById, partKey, type PartKind, type Parts } from '../../game/rpg/parts';
import { FINISH_LEVEL, MASTER_LEVEL, MAX_POLISH_PER_STAT, TRAIT_LEVEL, TRAIT_UP_LEVEL, polishPoints, setLevel } from '../../game/rpg/setLevel';
import { FINISH_IDS, STAT_IDS, TRAIT_IDS, type SetGear } from '../../game/rpg/state';
import { idleStats } from '../../game/throw/dartEffects';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { rpgDe } from '../texts/rpg.de';
import { lockBox } from './lock';
import { shopStart } from './shop';
import { shopDe } from '../texts/shop.de';
import { traitCard } from './traitCard';

const t = rpgDe.bench;

export interface Bench {
  app: AppPort;
  router: Router;
  set: DartSet;
  /** Angesehene Teile, vielleicht noch nicht gekauft. */
  draft: Parts | null;
  /** Zeigt eine Zusammenstellung am Modell, ohne sie anzubauen. */
  tryOn(parts: Parts | null): void;
  /** Baut Anzeige und Modell neu auf. */
  again(): void;
}

const change = ({ app, set }: Bench, patch: Partial<SetGear>): void => app.change((save) => void (save.rpg = withGear(save, set.id, patch)));

/** Karten mit echten Radiofeldern: Name, darunter was es bewirkt. */
const options = (name: string, label: string, entries: readonly { id: string; title: string; text: string; far?: boolean }[], value: string, onPick: (id: string) => void): HTMLElement =>
  h(
    'fieldset',
    { class: 'options' },
    h('legend', {}, label),
    ...entries.map(({ id, title, text, far }) =>
      h(
        'label',
        { class: far ? 'options__item options__item--far' : 'options__item' },
        h('input', { type: 'radio', name, value: id, checked: id === value, onchange: () => onPick(id) }),
        h('span', {}, h('strong', {}, title), h('small', {}, text))
      )
    )
  );

const NONE = 'ohne';

export const partsTab = (bench: Bench): (Node | null)[] => {
  const { app, router, set, draft } = bench;
  const gear = gearFor(app.save, set.id);
  const shown = draft ?? gear.parts;
  const owned = (id: string | null): boolean => id === null || isUnlocked(app.save.wallet, partKey(id));
  const pick = (kind: PartKind, id: string): void => {
    const next = { ...shown, [kind]: id === NONE ? null : id };
    const usable = PART_KINDS.every((other) => owned(next[other]));
    if (usable) change(bench, { parts: next });
    bench.tryOn(usable ? null : next);
  };
  const missing = PART_KINDS.map((kind) => shown[kind]).find((id) => !owned(id));
  const lock = missing
    ? lockBox(router, app, partKey(missing), () => {
        if (PART_KINDS.every((kind) => owned(shown[kind]))) {
          change(bench, { parts: shown });
          bench.tryOn(null);
        } else bench.again();
      })
    : null;
  const names = (parts: Parts): string => PART_KINDS.flatMap((kind) => (parts[kind] ? [t.parts[parts[kind]]] : [])).join(', ') || t.original;
  const slots = ([0, 1] as const).map((i) => {
    const saved = gear.saved[i];
    const keep = button(t.save, () => {
      change(bench, { saved: i === 0 ? [gear.parts, gear.saved[1]] : [gear.saved[0], gear.parts] });
      bench.again();
    }, 'ghost');
    const load = button(t.load, () => {
      if (saved) change(bench, { parts: saved });
      bench.tryOn(null);
    }, 'ghost');
    [keep, load].forEach((node, k) => node.setAttribute('aria-label', `${t.slot(i + 1)}: ${[t.save, t.load][k]}`));
    load.disabled = saved === null;
    return h('li', {}, h('span', {}, h('strong', {}, t.slot(i + 1)), h('small', {}, saved ? names(saved) : t.empty)), keep, load);
  });
  return [
    lock && h('p', { class: 'note' }, t.tryOn(t.parts[missing as string])),
    lock,
    ...PART_KINDS.map((kind) =>
      options(
        `teil-${kind}`,
        t.kinds[kind],
        [
          { id: NONE, title: t.original, text: t.originalText },
          ...PARTS.filter((part) => part.kind === kind).map(({ id, up, down }) => ({ id, title: t.parts[id], text: t.shift(rpgDe.stats[up], rpgDe.stats[down], PART_SHIFT), far: !owned(id) }))
        ],
        partById(shown[kind])?.id ?? NONE,
        (id) => pick(kind, id)
      )
    ),
    button(shopDe.open, () => {
      shopStart.shelf = 'teil';
      router.go('shop');
    }, 'ghost'),
    h('p', { class: 'note' }, t.softTip),
    h('h3', {}, t.saved),
    h('ul', { class: 'slots' }, ...slots),
    Object.values(shown).some(Boolean) ? button(t.strip, () => {
      change(bench, { parts: { ...NO_PARTS } });
      bench.tryOn(null);
    }, 'ghost') : null
  ];
};

export const polishTab = (bench: Bench): (Node | null)[] => {
  const { app, set } = bench;
  const { level } = setLevel(app.save.setStats?.[set.id]);
  const gear = gearFor(app.save, set.id);
  const polish = validPolish(gear.polish, level);
  const all = polishPoints(level);
  const free = all - polish.length;
  const put = (patch: Partial<SetGear>): void => {
    change(bench, patch);
    bench.again();
  };
  const rows = STAT_IDS.map((id) => {
    const count = polish.filter((entry) => entry === id).length;
    const idle = idleStats(app.save.owner.assist).includes(id);
    const name = rpgDe.stats[id];
    const step = (label: string, text: string, on: boolean, run: () => void): HTMLElement => h('button', { type: 'button', class: 'step-button', 'aria-label': text, disabled: !on, onclick: run }, label);
    const at = polish.lastIndexOf(id);
    return h(
      'li',
      { class: idle ? 'is-idle' : undefined },
      h('span', {}, name, idle && h('small', {}, rpgDe.lens.idle)),
      step('−', t.less(name), count > 0, () => put({ polish: polish.filter((_, i) => i !== at) })),
      h('strong', {}, count > 0 ? `+${count}` : '0'),
      step('+', t.more(name), free > 0 && count < MAX_POLISH_PER_STAT, () => put({ polish: [...polish, id] }))
    );
  });
  const from = (needed: number, title: string, node: () => Node): Node[] => (level >= needed ? [node()] : [h('div', { class: 'later' }, h('strong', {}, title), h('small', {}, t.from(needed)))]);
  return [
    h('p', { class: 'note' }, t.points(free, all)),
    h('ul', { class: 'polish' }, ...rows),
    ...from(FINISH_LEVEL, t.finish, () =>
      options('veredelung', t.finish, [{ id: NONE, title: t.none, text: t.noFinish }, ...FINISH_IDS.map((id) => ({ id, title: t.finishes[id], text: t.finishText[id] }))], gear.finish ?? NONE, (id) => put({ finish: FINISH_IDS.find((entry) => entry === id) ?? null }))
    ),
    ...from(TRAIT_LEVEL, t.trait, () =>
      options('eigenart', t.trait, [{ id: NONE, title: t.none, text: t.noTrait }, ...TRAIT_IDS.map((id) => ({ id, title: t.traits[id][0], text: t.traits[id][1] }))], gear.trait ?? NONE, (id) => put({ trait: TRAIT_IDS.find((entry) => entry === id) ?? null }))
    ),
    level >= TRAIT_LEVEL && gear.trait ? traitCard(gear.trait, { ...set.stats, ...totals(statSources(app.save, set)) }, app.save.owner.assist, level >= TRAIT_UP_LEVEL) : null,
    ...from(MASTER_LEVEL, t.master, () => h('div', { class: 'later later--done' }, h('strong', {}, t.master), h('small', {}, t.masterText)))
  ];
};
