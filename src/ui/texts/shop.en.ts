import type { Text } from '../../i18n/lang';
import type { shopDe } from './shop.de';
import type { ShelfId } from '../../game/career/shop';

export const shopEn: Text<typeof shopDe> = {
  title: 'Shop',
  shelves: { set: 'Darts', teil: 'Parts', flight: 'Flights', outfit: 'Clothes', geste: 'Moves', deko: 'Decor' } as Record<ShelfId, string>,
  pick: 'Which shelf?',
  goods: 'What’s on offer',
  isNew: 'New',
  news: (n: number) => (n === 1 ? 'Something new in the shop' : `${n} new things in the shop`),
  owned: 'Yours',
  prize: 'Reward',
  prizeText: 'Money can’t buy this one. You get it as a gift.',
  missing: (coins: string) => `You’re ${coins} short`,
  buy: (price: string) => `Buy: ${price}`,
  bought: (name: string) => `${name}: now yours`,
  earn: 'Earn coins',
  toHall: 'To the arcade',
  toPub: 'To the pub',
  toTale: 'To the pub book',
  toLeague: 'Arcade League',
  test: 'Test throw',
  back: 'To the shop',
  /** Vergleich mit den eigenen Darts. */
  versus: (name: string) => `Compared with ${name}`,
  onSet: (name: string) => `Fitted to ${name}`,
  use: { set: 'Use these', teil: 'Fit it', flight: 'Fit it', outfit: 'Put it on', geste: 'Use this one', deko: 'See it in the bar' } as Record<ShelfId, string>,
  /** Haken neben dem Kaufknopf. */
  atOnce: { set: 'Use straight away', teil: 'Fit straight away', flight: 'Fit straight away', outfit: 'Wear straight away', geste: 'Use straight away', deko: '' } as Record<ShelfId, string>,
  boughtAndUsed: (name: string) => `${name} bought and put to use`,
  inUse: { set: 'You’re using these', teil: 'It’s on your dart', flight: 'It’s on your dart', outfit: 'You’re wearing it', geste: 'That’s your move', deko: 'It’s in the bar' } as Record<ShelfId, string>,
  bench: 'To the bench',
  outfit: 'Pick colours and logo on your character.',
  gesture: 'How you celebrate your wins.',
  arcade: 'For Lottie’s Strike Zone',
  pub: 'For the Arrow',
  open: 'Open the shop',
  look: 'Darts, parts, clothes and decor. Looking and trying costs nothing.'
} as const;
