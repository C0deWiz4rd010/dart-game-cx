import type { Text } from '../../i18n/lang';
import type { hallDe } from './hall.de';
import type { PlushId } from '../../game/arcade/plush';
import type { PrizeId } from '../../game/arcade/prizes';
import type { CanId } from '../../game/arcade/vending';
import { greiferEn } from './greifer.en';

const lots = (n: number): string => (n === 1 ? '1 ticket' : `${n} tickets`);

/** Gewinntheke, Getränkeautomat und Wechsler der Spielhalle, dazu die Fundstücke im Album. */
export const hallEn: Text<typeof hallDe> = {
  lots,
  prizes: {
    text: 'Every machine pays out tickets. This is where they’re worth something.',
    pick: 'What’ll it be?',
    list: {
      'farbe:neon': ['Neon colours', 'Three colours for your flights: pink, green and blue. Charlie says they sting his eyes.'],
      'druck:pixel': ['8-bit pattern', 'A flight full of pixels, with a bat. You pick the colours.'],
      'geste:lotte': ['Robot dance', 'Lottie’s very own celebration. Zip, zap, zop.'],
      'deko:pluesch': ['Plush moves in', 'Every animal on your shelf moves into the Lucky Arrow. New ones follow on their own.']
    } satisfies Record<PrizeId, readonly [string, string]>,
    wish: 'Wish toy',
    wishText: 'Pick a cuddly toy you haven’t got yet.',
    wishDone: 'All twelve animals are yours. Respect.',
    roll: (n: number) => (n === 1 ? '1 token' : `${n} tokens`),
    rollText: 'For those who just can’t stop.',
    swap: (n: number) => `Swap: ${lots(n)}`,
    missing: (n: number) => `You need ${lots(n)} more`,
    got: 'It’s yours',
    from: (n: number) => `from ${lots(n)}`,
    where: { 'farbe:neon': 'You’ll find it at the Workbench under Flight and Print.', 'druck:pixel': 'You’ll find it at the Workbench under Flight and Print.', 'geste:lotte': 'You’ll find it on your character under Posture.', 'deko:pluesch': 'Pop into the pub and see.' } satisfies Record<PrizeId, string>,
    done: (name: string) => `${name}: all yours now!`,
    /** Hängt im Laden an dem, was es nur hier gibt. */
    only: 'Only for tickets at Lottie’s prize counter'
  },
  toy: (id: PlushId): string => greiferEn.toys[id][0],
  vending: {
    text: 'Eight flavours, all ice cold. The machine decides which one you get.',
    draw: (coins: number) => `Get a can: ${coins === 1 ? '1 coin' : `${coins} coins`}`,
    poor: 'You haven’t got enough coins for that.',
    stuck: ['It’s stuck! Give it a slap.', 'She’s wobbling. One more!', 'Nearly! Gently does it.'],
    slap: 'Give it a slap',
    out: (name: string) => `Clunk! ${name}${name.endsWith('!') ? '' : '.'}`,
    twice: (one: string, two: string) => `Clunk, clunk! ${one.replace(/!$/, '')} and ${two.replace(/!$/, '')}.`,
    fresh: 'New flavour!',
    kinds: (n: number, all: number) => `${n} of ${all} flavours`,
    tray: 'Can tray'
  },
  changer: {
    text: 'Turns coins into tokens. No going back, says Lottie.',
    swap: (n: number, coins: number) => `${n === 1 ? '1 token' : `${n} tokens`} for ${coins === 1 ? '1 coin' : `${coins} coins`}`
  },
  cans: {
    zitrone: ['Lemon Fizz', 'Knocks your socks off. Both of them.'],
    kirsche: ['Cherry Bang', 'Tastes of red.'],
    bullwasser: ['Bull Water', 'Dead centre between sweet and wet.'],
    minze: ['Mint Fresh', 'Even Charlie’s jokes seem fresh after it.'],
    kola: ['Cellar Cola', 'Been down there for years. Getting better.'],
    apfel: ['Core Blimey!', 'There’s already a dart in it.'],
    donner: ['Thunder Pop', 'Rumbles in your tum. Harmless.'],
    nachtflug: ['Night Flight', 'A rare one. Glows in the dark, allegedly.']
  } satisfies Record<CanId, readonly [name: string, line: string]>,
  album: {
    groups: { plush: 'Cuddly toys', cans: 'Cans' },
    count: (n: number) => (n === 1 ? 'Found once' : `Found ${n} times`),
    plushFrom: 'Waiting in the claw machine. Lottie will swap you it for tickets, too.',
    canFrom: 'Comes out of the drinks machine at the arcade, if you’re lucky.'
  }
};
