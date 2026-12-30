import type { Text } from '../../i18n/lang';
import type { hockeyDe } from './hockey.de';
import type { HockeyFoe } from '../../game/arcade/hockey';

/** Alles, was am Lufthockeytisch zu lesen ist. */
export const hockeyEn: Text<typeof hockeyDe> = {
  attract: ['AIR HOCKEY', 'FIRST TO 7 WINS', 'TWO CAN PLAY!', 'BANKS COUNT!'],
  foes: {
    heinz: 'Takes it steady and likes the odd nod-off.',
    kalle: 'Guards his goal like he guards his bar.',
    bruno: 'Whacks it so hard the table shakes.',
    mia: 'Always up front, always quick.',
    rex: 'Gets cross when you’re ahead. Then gets better.',
    selma: 'Works out every bounce.',
    lotte: 'It’s her table. Her title too.',
    duo: 'Two people, one device: take a half each.'
  } satisfies Record<HockeyFoe, string>,
  duo: 'Two players',
  against: 'Who against?',
  before: 'Previous player',
  after: 'Next player',
  locked: (next: string, now: string) => `${next} won’t play until you’ve beaten ${now}.`,
  all: 'You’ve beaten everyone here.',
  colours: ['Green', 'Red'] as const,
  goal: 'GOAL!',
  ownGoal: 'OWN GOAL!',
  lost: 'CONCEDED',
  save: 'SAVE!',
  post: 'POST!',
  double: 'DOUBLE PUCK!',
  doubleSub: 'TWO AT ONCE',
  hold: '7 SECONDS!',
  holdSub: 'PUCK SWAPS SIDES',
  matchPoint: 'MATCH PUCK',
  won: 'YOU WIN!',
  beaten: 'YOU LOSE',
  duoWon: (colour: string) => `Victory for ${colour}!`,
  verdict: (name: string) => `${name} beaten!`,
  lostTo: (name: string) => `${name} takes it`,
  result: (mine: number, theirs: number) => `${mine} : ${theirs}`,
  next: (name: string) => `Now ${name} fancies a game against you.`
};
