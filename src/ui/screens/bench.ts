import type { DartSet } from '../../game/darts/catalogue';
import type { FlightPrint } from '../../game/darts/print';
import { gearFor, statSources, totals, validPolish, withGear } from '../../game/rpg/gear';
import type { PieceId } from '../../game/darts/assembly';
import type { PartKind, Parts } from '../../game/rpg/parts';
import { FINISH_LEVEL, MASTER_LEVEL, MAX_POLISH_PER_STAT, TRAIT_LEVEL, TRAIT_UP_LEVEL, polishPoints, setLevel } from '../../game/rpg/setLevel';
import { FINISH_IDS, STAT_IDS, TRAIT_IDS, type SetGear } from '../../game/rpg/state';
import { idleStats } from '../../game/throw/dartEffects';
import { h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { rpgText } from '../texts/rpg';
import { traitCard } from './traitCard';

const t = rpgText.bench;

export interface Bench {
  app: AppPort;
  router: Router;
  set: DartSet;
  /** Angesehene Teile, vielleicht noch nicht gekauft. */
  draft: Parts | null;
  /** Angesehener Druck, der noch nicht gekauft ist. */
  print: FlightPrint | null;
  /** Beim Flight: Form wählen oder bedrucken. */
  sheet: 'form' | 'print';
  setSheet(sheet: 'form' | 'print'): void;
  tryPrint(print: FlightPrint | null): void;
  /** Welches Teil gerade gewählt ist. */
  piece: PieceId;
  setPiece(piece: PieceId): void;
  /** Zeigt eine Zusammenstellung am Modell, ohne sie anzubauen. Mit `fitted` schraubt sich dieses Teil sichtbar fest. */
  tryOn(parts: Parts | null, fitted: PartKind | null): void;
  /** Baut Anzeige und Modell neu auf. */
  again(): void;
  /** Fünf Probewürfe mit diesen Teilen. */
  test(parts: Parts): void;
}

export const change = ({ app, set }: Bench, patch: Partial<SetGear>): void => app.change((save) => void (save.rpg = withGear(save, set.id, patch)));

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
    const name = rpgText.stats[id];
    const step = (label: string, text: string, on: boolean, run: () => void): HTMLElement => h('button', { type: 'button', class: 'step-button', 'aria-label': text, disabled: !on, onclick: run }, label);
    const at = polish.lastIndexOf(id);
    return h(
      'li',
      { class: idle ? 'is-idle' : undefined },
      h('span', {}, name, idle && h('small', {}, rpgText.lens.idle)),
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
