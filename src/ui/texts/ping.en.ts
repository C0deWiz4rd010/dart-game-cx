import type { Text } from '../../i18n/lang';
import type { pingDe } from './ping.de';
import type { GhostId } from '../../game/arcade/ping';

/** „Ping“, der runde Tisch für zwei. */
export const pingEn: Text<typeof pingDe> = {
  mode: 'Wer spielt mit?',
  alone: 'Gegen die Geister',
  aloneNote: 'Fünf Automatengeister, einer flinker als der andere.',
  duo: 'Zu zweit',
  duoNote: 'Jede Person hütet einen halben Kreis. Sieben Punkte gewinnen.',
  ghosts: { blinki: 'BLINKI', pongo: 'PONGO', dioda: 'DIODA', klicker: 'KLICKER', kern: 'DER KERN' } satisfies Record<GhostId, string>,
  stage: (level: number) => `RUNDE ${level}`,
  value: ['', '', 'DOPPELT!', 'DREIFACH!'],
  goal: (value: number) => (value === 1 ? '1 PUNKT' : `${value} PUNKTE`),
  beaten: (name: string) => `${name} IST PLATT!`,
  green: 'GRÜN',
  pink: 'PINK',
  sides: ['Green', 'Pink'],
  won: (colour: string) => `${colour} gewinnt!`,
  result: (mine: number, theirs: number) => `${mine} : ${theirs}`,
  reached: (level: number, name: string) => `Runde ${level}, gestoppt von ${name}`
};
