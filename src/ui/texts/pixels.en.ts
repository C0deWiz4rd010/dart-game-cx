import type { Text } from '../../i18n/lang';
import type { pixelsDe } from './pixels.de';
/** Schrift in den Pixelspielen und auf dem Fernseher der Kneipe. Große Buchstaben, möglichst nicht länger als hier. */
export const pixelsEn: Text<typeof pixelsDe> = {
  block: { next: 'DANN', points: 'PUNKTE', rows: 'REIHEN', level: 'STUFE', bonus: 'BONUSWURF', now: 'JETZT!' },
  fight: { round: (n: number) => `KAMPF ${n}`, go: 'BOXT!', down: 'K.O.!', names: { nuss: 'KNACKNUSS', beton: 'BETON-BERTA', haken: 'GRAF HAKEN', koenig: 'FAUSTKÖNIG' } },
  space: { boss: 'WARNUNG', wave: (n: number) => `WELLE ${n}` },
  /** Genau fünf Buchstaben, einer je Ziel. */
  comet: 'KOMET',
  boo: 'Buh',
  tv: { title: 'KRONENMEISTERSCHAFT', leg: 'LEG!' },
  sign: { pub: 'ZUM PFEIL', host: 'KALLE' }
} as const;
