import type { Text } from '../../i18n/lang';
import type { tipsDe } from './tips.de';
import type { TipId } from '../../game/save/schema';
import { pressureEn } from './pressure.en';

const list: Record<TipId, { title: string; points: readonly string[] }> = {
  automat: {
    title: 'Soft tip basics',
    points: ['The plastic tip clicks into the little holes. Doubles and trebles are wider than on a steel tip board.', 'If a bed lights up, that’s your target. The machine does the scoring.', 'Up to four can play on one device, against the regulars too in some games.']
  },
  werkbank: {
    title: 'Your workbench',
    points: ['Every throw brings your dart on, up to level 10.', 'Along the way you get polish points, a finish and a quirk.', 'Parts shift your ratings: what you gain here, you lose there. Pick what suits you.', 'Try a practice throw and you’ll feel the difference at once.']
  },
  sterne: {
    title: 'Stars on your board',
    points: ['You get them for numbers you hit a lot.', 'One is bronze, two are silver, three are gold. They earn coins and experience but don’t change the game.']
  },
  puls: { title: 'Deep breath', points: [pressureEn.tip] },
  training: {
    title: 'Training with Lottie',
    points: ['Six drills, each raising one of your skills by up to 6.', 'More stars mean more points. The first five drills of the day count in full, after that it’s half.', 'On a ‘Level playing field’ training doesn’t count, so everyone throws the same.']
  }
};

export const tipsEn: Text<typeof tipsDe> = { list, done: 'Got it', more: 'Tell me more', map: 'To the hit map' } as const;
