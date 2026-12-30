import type { Text } from '../../i18n/lang';
import type { nightDe } from './night.de';
import type { NightModeId } from '../../game/flow/modeEngine';

/** Alles, was die NACHTSCHICHT sagt. Auf der Röhre steht es in Großbuchstaben. */
export const nightEn: Text<typeof nightDe> = {
  name: 'NIGHT SHIFT',
  slogans: ['NIGHT SHIFT', 'Flix is flagging', 'Aim quietly, please', 'Bite first, pay later', 'No lights on in here', 'Coin in, nightmare out', 'Sleep is overrated', 'Closed in daytime'],
  start: 'Night night!',
  turn: (name: string) => (name === 'You' ? 'Your turn' : name),
  miss: 'Missed',
  misses: ['Hit the wall', 'Ouch, says the wall', 'Flix yawns', 'Meant that, did ya?'],
  bounce: 'Bounce-out!',
  echo: { away: (n: number) => `${n} off`, hot: 'Hot!', warm: 'Warm', cold: 'Freezing', swarm: 'I hear things', caught: 'Got it!', left: (n: number) => (n === 1 ? 'One hiding place left' : `${n} hiding places`) },
  fuse: { out: (n: number) => `${n} is out`, shock: 'Bzzt!', shockSmall: 'Already dark', wake: (n: number) => (n > 0 ? 'Let there be light' : 'All still lit'), last: 'Pitch black!', lit: (n: number) => (n === 1 ? '1 lamp' : `${n} lamps`) },
  bite: { bitten: 'Slurp!', from: (name: string, n: number) => `${n} from ${name === 'You' ? 'you' : name}`, dry: 'Bloodless', garlic: 'Garlic!', garlicSmall: 'No one bites you', dawn: 'Dawn’s coming', prey: (name: string) => `Prey: ${name}`, safe: 'Garlic' },
  spin: { spin: 'Hold tight!', top: (n: number) => `Top: ${n}`, dizzy: 'I feel sick' },
  points: (n: number) => `+${n}`,
  win: (name: string) => (name === 'You' ? 'You win!' : `${name} wins!`),
  solo: 'Clocking off!',
  playoff: 'Bull-off!',
  timeUp: 'Time’s up!',
  fromBull: (mm: number | null) => (mm === null ? 'Ouch!' : `${Math.round(mm)} mm`),

  card: {
    title: 'NIGHT SHIFT',
    greet: 'Flix is hanging ready. What’s it to be?',
    pick: 'Which game?',
    who: 'Who’s playing?',
    kinds: { solo: 'Solo', rivals: 'Against guests', people: 'Friends, one device' },
    count: 'How many?',
    start: 'Lights out!',
    best: (points: number) => `Best ${points}`,
    noBest: 'No record yet',
    rules: 'How to play',
    alone: 'solo',
    against: (names: string) => `against ${names}`,
    needsTwo: 'Biting takes two',
    change: 'Change'
  },
  unveil: {
    ready: 'You’ve beaten the DART-O-MATIC. Lottie holds out a corner of the tarp to you.',
    pull: 'Pull off the tarp',
    pullText: 'On three. Three!',
    lotte: ['Ta-da! NIGHT SHIFT. Built it myself.', 'That’s Flix up there. Don’t feed him.', 'Pit Pixel’s a tiny bit jealous.']
  },
  short: {
    echo: 'Catch the moth in the dark',
    fuse: 'Each number counts once',
    bite: 'Suck points off the others',
    spin: 'The number ring spins'
  } satisfies Record<NightModeId, string>
} as const;
