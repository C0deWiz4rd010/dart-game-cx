import type { Text } from '../../i18n/lang';
import type { pixelsDe } from './pixels.de';
/** Schrift in den Pixelspielen und auf dem Fernseher der Kneipe. Große Buchstaben, möglichst nicht länger als hier. */
export const pixelsEn: Text<typeof pixelsDe> = {
  block: { next: 'NEXT', points: 'POINTS', rows: 'ROWS', level: 'LEVEL', bonus: 'FREE DART', now: 'NOW!' },
  fight: { round: (n: number) => `BOUT ${n}`, go: 'BOX!', down: 'K.O.!', names: { nuss: 'TOUGH NUT', beton: 'BRICK BETTY', haken: 'COUNT HOOK', koenig: 'FIST KING' } },
  space: { boss: 'WARNING', wave: (n: number) => `WAVE ${n}` },
  /** Genau fünf Buchstaben, einer je Ziel. */
  comet: 'COMET',
  boo: 'Boo',
  tv: { title: 'CROWN CHAMPIONSHIP', leg: 'LEG!' },
  sign: { pub: 'THE ARROW', host: 'CHARLIE' }
} as const;
