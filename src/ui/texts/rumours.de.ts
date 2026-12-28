import { albumOf, recordOf } from '../../game/album/rivals';
import type { Talk } from '../../game/bar/Chatter';
import { BIG_VISIT } from '../../game/bar/memory';
import type { FigureId } from '../../game/characters/figures';
import type { SaveV2 } from '../../game/save/schema';

type Lines = Talk['lines'];

/** Was man über das letzte Match tuschelt. `{r}` ist der Gegner, `{n}` die stärkste Aufnahme. */
const ABOUT: Record<'cup' | 'crown' | 'big' | 'won' | 'lost' | 'row', readonly Lines[]> = {
  crown: [
    [[0, 'Da kommt die Krone zur Tür rein.'], [1, 'Benimm dich. Majestät hat Durst.']],
    [[0, 'Kronenmeister. Aus unserer Kneipe!'], [1, 'Ich sag allen, ich hab es gewusst.'], [0, 'Hast du nicht.']]
  ],
  cup: [
    [[0, 'Unsere Stadt hat einen neuen Meister.'], [1, 'Steht da vorn und tut ganz normal.']],
    [[0, 'Hast du das Finale gesehen?'], [1, 'Durch die Finger. Ich war so nervös.']]
  ],
  big: [
    [[0, 'Die {n} vorhin! Gesehen?'], [1, 'Gehört. Drei Mal Holz, dann Stille.']],
    [[0, '{n} mit drei Pfeilen.'], [1, 'Dafür brauch ich einen ganzen Abend.']]
  ],
  won: [
    [[0, '{r} hat verloren.'], [1, 'Psst. Da vorn steht der Grund.']],
    [[0, 'Wer hat {r} geschlagen?'], [1, 'Schau unauffällig nach vorn.'], [0, 'Das war nicht unauffällig.']],
    [[0, 'Der Wurf wird langsam richtig gut.'], [1, 'Sag das nicht so laut, sonst steigt der Preis.']]
  ],
  lost: [
    [[0, 'Gegen {r} hat es nicht gereicht.'], [1, 'Die Pfeile brauchen nur ein bisschen Zeit.']],
    [[0, 'Knappe Sache, vorhin.'], [1, 'Beim nächsten Mal klappt das. Wetten?']],
    [[0, 'Soll ich was Aufmunterndes sagen?'], [1, 'Lieber ein Glas hinstellen. Hilft immer.']]
  ],
  row: [
    [[0, 'Schon {v} Siege gegen {r}. Unheimlich.'], [1, 'Ich spiel heute lieber Karten.']]
  ]
};

/** Bei einem Titel stoßen alle an, die ein Glas haben. */
const CHEERS: Lines = [[0, 'Auf unseren Champion!'], [1, 'Hoch die Gläser!']];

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
  const list = ABOUT[kind].map((lines, i) => talk(lines, i));
  return last.cup ? [talk(CHEERS, list.length, true), ...list] : list.slice(0, 2);
};
