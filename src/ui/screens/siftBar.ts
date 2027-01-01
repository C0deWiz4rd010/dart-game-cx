import type { DartSet } from '../../game/darts/catalogue';
import { SIFTS, siftValue, type SiftBy } from '../../game/rpg/sift';
import type { SaveV2 } from '../../game/save/schema';
import { h } from '../dom';
import { icon } from '../icons';
import { strings } from '../strings';
import { rpgText } from '../texts/rpg';

/** Gilt für Werkbank und Laden zugleich. Wer nach Präzision sucht, will das meist an beiden Orten. */
export const sift: { by: SiftBy | null; mine: boolean } = { by: null, mine: false };

const siftName = (by: SiftBy): string => (by === 'light' || by === 'heavy' ? rpgText.sift[by] : rpgText.stats[by]);

/** Was auf der Karte steht, solange danach geordnet ist. */
export const siftNote = (save: SaveV2, set: DartSet, by: SiftBy): string =>
  by === 'light' || by === 'heavy' ? strings.dart.grams(set.stats.weightG) : `${rpgText.stats[by]} ${siftValue(save, set, by)}`;

const chip = (text: string, isOn: boolean, run: () => void, kind = ''): HTMLElement =>
  h('button', { type: 'button', class: `sift__chip${kind}`, 'aria-pressed': String(isOn), onclick: run }, isOn && icon('check'), text);

/** Eine Zeile zum Ordnen der Pfeile. Noch einmal antippen hebt die Wahl auf. `mine` zeigt den Knopf für die eigenen. */
export const siftBar = (change: () => void, mine: boolean): HTMLElement => {
  const bar = h('div', { class: 'sift', role: 'group', 'aria-label': rpgText.sift.title });
  /** Die gewählte Marke steht immer ganz im Bild. */
  const reveal = (): void => {
    const on = bar.querySelector<HTMLElement>('[aria-pressed="true"]:not(.sift__chip--mine)');
    if (!on) return;
    const frame = bar.getBoundingClientRect();
    const mark = on.getBoundingClientRect();
    bar.scrollLeft += Math.min(0, mark.left - frame.left - 8) + Math.max(0, mark.right - frame.right + 8);
  };
  const draw = (focus = -1): void => {
    const { scrollLeft } = bar;
    bar.replaceChildren(
      ...(mine ? [chip(rpgText.sift.mine, sift.mine, () => {
        sift.mine = !sift.mine;
        change();
        draw(0);
      }, ' sift__chip--mine')] : []),
      ...SIFTS.map((by, i) => chip(siftName(by), sift.by === by, () => {
        sift.by = sift.by === by ? null : by;
        change();
        draw(i + Number(mine));
      }))
    );
    bar.scrollLeft = scrollLeft;
    reveal();
    if (focus >= 0) (bar.children[focus] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  draw();
  // Meldet sich, sobald die Reihe im Bild steht, und wieder nach jedem Drehen.
  new ResizeObserver(reveal).observe(bar);
  return bar;
};
