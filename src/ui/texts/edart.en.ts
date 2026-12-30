import type { Text } from '../../i18n/lang';
import type { edartDe } from './edart.de';
/** Texte auf der Punktanzeige des Automaten. Sie stehen dort immer in Großbuchstaben. */
export const edartEn: Text<typeof edartDe> = {
  slogans: ['STRIKE-O-MATIC', 'Who dares?', '1 coin · 1 game', 'Aim first, cheer later', 'Pit Pixel’s waiting', 'Please don’t shake', '180 or biscuits'],
  start: 'Let’s go!',
  turn: (name: string) => name,
  bust: 'Bust!',
  bounce: 'Ouch!',
  miss: 'Missed',
  bull: 'Bull!',
  double: (n: number) => `D${n}!`,
  triple: (n: number) => `T${n}!`,
  max: '180!',
  visit: (points: number) => `${points}!`,
  leg: (name: string) => `Leg: ${name}`,
  win: (name: string) => (name === 'You' ? 'You win!' : `${name} wins!`),
  /** Der Weg auf null in dieser Aufnahme. */
  way: 'This way!',
  one: (field: string) => `Just ${field} left`,
  lead: (name: string) => (name === 'You' ? 'You lead' : `${name} leads`),
  breakfast: 'Breakfast!',
  twins: (points: number) => `Snap! ${points}`,
  slow: (points: number) => `Only ${points}?`,
  shut: 'Double first!',
  playoff: 'Bull-off!',
  fromBull: (mm: number | null) => (mm === null ? 'Ouch!' : `${Math.round(mm)} mm`),
  timeUp: 'Time’s up!'
};
