import type { Text } from '../../i18n/lang';
import type { edartDe } from './edart.de';
/** Texte auf der Punktanzeige des Automaten. Sie stehen dort immer in Großbuchstaben. */
export const edartEn: Text<typeof edartDe> = {
  slogans: ['STRIKE-O-MAT', 'Wer traut sich?', '1 Münze · 1 Spiel', 'Erst zielen, dann jubeln', 'Pit Pixel wartet auf dich', 'Bitte nicht schütteln', '180 oder Kekse'],
  start: 'Los geht’s!',
  turn: (name: string) => name,
  bust: 'Überworfen!',
  bounce: 'Autsch!',
  miss: 'Daneben',
  bull: 'Bull!',
  double: (n: number) => `D${n}!`,
  triple: (n: number) => `T${n}!`,
  max: '180!',
  visit: (points: number) => `${points}!`,
  leg: (name: string) => `Leg: ${name}`,
  win: (name: string) => (name === 'Du' ? 'Du gewinnst!' : `${name} gewinnt!`),
  /** Der Weg auf null in dieser Aufnahme. */
  way: 'So geht’s!',
  one: (field: string) => `Nur noch ${field}`,
  lead: (name: string) => `${name} führt`,
  breakfast: 'Frühstück!',
  twins: (points: number) => `Schnaps! ${points}`,
  slow: (points: number) => `Nur ${points}?`,
  shut: 'Erst ein Doppel!',
  playoff: 'Stechen!',
  fromBull: (mm: number | null) => (mm === null ? 'Autsch!' : `${Math.round(mm)} mm`),
  timeUp: 'Zeit ist um!'
};
