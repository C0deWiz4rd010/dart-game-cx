import type { Text } from '../../i18n/lang';
import type { rennenDe } from './rennen.de';
/** Leuchtschrift im Rennen. Kurz, denn der Bildschirm ist nur gut 240 Punkte breit. */
export const rennenEn: Text<typeof rennenDe> = {
  points: 'PUNKTE',
  speed: 'KM/H',
  turbo: 'TURBO',
  draft: 'WINDSCHATTEN',
  ready: 'GLEICH GEHT ES LOS',
  mark: 'ZWISCHENZEIT',
  goal: 'ZIEL',
  time: (seconds: number) => `+${seconds} SEK`,
  scenes: { stadt: 'DIE STADT', hafen: 'AM HAFEN', berge: 'IN DIE BERGE' },
  near: (combo: number, points: number) => (combo > 1 ? `KNAPP X${combo}  +${points}` : `KNAPP!  +${points}`),
  can: 'TURBOSPRIT!',
  finish: 'IM ZIEL!',
  out: 'ZEIT UM!',
  crash: 'AUTSCH!',
  bump: 'NICHT DRÄNGELN!',
  record: 'REKORD',
  lotte: 'LOTTE',
  /** Ergebniskarte. */
  arrived: 'Im Ziel!',
  way: (km: string) => `${km} km weit gekommen`,
  chase: 'Ab jetzt fährt dein eigener Geist mit.',
  brake: 'Bremse'
};
