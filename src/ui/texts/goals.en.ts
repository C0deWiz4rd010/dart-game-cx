import type { Text } from '../../i18n/lang';
import type { goalsDe } from './goals.de';
import type { GoalNews } from '../../game/extras/goals';
import { createRng, hashInts } from '../../game/rules/rng';

/** Kalles Name für ein Ziel. Die übrigen tragen ihn schon vor dem Doppelpunkt. */
const NICKS: Record<string, string> = {
  triples: 'Treble chance', doppel: 'Double helpings', bull: 'Grab the bull', zwanziger: 'Twenty’s plenty', sechziger: 'Sixty-plus', hunderter: 'The big ton', finish: 'Home time', sieg: 'Home win',
  gerade: 'Even stevens', ungerade: 'Odd jobs', neunzehn: 'Nineteen Club', vierziger: 'Forty’ll do', partien: 'Staying power', automat: 'Neon nights'
};
const SAYINGS = {
  open: ['Bed and breakfast is 26. Egg’s extra.', 'Chalk’s cheaper than trophies.', 'Harry says it can’t be done.', 'Hit first, sup after.', 'The wall doesn’t count. Ask Mia.', 'I’m not wiping till it’s right.', 'Barney practises this in secret.', 'Open a window. Things’ll be flying.', 'Loose arm, strict counting.'],
  some: ['Look at you go. Keep it up.', 'Sponge is already wet.', 'See? Told you.', 'You’ll manage the rest an’ all.'],
  all: ['Clean slate! I’m lost for words.', 'Board’s empty, sponge is knackered.', 'Lovely! I’ll write bigger tomorrow.']
};

const coinsOf = (n: number): string => `+${n} ${n === 1 ? 'coin' : 'coins'}`;

/** Tagestafel und Stempelkarte. */
export const goalsEn: Text<typeof goalsDe> = {
  owner: 'Charlie’s',
  board: 'Daily board',
  strip: 'Charlie’s board',
  weekday: (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long' }),
  nick: (id: string): string => NICKS[id] ?? goalsEn.names[id].split(': ')[0],
  /** Ohne den Namen davor, denn der steht schon darüber. */
  task: (id: string): string => {
    const text = goalsEn.names[id].split(': ').slice(-1)[0];
    return text[0].toUpperCase() + text.slice(1);
  },
  /** Was Kalle heute dazu meint. Am selben Tag bleibt er dabei, bis etwas geschafft ist. */
  say: (day: string, done: number, all: number): string => {
    const list = done === all ? SAYINGS.all : done > 0 ? SAYINGS.some : SAYINGS.open;
    return list[Math.floor(createRng(hashInts(...[...day].map((char) => char.charCodeAt(0)), done)).next() * list.length)];
  },
  wiped: 'wiped off',
  open: 'still to do',
  boardNote: (done: number, all: number) => (done === all ? 'all done' : `${done} of ${all} done`),
  card: 'Stamp card',
  cardNote: (days: number) => (days === 0 ? 'Last day for this card' : days === 1 ? '1 day left' : `${days} days left`),
  cardFull: 'Card full! New one on Monday',
  prize: (isBig: boolean) => (isBig ? 'Big present' : 'Present from Charlie'),
  toGift: (n: number) => (n === 1 ? '1 stamp to go' : `${n} stamps to go`),
  gifted: 'collected',
  fullCards: (n: number) => (n === 1 ? '1 card filled so far' : `${n} cards filled so far`),
  progress: (n: number, target: number) => `${n} of ${target}`,
  done: 'done',
  news: { day: 'Wiped off the board!', week: 'Stamped!', card: 'Stamp card full!' },
  from: { day: 'Daily goal', week: 'Weekly goal', card: 'Present from Charlie' },
  line: (news: GoalNews): string => (news.kind === 'card' ? goalsEn.fullCard : `${goalsEn.from[news.kind]} done: ${coinsOf(news.coins)}`),
  fullCard: 'Stamp card full, Charlie’s got you a present',
  /** Bei mehr als acht wird die Liste zu lang. */
  missing: (left: readonly string[]): string => {
    if (left.length === 0 || left.length > 8) return '';
    return `Still need: ${left.map((one) => (one === 'steel' ? 'board' : one === 'soft' ? 'machine' : one)).join(', ')}`;
  },
  names: {
    bett: 'Three in a bed: all the darts of a visit in one number',
    strasse: 'Little run: three numbers in a row, say 5, 6, 7',
    schnapszahl: 'Double vision: a visit scoring 33, 44, 55 …',
    gerade: '3 visits of nothing but even numbers',
    ungerade: '3 visits of nothing but odd numbers',
    neunzehn: 'Hit the 19 ten times',
    vierziger: '6 visits of 40 or more',
    fruehstueck: 'Bed and breakfast: score exactly 26',
    partien: 'Play 3 games to the end',
    automat: 'Play a game on the machines',
    glueckszahl: 'Lucky seven: hit the 7 seven times',
    'w-triples': 'Hit 40 trebles',
    'w-doppel': 'Hit 30 doubles',
    'w-bullen': 'Hit the bull 20 times',
    'w-hunderter': '5 visits over 100',
    'w-finish': 'Check out 8 times',
    'w-bett': '3 in a bed, 4 times',
    'w-siege': 'Win 6 matches',
    'w-rivalen': 'Beat 3 different opponents',
    'w-runde': 'Hit every number from 1 to 20',
    'w-modi': 'Play 4 different modes',
    'w-beide': 'Win on the board and a machine',
    'w-tage': 'Play on 4 days',
    'w-tafel': 'Tick off 8 goals on the board'
  } as Record<string, string>
};
