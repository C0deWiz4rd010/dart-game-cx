import type { Text } from '../../i18n/lang';
import type { houseDe } from './house.de';
import type { HouseId } from '../../game/career/house';

export const houseEn: Text<typeof houseDe> = {
  title: 'House rules',
  text: 'Make life harder if you like. A win then pays more coins.',
  rules: {
    hand: ['Weak hand', 'You throw with your other hand. It shakes more.'],
    odd: ['Odds only', '1, 3, 5 up to 19 and the bull count, evens don’t.'],
    puls: ['Double pressure', 'Your pulse rises twice as fast.']
  } satisfies Record<HouseId, [string, string]>,
  noPressure: 'Pressure is off in Settings.',
  share: (share: number): string => `+${Math.round(share * 100)}%`,
  more: (n: number): string => `House rules: ${n === 1 ? 'one more coin' : `${n} more coins`} for a win`,
  from: 'House rule',
  onlyYou: 'only counts for you',
  even: 'House rule: even numbers don’t count',
  start: (names: readonly string[]): string => (names.length === 1 ? 'House rule' : 'House rules'),
  paid: (n: number): string => `House rules beaten: ${n === 1 ? 'one extra coin' : `${n} extra coins`}`
};
