import type { Text } from '../../i18n/lang';
import type { sidesDe } from './sides.de';
import type { SideId } from '../../game/tale/sides';
import { careerEn } from './career.en';

/** Die kleinen Geschichten der Stammgäste. Was sie sagen, steht in `tale/stammgaeste.ts`. */
export const sidesEn: Text<typeof sidesDe> = {
  title: 'The regulars’ stories',
  about: 'The better they know you, the more they tell you. Beat someone, help with an errand and listen.',
  kind: (name: string) => `${name}’s story`,
  list: {
    heinz: ['End of the Line', 'It’s Harry’s golden wedding, and he only wants one thing: to lose properly.'],
    mia: ['Radio Silence', 'Mia’s lost her voice. Suddenly the whole pub can hear the fridge.'],
    kalle: ['Nan’s Secret', 'The pork pies are missing something. Something small. And sour.'],
    bruno: ['Calluses and Couplets', 'Barney is writing a poem and would much rather be bending a gate.'],
    selma: ['Page 215', 'Dr Frost proves there’s no such thing as luck. Nearly.'],
    rex: ['No Sparkle', 'Rex’s jacket has shrunk. So has his confidence.'],
    lotte: ['The 1994 Final', 'The power went in the middle of the last leg. It’s still one all.']
  } as Record<SideId, [string, string]>,
  /** Das Andenken am Ende. */
  keepsakes: {
    heinz: ['Wedding photo', 'Harry and Rosie, fifty years after that first dart. Blurry from laughing.'],
    mia: ['A quiet note', 'The only note Mia ever wrote without an exclamation mark.'],
    kalle: ['Nan’s recipe', 'Line four stays between us.'],
    bruno: ['Barney’s best copy', 'It doesn’t all rhyme. Annie cried anyway.'],
    selma: ['Sterile luck', 'A clover in a test tube, file number 215. Result: ‘Yes.’'],
    rex: ['Little jacket', 'Ninety degrees, two hours. Now fits a teddy.'],
    lotte: ['Silver token', 'The fourth title. Sat in the change machine for thirty-two years.']
  } as Record<SideId, [string, string]>,
  keepsake: 'Keepsake',
  hangs: 'It’s up on the Arrow’s noticeboard.',
  locked: (name: string) => `Beat ${name} once and you’ll hear more.`,
  lockedLotte: 'Join the club and Lottie will tell you.',
  start: (name: string) => `Hear ${name} out`,
  goOn: 'Next',
  favour: (name: string) => `Do ${name} a favour`,
  favourText: (name: string) => `Run an errand for ${name}. Then the story carries on.`,
  done: 'Told',
  end: (title: string) => `That’s ‘${title}’ told`,
  coins: (n: number) => `${careerEn.coins(n)} for you`,
  cheer: (name: string) => `New celebration: ${name}`
};
