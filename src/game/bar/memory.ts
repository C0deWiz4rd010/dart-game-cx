import { recordOf } from '../album/rivals';
import type { SaveV2 } from '../save/schema';

/** Woran sich jemand in der Bar erinnert: noch nie gesehen, geschlagen worden, gewonnen, drei Siege in Folge, eine starke Aufnahme gegen sich, ein Turniersieg. */
export type Memory = 'first' | 'beaten' | 'won' | 'slump' | 'big' | 'cup';

/** Ab so vielen Punkten in einer Aufnahme spricht man noch danach darüber. */
export const BIG_VISIT = 100;

/** Es zählt nur das letzte Match. `null`, wenn es mit dieser Figur nichts zu tun hatte. */
export const memoryOf = (save: Pick<SaveV2, 'album' | 'career'>, id: string): Memory | null => {
  const last = save.album?.last;
  // Den Pokal hat die ganze Kneipe gesehen.
  if (last?.cup) return 'cup';
  const { met, slump = 0 } = recordOf(save, id);
  if (last?.id !== id) return met === 0 ? 'first' : null;
  if (!last.won && slump >= 3) return 'slump';
  if ((last.big ?? 0) >= BIG_VISIT) return 'big';
  return last.won ? 'beaten' : 'won';
};
