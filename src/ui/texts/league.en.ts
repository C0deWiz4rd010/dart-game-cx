import type { Text } from '../../i18n/lang';
import type { leagueDe } from './league.de';
import type { BossTrick } from '../../game/flow/modes/bossMode';

/** Texte der Arcade-Liga und des DART-O-MAT. */
export const leagueEn: Text<typeof leagueDe> = {
  title: 'Arcade League',
  intro: 'Six rivals, each at their favourite game. Then the machine has a go itself.',
  tile: (won: number, all: number) => `${won} of ${all}`,
  names: { automat1: 'DART-O-MATIC I', automat2: 'DART-O-MATIC II', automat3: 'DART-O-MATIC III' } as Record<string, string>,
  says: {
    heinz: '‘Halving? A pensioner always has a bit left.’',
    mia: '‘The light runs. So do I!’',
    kalle: '‘Three good ’uns out of seven. Easy after closing.’',
    bruno: '‘Banking is for the SCARED.’',
    selma: '‘My memory has no gaps. Does yours?’',
    lotte: '‘My place, my turf. Come and get it.’',
    automat1: 'Plays tricks in three rounds and warns you first.',
    automat2: 'Tricks in nearly every round, and aims better.',
    automat3: 'Two tricks at once, and all three at the end.'
  } as Record<string, string>,
  strength: (n: number) => `Average ${n}`,
  reward: (coins: number) => `Win: ${coins === 1 ? '1 coin' : `${coins} coins`}`,
  prize: 'Plus the Laser Light set and an achievement',
  won: (n: number) => (n === 1 ? 'Beaten once' : `Beaten ${n} times`),
  next: 'Up next',
  locked: 'Still locked',
  lockedText: 'Beat the one before first.',
  play: (name: string) => `Take on ${name}`,
  goOn: (name: string) => `Next up: ${name}`,
  again: 'Once more',
  back: 'To league',
  done: 'You’ve won the lot. The machine wants the complaints desk.',
  tricks: {
    dark: { name: 'Power cut', tip: 'Remember the light', short: 'Memorise' },
    swap: { name: 'Lamps swapped', tip: 'Target is opposite', short: 'Opposite' },
    rush: { name: 'Time crunch', tip: 'Throw quickly', short: 'Hurry' }
  } as Record<BossTrick, { name: string; tip: string; short: string }>,
  tip: 'The light scores ×4',
  lamp: (n: number) => `The ${n} is lit`,
  time: (seconds: number) => `${seconds} s`,
  hit: (field: string, points: number) => `Spot on! ${field} · +${points}`
} as const;
