import type { Text } from '../../i18n/lang';
import type { playerCardDe } from './playerCard.de';

const times = (n: number, single: string, many: string): string => (n === 1 ? single : `${n} ${many}`);

/** Spielerkarte im Match, ein Tipp auf ein Porträt öffnet sie. */
export const playerCardEn: Text<typeof playerCardDe> = {
  open: (name: string) => (name === 'You' ? 'Your player card' : `${name}’s player card`),
  close: 'Back to it',
  level: (n: number) => `Player level ${n}`,
  strength: (n: number) => `Strength ${n}`,
  match: 'In this match',
  facts: { average: 'Average', best: 'Best visit', darts: 'Darts', busts: 'Busts', bounces: 'Bounce-outs' },
  visits: 'Recent visits',
  duel: (name: string) => `You v ${name}`,
  record: (won: number, lost: number) => `${times(won, '1 win', 'wins')}, ${times(lost, '1 defeat', 'defeats')}`,
  first: 'Your first meeting',
  career: 'All told',
  careerFacts: { average: 'Average', count180: '180s', finish: 'Highest finish' },
  quirks: 'Quirks',
  quirksOpen: 'Beat them once and you’ll know more.',
  dart: 'Throws with',
  ownDart: 'Your darts',
  built: 'home-built',
  swap: 'Change darts',
  swapText: 'You’re allowed to between visits, just like the pros.',
  swapLater: 'You’re mid-visit. You can change once it’s over.',
  held: 'In your hand',
  take: 'Take',
  taken: (name: string) => `You’re now throwing ${name}`
} as const;
