import type { Text } from '../../i18n/lang';
import type { pressureDe } from './pressure.de';
import type { Why } from '../../game/flow/pressure';

/** Texte zum Druck im Match. */
export const pressureEn: Text<typeof pressureDe> = {
  option: 'Nerves in big matches',
  breathe: 'Breathe',
  hold: 'hold',
  iced: 'Ice cold! Nerve +1',
  tip: 'Your heart’s pounding and your hand’s getting jumpy. Hold the button and take a breath.',
  rising: 'Your pulse is up',
  /** `other` fehlt, wenn mehr als zwei spielen. */
  why: {
    stage: () => 'Big crowd',
    semi: () => 'Semi-final',
    final: () => 'Final',
    ball: () => 'Match dart',
    danger: (other) => (other === 'You' ? 'You’re about to win' : other ? `${other} is about to win` : 'It could be over soon'),
    big: (other) => (other ? `Big visit from ${other === 'You' ? 'you' : other}` : 'Big visit'),
    max: (other) => (other ? `180 from ${other === 'You' ? 'you' : other}` : '180'),
    finish: (other) => (other ? `High finish from ${other === 'You' ? 'you' : other}` : 'High finish'),
    bust: () => 'Bust',
    missed: () => 'Missed double',
    jeer: () => 'The tent is booing'
  } satisfies Record<Why, (other: string | null) => string> as Record<Why, (other: string | null) => string>,
  nerves: {
    label: 'Nerve',
    of: (level: number, most: number) => `${level} of ${most}`,
    levels: ['Shakes easily', 'Gets a bit jumpy', 'Hard to rattle', 'Steady nerve', 'Ice cold'],
    special: { mia: 'Blooms under pressure', bruno: 'Shakes on a double', rex: 'Throws better angry' } as Record<string, string>
  },
  help: {
    title: 'Keeping your nerve',
    text: 'The more there is at stake, the jumpier you get: in the Town Hall, in a final, on a match dart or after your opponent hits a 180. Your hand sways more and the green window gets a bit narrower. Big visits calm you down and rattle your opponent.',
    breathe: 'Hold ‘Breathe’ next to the board, or the E key on a computer. You can do it once per visit.',
    corner: 'Whoever’s in your corner in the story can calm you down once in a career match: tap the face next to ‘Breathe’, or press R on a computer.',
    tough: 'The Nerve skill helps most, along with Calm and experience. Checking out under pressure strengthens your nerve all by itself.',
    fair: 'There’s no pressure in practice, and only half with the ‘Easy’ and ‘Calm’ throw assists. You can switch it off altogether in Settings.'
  }
} as const;
