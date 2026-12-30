import type { Text } from '../../i18n/lang';
import type { taleDe } from './tale.de';
import type { ChapterId } from '../../game/tale/chapters';
import type { VenueId } from '../../game/bar/sites';
import type { FigureId } from '../../game/characters/figures';
import type { TierId } from '../../game/career/ladder';

import { careerEn } from './career.en';

const taler = (n: number): string => (n === 1 ? '1 coin' : `${n.toLocaleString('en-GB')} coins`);

/** Alles rund um die Geschichte. Die Gespräche selbst stehen in `tale/`. */
export const taleEn: Text<typeof taleDe> = {
  title: 'Save the Arrow',
  kind: 'Story',
  no: (n: number) => `Chapter ${n + 1}`,
  chapters: {
    runde: ['Last Orders', 'Charlie’s been told to clear out of the Arrow. The regulars chip in.'],
    wasser: ['Strange Waters', 'Down at the harbour, money and honour are on the line.'],
    zelt: ['Tent Talk', 'Brass band, gingerbread and a suspiciously good offer.'],
    heim: ['Home Game', 'The Town Hall. Rex has a choice to make.'],
    palast: ['The Palace Calls', 'Dr Frost gets you ready for your first taste of real pressure.'],
    krone: ['Crown', 'One last match against Victor Crown.']
  } as Record<ChapterId, [string, string]>,
  /** Was gerade zu tun ist, je Schritt. */
  goals: {
    brief: 'Charlie’s got post',
    auswahl: 'Beat Harry with the house darts',
    glas: 'An egg jar on the bar',
    spende: 'Drop something in the egg jar',
    dunkel: 'Mia has an idea',
    kerzen: 'Beat Mia by candlelight',
    aufbruch: 'Cashing up',
    moin: 'Off to the Salty Ghost',
    boden: 'Beat George, doubles only',
    post: 'Enoch’s got post',
    flut: 'Play Enoch for the pot',
    kante: 'Play Enoch for the pot',
    topf: 'What’s in the pot',
    blasmusik: 'Beer tent Saturday',
    rabatt: 'Beat Old Wally, discount and all',
    angebot: 'Table nine',
    samt: 'Beat Violet in the spotlight',
    vorhang: 'The curtain falls',
    banner: 'Off to the Town Hall',
    vorkampf: 'Beat Ronnie with Rex’s darts',
    vertrag: 'Rex and the contract',
    hauptkampf: 'Beat Rex in his own hall',
    glanz: 'Beat Rex, who’s properly cross now',
    heimsieg: 'A cheque that’s far too big',
    nerven: 'An appointment with Dr Frost',
    puls: 'Keep your nerve against Dr Frost',
    drahtseil: 'The results',
    quali: 'Qualifier: beat the Accountant',
    partner: 'Silver and Partners',
    beichte: 'Harry has something to say',
    finale: 'Final against Victor Crown',
    neundarter: 'Nine darts',
    zuhause: 'Home to the Arrow',
    // Stammgäste
    heinz1: 'An old bus ticket', heinz2: 'Dress rehearsal', heinzMatch: 'Play Harry, for Rosie’s sake', heinz3: 'Confetti on Sunday',
    mia1: 'It’s ever so quiet', mia2: 'Day five, no voice', miaMatch: 'Beat Mia, and no laughing', mia3: 'Mia says ahem',
    kalle1: 'Half a pork pie', kalle2: 'Twelve plates', kalleMatch: 'Beat Charlie or taste the lot', kalle3: 'The missing something',
    bruno1: 'A note under the stool', bruno2: 'Does it rhyme?', brunoMatch: 'Barney practice, doubles only', bruno3: 'Annie’s birthday',
    selma1: 'Luck in a test tube', selma2: 'Nine standard candles', selmaMatch: 'The experiment: beat Dr Frost', selma3: 'The results',
    rex1: 'Rex in a coat', rex2: 'Friday without sparkle', rexMatch: 'Beat Reginald at the Town Hall', rex3: 'The third row',
    lotte1: 'In the change machine', lotte2: 'It was one leg all', lotteMatch: 'Throw for Lottie against Harry', lotte3: 'The fourth title'
  } as Record<string, string>,
  jar: {
    title: 'Egg jar',
    of: (n: number, all: number) => `${n.toLocaleString('en-GB')} of ${taler(all)}`,
    give: (n: number) => `Put ${careerEn.coins(n)} in the jar`,
    text: 'Brings luck, says Barney’s mum. The money really is gone, mind.',
    short: (n: number) => `You’re ${careerEn.coins(n)} short. A match at the pub will help.`,
    thanks: 'Clink!'
  },
  start: 'Start the story',
  goOn: 'On with the story',
  retry: 'Have another go',
  scene: 'Next',
  play: (name: string) => `Play ${name}`,
  later: 'Later',
  look: { kneipe: 'Stay in the pub a bit', hafen: 'Stay at the harbour', zelt: 'Back to the pub for now' } as Partial<Record<VenueId, string>>,
  lookAny: 'Stick around a bit',
  toBook: 'To the pub book',
  skip: 'Skip',
  tap: 'Tap to carry on',
  you: 'You',
  choose: 'What do you say?',
  again: 'Watch again',
  done: (n: number) => `Chapter ${n + 1} done`,
  reward: (n: number) => `${careerEn.coins(n)} for you`,
  newSet: 'in your case',
  newDecor: 'at the pub',
  raised: (n: number) => `${taler(n)} for the egg jar`,
  corner: (name: string) => `In your corner: ${name}`,
  needs: { kneipe: '', verein: 'Carries on once you’ve joined the club in your Career', stadt: 'Carries on once you reach the Town Hall in your Career' } as Record<TierId, string>,
  toCareer: 'To Career',
  end: 'The Arrow is saved',
  endText: 'That’s the story told. Pop back and watch your favourite scenes whenever you like.',
  /** Einmal im Match darf die Ecke helfen. */
  help: {
    call: 'Corner',
    label: (name: string) => `Ask ${name} in your corner to calm you down, once a match`,
    text: (name: string) => `${name} can settle you once a match. Tap the face beside the board when your pulse starts racing.`,
    says: {
      heinz: ['Breathe. That board’s not going anywhere.', 'Shoulders down. One dart at a time.'],
      mia: ['YOU CAN DO THIS! And now really quietly: you can do this.', 'Think of something funny! Charlie’s haircut!'],
      kalle: ['Pretend it’s just a Tuesday down ours.', 'There’s a cold one after. No rush at all.'],
      enno: ['Calm seas.', 'Let the wave go by. Then throw.'],
      rex: ['Chin up, shoulders back. They’re only watching.', 'Smile. Then they’ll think you know something.'],
      selma: ['In for four seconds, out for six.', 'The board is as far away as ever. 2.37 metres.'],
      violetta: ['Eyes shut. Curtain up. Everybody loves you.', 'That tingle is applause waiting to happen.']
    } as Partial<Record<FigureId, readonly string[]>>,
    anyone: ['Easy does it. You’ve got this.', 'Deep breath, then throw.']
  },
  failed: 'That scene won’t load just now',
  /** Besonderheiten eines Matches: kurz für die Tafel, lang für die Karte. */
  rules: {
    only: 'Only doubles count today',
    onlyText: 'Only doubles count. Anything else scores nothing, but does no harm either.',
    borrowedText: (name: string) => `You’re throwing borrowed darts: ${name}.`,
    softText: 'This one’s on the machine.',
    dimText: 'It’s candles only. The board is darker than usual.',
    spotText: 'There’s just one spotlight. The board is darker than usual.',
    roundText: 'There’s a lot riding on this. Your pulse is faster than usual.',
    aheadText: (name: string, n: number) => `${name} starts ${n === 1 ? '1 point' : `${n} points`} ahead.`,
    behindText: (n: number) => `You start ${n === 1 ? '1 point' : `${n} points`} ahead.`
  }
};
