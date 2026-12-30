import { choose } from '../../i18n/lang';
import { albumOf, recordOf } from '../../game/album/rivals';
import type { Talk } from '../../game/bar/Chatter';
import { BIG_VISIT } from '../../game/bar/memory';
import type { FigureId } from '../../game/characters/figures';
import type { SaveV2 } from '../../game/save/schema';
import { rumoursDe } from './rumours.de';
import { rumoursEn } from './rumours.en';

type Lines = Talk['lines'];

const { about, cheers } = choose(rumoursDe, rumoursEn);

/** Zwei bis drei kurze Gespräche über das letzte Match. Wer selbst dabei war, redet nicht über sich. */
export const rumours = (save: Pick<SaveV2, 'album' | 'career'>, present: readonly FigureId[], names: (id: string) => string): Talk[] => {
  const last = albumOf(save).last;
  if (!last) return [];
  const { won } = recordOf(save, last.id);
  const kind = last.cup === 'krone' ? 'crown' : last.cup ? 'cup' : (last.big ?? 0) >= BIG_VISIT ? 'big' : last.won ? (won >= 5 ? 'row' : 'won') : 'lost';
  const others = present.filter((id) => id !== last.id);
  if (others.length < 2) return [];
  const fill = (lines: Lines): Lines => lines.map(([turn, text]) => [turn, text.replace('{r}', names(last.id)).replace('{n}', String(last.big ?? 0)).replace('{v}', String(won))] as const);
  // Nach jeder Partie reden andere Leute und andere Zeilen zuerst.
  const day = recordOf(save, last.id).met;
  const talk = (lines: Lines, i: number, toast = false): Talk => ({ who: [others[(day + i) % others.length], others[(day + i + 1) % others.length]], lines: fill(lines), about: true, ...(toast && { toast }) });
  const list = about[kind].map((lines, i) => talk(lines, i));
  return last.cup ? [talk(cheers, list.length, true), ...list] : list.slice(0, 2);
};
