import type { Text } from '../../i18n/lang';
import type { flipperDe } from './flipper.de';
import type { ChapterId, FlipperNews, Need } from '../../game/arcade/flipper';

const points = (n: number): string => n.toLocaleString('en-GB');

/** Alles, was auf der Leuchtanzeige des Flippers steht. Kurz, denn dort passen 18 Zeichen nebeneinander. */
export const flipperEn: Text<typeof flipperDe> = {
  points,
  ball: (n: number) => `BALL ${n}`,
  need: { bumper: 'TOWERS', orbit: 'MOON', ramp: 'TAIL', target: 'TARGETS', jackpot: 'JACKPOT' } satisfies Record<Need, string>,
  left: (n: number) => `${n} TO GO`,
  /** Je Kapitel Titel und Auftrag. */
  chapters: {
    sonde: ['LAUNCH THE PROBE', 'HIT THE TOWERS'], mond: ['ROUND THE MOON', 'LEFT LANE ×2'], schweif: ['INTO THE TAIL', 'RAMP ×2'], funk: ['RADIO CONTACT', 'HIT THE TARGETS'], fang: ['CATCH THE COMET!', 'RAMP: JACKPOT']
  } satisfies Record<ChapterId, readonly [string, string]>,
  attract: ['COMET CHASE', 'ONE TOKEN, ONE GO', 'CATCH THE COMET!', 'HIT C O M E T'],
  tell: {
    target: 'HIT', komet: 'COMET!', orbit: 'MOON', ramp: 'TAIL', hole: 'DOCKED', gates: 'BONUS +1', jackpot: 'JACKPOT', skill: 'SPOT ON', done: 'DONE IT!', failed: 'TOO LATE', saved: 'SAVED!', extra: 'EXTRA BALL', drain: 'OUCH!', tilt: 'TILT', warn: 'CAREFUL!', multi: 'MULTIBALL!', search: 'BALL SEARCH', bonus: 'BONUS'
  } satisfies Partial<Record<FlipperNews['id'], string>>,
  toBase: 'OFF TO BASE',
  pull: 'PULL PLUNGER',
  over: 'THE END'
};
