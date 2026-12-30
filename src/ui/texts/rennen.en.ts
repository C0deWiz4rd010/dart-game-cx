import type { Text } from '../../i18n/lang';
import type { rennenDe } from './rennen.de';
/** Leuchtschrift im Rennen. Kurz, denn der Bildschirm ist nur gut 240 Punkte breit. */
export const rennenEn: Text<typeof rennenDe> = {
  points: 'POINTS',
  speed: 'KM/H',
  turbo: 'TURBO',
  draft: 'SLIPSTREAM',
  ready: 'HERE WE GO',
  mark: 'SPLIT TIME',
  goal: 'FINISH',
  time: (seconds: number) => `+${seconds} SEC`,
  scenes: { stadt: 'THE TOWN', hafen: 'THE DOCKS', berge: 'INTO THE HILLS' },
  near: (combo: number, points: number) => (combo > 1 ? `CLOSE X${combo}  +${points}` : `CLOSE!  +${points}`),
  can: 'TURBO JUICE!',
  finish: 'FINISHED!',
  out: 'TIME UP!',
  crash: 'OUCH!',
  bump: 'NO SHOVING!',
  record: 'RECORD',
  lotte: 'LOTTIE',
  /** Ergebniskarte. */
  arrived: 'Made it!',
  way: (km: string) => `You got ${km} km`,
  chase: 'From now on your own ghost races along.',
  brake: 'Brake'
};
