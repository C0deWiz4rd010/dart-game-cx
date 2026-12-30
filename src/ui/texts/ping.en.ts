import type { Text } from '../../i18n/lang';
import type { pingDe } from './ping.de';
import type { GhostId } from '../../game/arcade/ping';

/** „Ping“, der runde Tisch für zwei. */
export const pingEn: Text<typeof pingDe> = {
  mode: 'Who’s playing?',
  alone: 'Take on ghosts',
  aloneNote: 'Five arcade ghosts, each one nippier than the last.',
  duo: 'Two players',
  duoNote: 'Each player guards half the circle. Seven points wins.',
  ghosts: { blinki: 'BLINKY', pongo: 'PONGO', dioda: 'DIODA', klicker: 'CLICKER', kern: 'KERNEL' } satisfies Record<GhostId, string>,
  stage: (level: number) => `ROUND ${level}`,
  value: ['', '', 'DOUBLE!', 'TREBLE!'],
  goal: (value: number) => (value === 1 ? '1 POINT' : `${value} POINTS`),
  beaten: (name: string) => `${name} IS TOAST!`,
  green: 'GREEN',
  pink: 'PINK',
  sides: ['Green', 'Pink'],
  won: (colour: string) => `Victory for ${colour}!`,
  result: (mine: number, theirs: number) => `${mine} : ${theirs}`,
  reached: (level: number, name: string) => `Round ${level}, stopped by ${name}`
};
