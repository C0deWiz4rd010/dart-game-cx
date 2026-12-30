import type { Text } from '../../i18n/lang';
import type { styleDe } from './style.de';
import type { StyleId } from '../../game/rpg/style';

/** Texte der vier Spielstile. */
export const styleEn: Text<typeof styleDe> = {
  title: 'Your play style',
  none: 'None yet',
  locked: (level: number) => `From level ${level}, Lottie shows you four playing styles. Each has a trick you set off yourself.`,
  ask: 'Pick whatever suits you. You can switch any time, just not in the middle of a match.',
  hint: 'The button next to the board fills up as you play. When it’s full, tap it or press Q and the trick applies to your next dart. You can save it for a double, too. There are no tricks on a level playing field or in practice.',
  open: (level: number) => `Level ${level}: you can now pick a playing style at training with Lottie!`,
  key: 'Q key',
  list: {
    ruhepol: { name: 'Rock', trick: 'Steady hand', text: 'One dart where your hand sways only half as much.', charge: 'Charges when you hold your hand still.' },
    showman: { name: 'Showman', trick: 'Call it', text: 'You call treble, double or bull and throw more accurately. Hit it and the trick is full again at once.', charge: 'Charges with every treble, double and bull.' },
    kracher: { name: 'Banger', trick: 'Full pelt', text: 'A fast dart with twice as long to let go. It scatters a bit more in return.', charge: 'Charges when you let go at just the right moment.' },
    rechner: { name: 'Brainbox', trick: 'Plan B', text: 'A far more accurate dart at the field suggested at the top. If nothing’s suggested, it works anywhere.', charge: 'Charges when you hit exactly the field you aim at.' }
  } as Record<StyleId, { name: string; trick: string; text: string; charge: string }>,
  /** Auf „Ruhig“ zählt kein Zeitfenster. */
  calmKracher: 'A fast dart, and your hand only sways half as much. It scatters a bit more in return.',
  calmCharge: 'With your throw assist, charges with every dart.',
  button: {
    loading: (trick: string, percent: number) => `${trick}, ${percent} per cent charged`,
    ready: (trick: string) => `Use ${trick}`,
    armed: (trick: string) => `Cancel ${trick}`
  },
  /** Steht über der Scheibe, solange der Kniff scharf ist. */
  armed: (trick: string, field: string) => `${trick}: ${field}`,
  bold: 'Treble, double or bull',
  only: (field: string) => `only on ${field}`,
  hit: (trick: string) => `${trick} pays off!`
} as const;
