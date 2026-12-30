import type { Text } from '../../i18n/lang';
import type { eveningsDe } from './evenings.de';
import type { EveningId } from '../../game/bar/evenings';
import type { Talk } from '../../game/bar/Chatter';

/** Frage, richtige Antwort, zwei falsche und was Kalle dazu sagt. */
export type Question = readonly [ask: string, right: string, wrong: string, wrong2: string, note: string];

const questions: readonly Question[] = [
  ['Which number is to the right of the 20?', 'The 1', 'The 5', 'The 18', 'And the 5’s on the left. That’s why missing hurts so much.'],
  ['What’s the middle of the bull worth?', '50', '25', '100', 'And the ring round it is 25.'],
  ['What’s the most you can score with three darts?', '180', '170', '150', 'Three treble 20s. There’s no more to be had.'],
  ['What’s the highest finish on Double out?', '170', '180', '167', 'Two treble 20s, then the bull.'],
  ['How far from the board do you stand for steel tip?', '2.37 metres', '2.00 metres', '3.05 metres', 'On soft tip it’s 2.44 metres.'],
  ['How high is the centre of the board?', '1.73 metres', '1.50 metres', '2.37 metres', 'Checked it myself. Used Harry as a ruler.'],
  ['How many darts make a perfect 501?', '9', '12', '6', 'A nine-darter. I’d frame that for you.'],
  ['Which number is right at the bottom of the board?', 'The 3', 'The 6', 'The 19', 'Hit the 3 and you’ve got real touch. For the floor.'],
  ['What’s a good steel tip board made of?', 'Sisal', 'Cork', 'Straw', 'Plant fibres. The holes nearly close up on their own.'],
  ['What’s a double 16 worth?', '32', '16', '48', 'Popular, because you can halve it so often.'],
  ['You’ve 40 left. What finishes it in one dart?', 'Double 20', 'Treble 20', 'Bull', 'Right at the top, the thin outer ring.'],
  ['What’s it called when you score too much?', 'Bust', 'Lapped', 'Drenched', 'You’re back where you were. And I look away.'],
  ['Which numbers count in Cricket?', '15 to 20 and bull', '1 to 6', 'Only the evens', 'The rest is for show.'],
  ['What’s a treble 19 worth?', '57', '38', '59', 'Three less than a treble 20.'],
  ['Which number is directly opposite the 20?', 'The 3', 'The 19', 'The 17', '20 at the very top, 3 at the very bottom.'],
  ['You’ve 1 left on Double out. What now?', 'Can’t be done, bust', 'Single 1', 'Bull', 'There’s nowt under 2 on Double out.'],
  ['How many segments go round the board?', '20', '18', '24', 'You can count them. Selma has.'],
  ['Who goes first after a bull-off?', 'Whoever’s closer', 'Whoever’s older', 'Whoever’s louder', 'Or Barney would go first every time.'],
  ['How many darts do you throw in one visit?', '3', '5', '2', 'Then go and get them. Don’t wait for them to walk back.'],
  ['What do treble 20, treble 20 and treble 5 make?', '135', '125', '140', 'Two 60s and a 15.']
];

const lines: Record<EveningId, readonly Talk['lines'][]> = {
  strom: [
    [[0, 'You look right good by candlelight.'], [1, 'You can’t even see me.']],
    [[0, 'Who’s had the fuse?'], [1, 'The fruit machine. Eats owt.']],
    [[0, 'It was always this dark back then.'], [1, 'You were already old back then.']]
  ],
  geburtstag: [
    [[0, 'Any cake left?'], [1, 'Define cake.']],
    [[0, 'Glasses up, it’s party time!'], [1, 'To a fine vintage!']],
    [[0, 'How many candles should there be?'], [1, 'We’d need the fire brigade.']]
  ],
  quiz: [
    [[0, 'I know the answer!'], [1, 'You’ve not heard the question.']],
    [[0, 'What’s 3 times 19?'], [1, 'Nearly right.']],
    [[0, 'No whispering answers.'], [1, 'Just thinking aloud.']]
  ],
  fernsehen: [
    [[0, 'Shh, match dart coming up!'], [1, 'That’s the adverts.']],
    [[0, 'I’d have hit that.'], [1, 'Anyone can, from the settee.']],
    [[0, 'Shift, you’re in the way!'], [1, 'I’m the best thing on it.']]
  ]
};

export const eveningsEn: Text<typeof eveningsDe> = {
  lines,
  questions,
  strom: {
    dark: 'Pitch black, just the candles flickering. A fuse has tripped, the one with the red dot.',
    lit: 'Power’s back. Shame, really, it was cosy by candlelight.',
    fix: 'Screw in fuse',
    out: 'Candles again'
  },
  geburtstag: {
    text: (name: string) => `It’s ${name}’s birthday today. The cake doesn’t say how old. For reasons.`,
    cheer: 'Three cheers',
    cheered: (name: string) => `Hip, hip, hooray for ${name}! The candles are out and the cake’s got about five minutes left.`
  },
  quiz: {
    says: 'Charlie reads out:',
    right: (coins: number) => `Correct! That earns you ${coins} ${coins === 1 ? 'coin' : 'coins'}.`,
    wrong: (answer: string) => `Sorry, no. The right answer is: ${answer}.`,
    done: 'That’s today’s question done. There’s a new one next quiz night.',
    score: (count: number) => (count === 1 ? 'One right answer so far' : `${count} right answers so far`)
  },
  fernsehen: {
    text: (a: string, b: string) => `Live from Crown Palace: ${a} against ${b}. The sound’s broken, so everyone’s commentating.`,
    own: 'That’s your tournament. Tomorrow they’ll be on about you in here.',
    cheer: 'Cheer along'
  }
};
