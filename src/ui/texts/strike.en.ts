import type { Text } from '../../i18n/lang';
import type { strikeDe } from './strike.de';
const list = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** Karte am STRIKE-O-MAT. */
export const strikeEn: Text<typeof strikeDe> = {
  count: 'How many are playing?',
  counts: ['Solo', 'Two', 'Three', 'Four'],
  against: 'Who against?',
  kinds: { rivals: 'Against guests', people: 'Friends, one device' },
  alone: 'Just you and the board',
  versus: (names: readonly string[]) => `You v ${list(names)}`,
  friends: (names: readonly string[]) => list(names),
  change: 'Change',
  start: 'Let’s go',
  more: 'More on the machine',
  modes: 'All games',
  modesText: 'Killer and co.',
  short: { countUp: 'Eight rounds', warmUp: 'No scoring' },
  best: (points: number) => `Best ${points}`,
  /** Der zweite Automat steht noch unter einer Plane. */
  secret: { title: 'Under the tarp …', locked: 'Something hums and glows purple. Lottie won’t lift the tarp until the DART-O-MATIC is beaten.', soon: 'You’ve beaten the DART-O-MATIC. Lottie’s waiting next door, tarp in hand.', open: 'Four games for the dark. Flix is hanging ready.', touch: 'PLEASE DO NOT … TOUCH …' },
  led: (names: readonly string[]) => `against ${list(names)}`,
  ledAlone: 'Who dares?',
  ledStart: '1 coin · 1 game',
  ledCount: (n: number) => (n === 1 ? '1 player' : `${n} players`)
} as const;
