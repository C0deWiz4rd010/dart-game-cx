import type { Text } from '../../i18n/lang';
import type { arcadeModesDe } from './arcadeModes.de';
import type { ArcadeModeId } from '../../game/flow/modeEngine';
import type { LuckyRule } from '../../game/flow/modes/luckyMode';

const one = (n: number, single: string, many: string): string => `${n} ${n === 1 ? single : many}`;
const you = (name: string): boolean => name === 'You';

/** Texte der Spiele, die es nur am Automaten gibt. Tipps stehen in einer schmalen Leiste und bleiben kurz. */
export const arcadeModesEn: Text<typeof arcadeModesDe> = {
  list: {
    echo: { name: 'Echo', text: 'A moth is hiding in the dark. Each dart tells you how far off you were.' },
    fuse: { name: 'Lights Out', text: 'Each number counts only once, then its lamp goes out. Throw into the dark and you get a zap.' },
    bite: { name: 'Vampire Bite', text: 'Three red numbers: hit one to suck points from the richest player. The bull is garlic.' },
    spin: { name: 'Dizzy Spin', text: 'The number ring spins. You score whatever number is over your dart.' },
    cutthroat: { name: 'Cut-Throat', text: 'Cricket with a mean streak: the others get your points. Fewest points wins.' },
    shanghai: { name: 'Shanghai', text: 'Round 1 on the 1, round 7 on the 7. Single, double and treble together win on the spot.' },
    split: { name: 'Split Score', text: 'A new target every round. Miss with all three darts and your points are halved.' },
    killer: { name: 'Killer', text: 'Hit your number three times, then take the others’ lives. Anyone not starting gets one mark free.' },
    highscore: { name: 'High Score', text: 'Seven visits, only your best three count.' },
    runner: { name: 'Chase the Light', text: 'The light runs round the board and speeds up. Aim where it’s about to be.' },
    memory: { name: 'Memory', text: 'The board shows a sequence, then tests you on it. It gets longer every round.' },
    territory: { name: 'Turf War', text: 'Each hit claims a number or builds its wall higher. Most turf wins. Whoever starts already owns two numbers.' },
    tictac: { name: 'Three in a Row', text: 'The board is your grid. Three marks claim a square, three squares in a row win. Anyone not starting has one mark in the middle.' },
    bomb: { name: 'Bomb', text: 'Everyone against the clock: hit the golden wires. A red one costs you time.' },
    jackpot: { name: 'Jackpot', text: 'Each dart is worth more as more fields turn red. Red or a miss loses the pot. Bank or carry on?' },
    lucky: { name: 'Lucky Spot', text: 'A new rule every round, the same for everyone.' },
    ladder: { name: 'Snakes and Ladders', text: 'A double moves two squares, a treble three. Green climbs, red slides. Anyone not starting begins on square 4.' },
    boss: { name: 'Light Duel', text: 'Eight rounds, and the lit field scores four times. The machine plays tricks, but warns you first.' }
  } as Record<ArcadeModeId, { name: string; text: string }>,
  groups: { classic: 'Classics', light: 'With lights', party: 'Party' },
  bank: (points: number) => `Bank ${points}`,
  banked: (points: number) => `${one(points, 'point', 'points')} banked`,
  gain: (field: string, points: number) => `${field} · +${points}`,
  shut: 'Doesn’t count',
  round: (n: number, all: number) => `Round ${n} of ${all}`,
  rows: { points: 'Points', lives: 'Lives', land: 'Turf', cells: 'Squares', wires: 'Wires', bombs: 'Bombs', place: 'Square' },
  solo: 'Done it!',
  wires: (n: number) => one(n, 'wire', 'wires'),
  double: 'Double',
  triple: 'Treble',
  bull: 'Bull',
  cutthroat: { closed: (n: number, all: number) => `${n} of ${all} closed`, others: (field: string, points: number) => `${field} · +${points} to the others` },
  shanghai: { tip: (n: number) => `Only the ${n} counts`, missing: (field: string) => `Shanghai with ${field}` },
  split: { tip: (target: string) => `Target: ${target}`, safe: 'Safe, keep scoring', halved: (points: number) => `Halved! −${points}` },
  killer: {
    own: (n: number) => `Your number: ${n}`, hunt: (numbers: readonly number[]) => `Hunt: ${numbers.join(', ')}`,
    note: (marks: number, all: number) => (marks >= all ? 'Armed' : `${marks} of ${all}`),
    arming: (n: number | string, marks: number, all: number) => `${n}: ${marks} of ${all}`, armed: 'Now you’re armed!',
    shot: (name: string, n: number) => `${name} ${you(name) ? 'lose' : 'loses'} ${one(n, 'life', 'lives')}`, out: (name: string) => `${name}${you(name) ? '’re' : ' is'} out!`
  },
  echo: {
    first: 'Throw an echo into the dark', left: (n: number) => (n === 1 ? 'It can only be here now' : `${n} hiding places left`), away: (n: number, steps: number) => `${n}: ${one(steps, 'field', 'fields')} off`,
    off: (steps: number) => `${steps} off`, swarm: 'It’s in the green fields', caught: (points: number) => `Moth caught! +${points}`, moths: (n: number) => one(n, 'moth', 'moths')
  },
  fuse: { lit: (n: number) => `${one(n, 'lamp', 'lamps')} still on`, out: (n: number, points: number) => `${n} is out · +${points}`, last: (points: number) => `Last lamp! +${points}`, shock: (points: number) => (points > 0 ? `Bzzt! −${points}` : 'Bzzt! Already dark here'), woken: (n: number) => (n === 0 ? 'Everything’s still lit' : `${one(n, 'lamp', 'lamps')} back on`) },
  bite: {
    tip: (necks: readonly number[]) => `Red: ${necks.join(', ')}`, dawn: (necks: readonly number[]) => `Dawn’s coming · Red: ${necks.join(', ')}`, bitten: (name: string, points: number) => `Bit ${you(name) ? 'you' : name}! +${points}`, dry: 'Nothing to suck here', garlic: 'Garlic! Safe until your next visit', safe: 'Garlic', prey: (name: string) => `Prey: ${name}`
  },
  spin: { tip: (n: number) => `The ${n} is on top`, dizzy: 'Spins after every dart' },
  highscore: { tip: 'Your best three count' },
  runner: { tip: 'Hit the light', spoken: (n: number, right: boolean, seconds: number) => `Light starts at ${n} and moves ${right ? 'clockwise' : 'anticlockwise'}, one field every ${seconds === 1 ? 'second' : `${seconds.toLocaleString('en-GB')} seconds`}`, near: (n: number) => `Close! The light was on ${n}`, far: (n: number) => `The light was on ${n}` },
  memory: { watch: 'Watch closely …', ask: (n: number) => `Throw no. ${n}`, wrong: (place: number, n: number) => `No. ${place} was ${n}` },
  territory: {
    free: (n: number) => (n === 0 ? 'All taken' : `${one(n, 'number', 'numbers')} free`), taken: (n: number) => `The ${n} is yours`, wall: (n: number) => `Wall on ${n} built up`, crack: (n: number) => `Wall on ${n} crumbling`, free1: (n: number) => `The ${n} is free again`,
    full: 'Wall’s at full height'
  },
  tictac: { tip: 'Three marks a square', marks: (n: number, all: number) => `${n} of ${all} marks`, taken: 'Square claimed!', gone: 'Already taken' },
  bomb: {
    info: (seconds: number, bomb: number) => `${seconds} s · Bomb ${bomb}`, tip: (n: number, all: number) => `Wire ${n} of ${all}`,
    cut: 'Wire cut!', defused: (seconds: number) => `Bomb defused! +${seconds} s`, wrong: 'Wrong wire! −5 s', none: 'No wire hit'
  },
  jackpot: { tip: (times: number, jackpot: number) => `Scores ×${times} · Jackpot ${jackpot}`, lost: (points: number) => (points > 0 ? `${points} gone!` : 'Nothing in the pot'), won: (points: number) => `Jackpot! +${points}`, second: (points: number) => `Second chance! ${points} stay` },
  ladder: { up: (n: number) => `Ladder in ${n}`, down: (n: number) => `Snake in ${n}`, goal: (n: number) => `${n} to the finish`, climbed: (n: number) => `Ladder! Up to ${n}`, slid: (n: number) => `Snake! Down to ${n}`, at: (n: number) => `On to square ${n}`, done: 'Home!' },
  lucky: {
    doubles: 'Doubles count ×4', even: 'Evens only, doubled', odd: 'Odds only, doubled', small: '1 to 10 count ×5', flip: 'Back to front: 1 scores 20', bull: 'Bull counts ×4',
    noRings: 'No rings allowed', left: 'Left only, doubled', last: 'Third dart trebled', twins: 'Same number trebled'
  } as Record<LuckyRule, string>
};
