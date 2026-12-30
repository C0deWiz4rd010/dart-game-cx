import type { Text } from '../../i18n/lang';
import type { betDe } from './bet.de';
import type { Bet } from '../../game/extras/bet';
import { fieldById } from '../../game/rules/board';

const doubleOf = (id: string): string => (id === 'D25' ? 'the bull' : `double ${fieldById(id).segment}`);

/** Checkout-Wette mitten im Match. */
export const betEn: Text<typeof betDe> = {
  kicker: 'A bet at the bar',
  /** So fordert jeder heraus. */
  dares: {
    heinz: 'Listen, you’ll never manage it. Or will you?',
    mia: 'Bet you don’t dare!',
    kalle: 'I’ll put something up. But only if you do it just so.',
    bruno: 'ANYONE’S hand would shake at that. Prove me wrong!',
    lotte: 'Fancy a little game? The stake’s on me.'
  } as Record<string, string>,
  /** Was die Wettenden vom Rand aus dazu sagen. */
  says: {
    taken: { heinz: 'Done! I’ll have a little sit down.', mia: 'Deal! I’m watching every bit.', kalle: 'Done. It’s on the slate.', bruno: 'You’re on! I’ll get the popcorn.', lotte: 'Stake’s down. Good luck!' },
    near: { heinz: 'This is it! Stay calm.', mia: 'Ooh! This is your chance!', kalle: 'There it is. Nice and easy.', bruno: 'No shaking! DON’T you shake!', lotte: 'Now or never!' },
    lost: { heinz: 'Told you so. Chin up!', mia: 'Ha! Next time, maybe.', kalle: 'Shame. Costs you nowt, though.', bruno: 'I’d have missed it too.', lotte: 'So close. Try again tomorrow!' },
    won: { heinz: 'Blimey! Here, you’ve earned it.', mia: 'Whaaat? Fine, take it!', kalle: 'Respect. A promise is a promise.', bruno: 'Nobody’ll ever believe this!', lotte: 'And we have a winner!' }
  } as Record<'taken' | 'near' | 'lost' | 'won', Record<string, string>>,
  /** Kurz auf dem Schild am Rand. */
  goal: ({ field, rest }: Pick<Bet, 'field' | 'rest'>): string => (field ? (field === 'D25' ? 'Bull' : field) : String(rest)),
  spoken: (name: string, task: string, prize: string) => `Bet with ${name}: ${task}. Prize: ${prize}`,
  task: ({ field, rest }: Pick<Bet, 'field' | 'rest'>): string => (field ? `Finish this leg on ${doubleOf(field)}` : `Check out your ${rest} this visit`),
  prize: 'Your prize',
  free: 'If you miss, it costs you nothing.',
  take: 'You’re on!',
  leave: 'Best not',
  from: (name: string) => `Bet with ${name}`,
  won: 'Bet won!',
  band: (won: number, all: number) => `A present after ${all} bets won, ${won} so far`,
  bandComing: (name: string, won: number, all: number) => `${name}: yours after winning ${all} match bets, ${won} so far`
} as const;
