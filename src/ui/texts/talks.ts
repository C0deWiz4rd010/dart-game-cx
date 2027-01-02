import { choose } from '../../i18n/lang';
import type { Talk } from '../../game/bar/Chatter';
import type { FigureId } from '../../game/characters/figures';
import { pubGameDe, talksDe } from './talks.de';
import { pubGameEn, talksEn } from './talks.en';

/** Was Paul und Heinz reden, bevor herauskommt, dass Paul heimlich übt. */
export const isOutdated = ({ who }: Talk): boolean => who.includes('paul') && (who.includes('heinz') || who.includes('kalle'));

export const { pub: talks, arcade: arcadeTalks, harbour: harbourTalks, hall: hallLines } = choose(talksDe, talksEn);
export const pubGameText = choose(pubGameDe, pubGameEn);

/** Reihum reden immer zwei andere miteinander. */
export const hallTalks = (ids: readonly FigureId[]): Talk[] =>
  ids.length < 2 ? [] : hallLines.map((lines, i) => ({ who: [ids[i % ids.length], ids[(i + 1) % ids.length]], lines }));
