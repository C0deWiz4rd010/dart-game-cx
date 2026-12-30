import type { Text } from '../../i18n/lang';
import type { roadDe } from './road.de';
import type { Reward, Wear, WearKind } from '../../game/rpg/road';

type Names = { [K in WearKind]: Record<NonNullable<Wear[K]>, readonly [name: string, text: string]> };

const names: Names = {
  band: {
    leder: ['Leather band', 'A flea market find with a coin pocket: 3 extra coins a win'],
    schweiss: ['Sweatband', 'Towelling, with a stripe to match your shirt'],
    mia: ['Friendship band', 'Knotted by Mia. Bright threads tie your three darts together'],
    uhr: ['Pocket watch strap', 'From Harry. It ticks out loud when you’re on a finish'],
    bruno: ['Studded cuff', 'From Barney’s forge. The studs rattle when you celebrate'],
    rex: ['Glitter bangle', 'From Rex. Good hits sparkle'],
    wette: ['Wager band', 'Plaited red and gold, for three wagers won at the bar']
  },
  sign: {
    daumen: ['Thumbs up', 'Simple and heartfelt'],
    victory: ['Victory', 'A proud V for the cameras'],
    eins: ['Number one', 'One finger says it all'],
    rock: ['Rock horns', 'Loud, even on mute']
  },
  entrance: {
    gruss: ['Wave', 'A hello to the room'],
    spot: ['Lights down, spot on', 'The room goes dark, then it’s all yours'],
    neon: ['Neon storm', 'Every light pulses as you walk on'],
    verbeugung: ['Take a bow', 'Proper old school'],
    konfetti: ['Confetti shower', 'Party before it’s begun']
  },
  glow: {
    minze: ['Mint', 'Hits glow pale green'],
    rosa: ['Pink', 'Hits glow pink'],
    eis: ['Ice', 'Hits glow ice blue'],
    violett: ['Violet', 'Hits glow violet'],
    feuer: ['Fire', 'Hits glow orange'],
    regenbogen: ['Rainbow', 'Hits glow every colour going'],
    bernstein: ['Amber', 'Hits glow as warm as a mild ale'],
    polarlicht: ['Aurora', 'Hits glow like the northern sky'],
    mitternacht: ['Midnight', 'Hits glow deep blue']
  }
};

/** Was klingt oder etwas bringt. Alles andere sieht man nur. */
const NOTICED: Record<string, string> = { 'band-leder': 'Earns you coins', 'band-uhr': 'You can hear it', 'band-bruno': 'You can hear it', 'entrance-spot': 'You can hear it', 'entrance-neon': 'You can hear it' };

/** Texte zur Stufenleiste, zum Anlegen und zum Aufstieg. */
export const roadEn: Text<typeof roadDe> = {
  title: 'Your road',
  kinds: { band: 'Wristband', sign: 'Hand sign', entrance: 'Walk-on', glow: 'Glow colour' } as Record<WearKind, string>,
  names,
  none: { band: 'None', sign: 'Fist', entrance: 'Low-key', glow: 'As usual' } as Record<WearKind, string>,
  noneText: { band: 'Your wrist stays bare', sign: 'The classic after a big throw', entrance: 'Just a quick nod to the room', glow: 'The better the hit, the warmer the light' } as Record<WearKind, string>,
  close: 'Done',
  locked: (how: string) => `${how}. Just for a look`,
  worn: 'You’re wearing this',
  /** Woran man merkt, dass man es trägt. */
  noticed: (kind: WearKind, id: string | null): string | null => (id === null ? null : NOTICED[`${kind}-${id}`] ?? 'Just for show'),
  textOf: (reward: Reward): string | null => (reward.kind === 'talent' || reward.kind === 'style' ? null : (names[reward.kind] as Record<string, readonly [string, string]>)[reward.id][1]),
  fromLevel: (level: number) => `From level ${level}`,
  fromFame: (fame: number) => `From ${fame.toLocaleString('en-GB')} fame`,
  fromGift: (from: string, have: number, wins: number) => `A present from ${from} after ${wins === 1 ? 'one win' : `${wins} wins`}, ${have} so far`,
  next: (kind: string, name: string, level: number) => `${kind}: ${name} at level ${level}`,
  gift: (name: string, from: string, have: number, wins: number) => `${name}: ${from} gives it to you after ${wins === 1 ? 'one win' : `${wins} wins`}, ${have} so far`,
  rewardOf: (reward: Reward): readonly [name: string, kind: string] =>
    reward.kind === 'talent' ? ['Talent point', 'For a beer mat'] : reward.kind === 'style' ? ['Playing style', 'Pick it at Lottie’s'] : [(names[reward.kind] as Record<string, readonly [string, string]>)[reward.id][0], roadEn.kinds[reward.kind]],
  up: {
    kicker: 'Charlie rings the bell',
    title: (from: number, to: number) => (to - from > 1 ? `Level ${to}, that’s ${to - from} levels in one go!` : `Level ${to}!`),
    fresh: 'New for you',
    since: 'Since the last do',
    average: 'Average',
    from: 'before',
    now: 'now'
  }
};
