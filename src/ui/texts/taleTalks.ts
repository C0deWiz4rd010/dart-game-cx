import { choose } from '../../i18n/lang';
import type { Talk } from '../../game/bar/Chatter';
import { flagsOf, taleOf } from '../../game/tale/tale';
import type { SaveV2 } from '../../game/save/schema';
import { isOutdated, talks } from './talks';
import { taleTalksDe } from './taleTalks.de';
import { taleTalksEn } from './taleTalks.en';

export const taleTalks = choose(taleTalksDe, taleTalksEn);

/** Ab hier weiß jeder, was Paul im Gartenhaus treibt. */
const OPEN_SECRET = 'neun';
export const pubTalks = (career: SaveV2['career']): Talk[] => {
  const { done } = taleOf(career);
  const isOut = (done as readonly string[]).includes(OPEN_SECRET);
  return [...talesNow(career), ...(isOut ? talks.filter((talk) => !isOutdated(talk)) : talks)];
};

/** Worüber gerade geredet wird, passend zum Kapitel und zu dem, was man geantwortet hat. */
export const talesNow = (career: SaveV2['career']): Talk[] => {
  const { chapter, step, done } = taleOf(career);
  const now = chapter ?? (done[done.length - 1] === 'krone' ? 'post' : 'ende');
  const flags = flagsOf(career);
  return taleTalks.filter(({ at, from = 0, flag }) => at === now && step >= from && (!flag || flags.has(flag))).map(({ who, lines, toast, row }) => ({ who, lines, topic: true, ...(toast && { toast }), ...(row && { row }) }));
};
