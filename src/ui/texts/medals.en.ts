import type { Text } from '../../i18n/lang';
import type { medalDe } from './medals.de';
import type { MedalGroup, Metal } from '../../game/album/medals';

type Entry = readonly [name: string, text: string, title: string];

/** Name, Bedingung und der Titel, den ein Orden verleiht. */
const list: Record<string, Entry> = {
  hunderter: ['Ton up!', 'Throw 100 or more in one X01 visit', 'Ton-up Kid'],
  erste180: ['One-eighty!', 'Hit treble 20 three times in one X01 visit', 'Treble Trouble'],
  zehn180: ['Ten to the max', 'Throw ten 180s in X01 games', 'Max Machine'],
  hohesFinish: ['Big finish', 'Check out 100 or more', 'Closer'],
  meisterfinish: ['Showstopper', 'Check out 150 or more', 'Finish Legend'],
  bullenauge: ['Bull market', 'Hit the bull 100 times, inner or outer', 'Bull Whisperer'],
  doppelring: ['Double trouble', 'Hit 50 doubles you were aiming for', 'Doppelganger'],
  tausendDarts: ['Warmed up', 'Throw 1,000 darts in X01 games', 'Hot Arm'],
  zehntausend: ['Ten thousand', 'Throw 10,000 darts', 'Non-stop'],
  erstesLeg: ['First leg', 'Win a leg against an opponent', 'New Blood'],
  revanche: ['Twice as nice', 'Beat the same opponent twice', 'Nuisance'],
  stammgast: ['The regular', 'Beat every opponent in the pub', 'Regular'],
  fuenfzigLegs: ['Still going!', 'Win 50 legs', 'Evergreen'],
  vereinsmeister: ['Club champion', 'Beat Barney and Dr Frost', 'Club Legend'],
  stadtmeister: ['Town champion', 'Win the Town Championship', 'Pride of Town'],
  titelverteidiger: ['Still champion', 'Win the Town Championship three times', 'Undethroned'],
  ersteMuenze: ['Insert coin', 'Win a game you can only play on the machines', 'Coin Kid'],
  vielspieler: ['Pick and mix', 'Win six different arcade games', 'Pinball Wizard'],
  steckerZiehen: ['Plug pulled', 'Beat the DART-O-MATIC in the Arcade League', 'Short Circuit'],
  systemabsturz: ['System crash', 'Beat the DART-O-MATIC on the third level', 'Bot Botherer'],
  dreiSterne: ['Three stars', 'Get three stars in a drill', 'Lottie’s Pet'],
  fleiss: ['Keen bean', 'Raise your skills by 12 levels in total', 'Early Bird'],
  alleSterne: ['Starry night', 'Get three stars in all six drills', 'Star Catcher'],
  meisterschliff: ['Fine point', 'Get a dart set to level 10', 'Sharp Tip'],
  ausgelernt: ['Know-it-all', 'Max out all six skills', 'Old Hand'],
  zwoelfSets: ['Full case', 'Collect twelve dart sets', 'Dart Nut'],
  bekannt: ['Well known', 'Meet ten characters at the board', 'Familiar Face'],
  deckelreihe: ['A full row', 'Collect one row of beer mats', 'Mat Magnet'],
  goldrand: ['Gold trim', 'Win a rematch on level III', 'Golden Hand'],
  alleDeckel: ['Beer mat tower', 'Collect all six rows of beer mats', 'Stacker'],
  alleSets: ['The whole book', 'Collect every dart set', 'Walking Almanac'],
  alleGold: ['Solid gold', 'Get the gold rim on all 14 cards', 'Gold Standard'],
  pechvogel: ['Hard cheese', '50 darts have bounced out', 'Wire Walker'],
  hochgepokert: ['Boom or bust', 'You’ve gone bust 50 times', 'Daredevil'],
  sparfuchs: ['Money bags', 'You had 2,000 coins all at once', 'Money Bags'],
  treu: ['True blue', 'You’ve thrown 5,000 darts with the same set', 'True Blue'],
  stehauf: ['Back again', 'You won again after five defeats', 'Comeback Kid'],
  scheibenmeister: ['Board master', 'Turn all twenty numbers and the bull gold', 'Board Boss'],
  eiskalt: ['Ice cold', 'Finish a leg under heavy pressure ten times', 'Ice Cool'],
  kronenmeister: ['Crown champion', 'Win the Crown Championship at Crown Palace', 'Crowned Head'],
  platzhirsch: ['Top dog', 'Be top of the table on three arcade machines', 'Score Scourge'],
  plueschzoo: ['Plush zoo', 'Collect all twelve cuddly toys', 'Cuddly Toy'],
  dosenpfand: ['Pop star', 'Get all eight kinds from the drinks machine', 'Can Fan'],
  nachteule: ['Night owl', 'Win all four games on NIGHT SHIFT', 'Night Owl'],
  pfeilretter: ['Arrow saviour', 'See the story in the pub book through to the end', 'Arrow Saver']
};

/** Mehr verrät ein geheimer Orden vorher nicht. */
const hints: Record<string, string> = {
  pechvogel: 'Wire is harder than you’d think.',
  hochgepokert: 'Sometimes less would’ve been more.',
  sparfuchs: 'Never spending a penny …',
  treu: 'There can be only one.',
  stehauf: 'Everyone falls over once.'
};

const nameOf = (id: string): string => list[id]?.[0] ?? id;

export const medalEn: Text<typeof medalDe> = {
  title: 'Medals',
  list,
  hints,
  nameOf,
  titleOf: (id: string): string => list[id]?.[2] ?? '',
  metals: { bronze: 'Bronze', silber: 'Silver', gold: 'Gold', platin: 'Platinum' } as Record<Metal, string>,
  groups: { wurf: 'Throwing', karriere: 'Career', automat: 'Arcade', training: 'Training', sammeln: 'Collecting', geheim: 'Secret' } as Record<MedalGroup, string>,
  unlocked: (id: string): string => `Medal: ${nameOf(id)}`,
  summary: (ids: readonly string[]): string => `${ids.length === 1 ? 'Medal' : 'Medals'}: ${ids.map(nameOf).join(', ')}`,
  since: (day: string) => `Awarded ${day.split('-').reverse().join('/')}`,
  count: (n: number, all: number) => `${n} of ${all}`,
  progress: (have: number, goal: number) => `${Math.min(have, goal).toLocaleString('en-GB')} of ${goal.toLocaleString('en-GB')}`,
  secret: 'Secret medal',
  grants: 'Title',
  none: 'No medals yet. The first one comes sooner than you think.',
  all: 'See all in the album',
  caseText: (n: number, all: number) => `${n === 1 ? 'One is' : `${n} are`} up in the cabinet already. There’s room for ${all}.`,
  /** Plätze am Spielerbogen: Orden an der Brust und Titel neben dem Namen. */
  slots: { pins: 'Medals', title: 'Title' },
  pinsHint: (most: number) => `Pick up to ${most} to wear on your chest`,
  pinned: (n: number, most: number) => `${n} of ${most} pinned to your chest`,
  noTitle: ['No title', 'Just your name shows in matches'],
  titleText: (name: string) => `From the ‘${name}’ medal. Shows by your name in matches`,
  pin: 'Pin on',
  unpin: 'Take off',
  pinNote: (n: number, most: number) => `${n} of ${most} pinned. You wear them on your chest and they show by your name in matches.`,
  wear: (title: string) => `Play as ‘${title}’`,
  unwear: 'Drop the title',
  award: { medal: 'Medal awarded', many: (n: number) => `${n} medals at once`, mixed: (n: number) => `${n} new bits for the album`, grants: (title: string) => `New title: ‘${title}’`, next: 'Next', done: 'Cheers!', skip: 'Skip them all' }
};
