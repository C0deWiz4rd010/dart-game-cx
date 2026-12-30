import { choose } from '../../i18n/lang';
import type { Talk } from '../../game/bar/Chatter';
import type { EveningId } from '../../game/bar/evenings';
import type { FigureId } from '../../game/characters/figures';
import { eveningsDe } from './evenings.de';
import { eveningsEn } from './evenings.en';

export type { Question } from './evenings.de';
export const eveningsText = choose(eveningsDe, eveningsEn);

/** Der Anlass ist überall dasselbe Thema, egal wer da ist. */
export const eveningTalks = (id: EveningId, ids: readonly FigureId[]): Talk[] =>
  ids.length < 2 ? [] : eveningsText.lines[id].map((entry, i) => ({ who: [ids[(i + 1) % ids.length], ids[(i + 2) % ids.length]] as const, lines: entry, topic: true, ...(id === 'geburtstag' && i === 1 && { toast: true }) }));
