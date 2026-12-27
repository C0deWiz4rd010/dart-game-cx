import { recordOf } from '../album/rivals';
import { errandById, errandsOf } from '../extras/errands';
import type { SaveV2 } from '../save/schema';

/** Woran sich jemand in der Bar erinnert: noch nie gesehen, geschlagen worden, gewonnen, drei Siege in Folge, eine starke Aufnahme gegen sich, ein Turniersieg, die Krone. */
export type Memory = 'first' | 'beaten' | 'won' | 'slump' | 'big' | 'cup' | 'crown';

/** Ab so vielen Punkten in einer Aufnahme spricht man noch danach darüber. */
export const BIG_VISIT = 100;

/** Wer schon einen Auftrag vergeben hat, kennt einen. */
const hasTalked = (save: Pick<SaveV2, 'errands'>, id: string): boolean => {
  const { open, done } = errandsOf(save);
  return (done[id] ?? 0) > 0 || open.some((entry) => errandById(entry.id)?.from === id);
};

/** Es zählt nur das letzte Match. `null`, wenn es mit dieser Figur nichts zu tun hatte. */
export const memoryOf = (save: Pick<SaveV2, 'album' | 'career' | 'errands'>, id: string): Memory | null => {
  const last = save.album?.last;
  // Den Pokal hat die ganze Kneipe gesehen.
  if (last?.cup) return last.cup === 'krone' ? 'crown' : 'cup';
  const { met, slump = 0 } = recordOf(save, id);
  if (last?.id !== id) return met === 0 && !hasTalked(save, id) ? 'first' : null;
  if (!last.won && slump >= 3) return 'slump';
  if ((last.big ?? 0) >= BIG_VISIT) return 'big';
  return last.won ? 'beaten' : 'won';
};
