import type { Text } from '../../i18n/lang';
import type { houseDe } from './house.de';
import type { HouseId } from '../../game/career/house';

export const houseEn: Text<typeof houseDe> = {
  title: 'Hausregeln',
  text: 'Mach es dir freiwillig schwerer. Für einen Sieg gibt es dann mehr Münzen.',
  rules: {
    hand: ['Schwache Hand', 'Du wirfst mit der anderen Hand. Sie zittert mehr.'],
    odd: ['Nur Ungerade', '1, 3, 5 bis 19 und Bull zählen, gerade Zahlen nicht.'],
    puls: ['Doppelter Druck', 'Dein Puls steigt doppelt so schnell.']
  } satisfies Record<HouseId, [string, string]>,
  noPressure: 'Druck ist in den Optionen aus.',
  share: (share: number): string => `+${Math.round(share * 100)} %`,
  more: (n: number): string => `Hausregeln: ${n === 1 ? 'eine Münze' : `${n} Münzen`} mehr bei einem Sieg`,
  from: 'Hausregel',
  onlyYou: 'gilt nur für dich',
  even: 'Hausregel: gerade Zahlen zählen nicht',
  start: (names: readonly string[]): string => (names.length === 1 ? 'Hausregel' : 'Hausregeln'),
  paid: (n: number): string => `Hausregeln geschafft: ${n === 1 ? 'eine Münze' : `${n} Münzen`} extra`
};
