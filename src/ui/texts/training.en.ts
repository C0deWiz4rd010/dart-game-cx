import type { Text } from '../../i18n/lang';
import type { trainingDe } from './training.de';
import type { Advice } from '../../game/rpg/drills';
import type { SkillId } from '../../game/rpg/state';

const many = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;

/** Texte der Trainingsecke. */
export const trainingEn: Text<typeof trainingDe> = {
  title: 'Training',
  mode: 'Drill',
  tile: 'Six drills with Lottie',
  start: (name: string) => `Start ${name}`,
  back: 'To training',
  today: (left: number) => (left > 0 ? `Today ${left === 1 ? 'one more drill counts' : `${left} more drills count`} in full, after that half.` : 'Any more drills today still count half.'),
  advice: 'Lottie says',
  value: (name: string, n: number) => `${name}: ${n} of 6`,
  next: (points: number, value: number) => `${points.toLocaleString('en-GB')} more practice ${points === 1 ? 'point' : 'points'} to reach ${value}`,
  effect: (what: string, now: string, next: string | null, level: number) => `${what} Now ${now}${next === null ? '' : `, at level ${level} ${next}`}.`,
  onward: (name: string, points: number, left: number, level: number) => `${name}: +${points.toLocaleString('en-GB')}, ${left.toLocaleString('en-GB')} to go to level ${level}`,
  full: 'That’s the top. Practice still earns you experience.',
  best: (stars: number) => (stars === 0 ? 'No star yet' : `Best result: ${many(stars, 'star', 'stars')}`),
  stars: (n: number) => `${n} of 3 stars`,
  need: (list: readonly number[]) => `Stars at ${list[0]}, ${list[1]} and ${list[2]} points`,
  result: ['Getting there', 'One star!', 'Two stars!', 'Three stars!'],
  points: (name: string, n: number) => `${name}: +${n.toLocaleString('en-GB')} practice ${n === 1 ? 'point' : 'points'}`,
  raised: (name: string, value: number) => `${name} goes up to ${value}!`,
  none: 'No star, no points. Another go?',
  dart: (n: number, all: number) => `Dart ${n} of ${all}`,
  time: (seconds: number) => `${seconds} s`,
  drills: {
    auge: { name: 'Tin can alley', text: 'Nine darts. Each tin you hit makes way for the next one, and that one’s smaller.', tip: 'Hit the tin' },
    ruhe: { name: 'Water glass', text: 'Six darts at the bull. Hold for at least two seconds, so until the ring closes a second time. The stiller your aim on the bull, the less slops over.', tip: 'Hold two seconds' },
    arm: { name: 'Balloon wall', text: '40 seconds. As many balloons as you can.', tip: 'Pop the balloons' },
    timing: { name: 'Metronome', text: 'Nine darts. Let go just as the pendulum swings through the middle. It doesn’t matter where you hit.', tip: 'Let go on the beat' },
    nerven: { name: 'Last dart', text: 'Five times, one single dart at a double, with half the hall roaring. Just missing in the same number counts a bit too.', tip: 'Hit the double' },
    ausdauer: { name: 'Marathon', text: '30 darts, and a different number lights up after each. Your arm gets heavier with every dart.', tip: 'Hit the light' }
  } as Record<SkillId, { name: string; text: string; tip: string }>,
  says: {
    spread: 'You aim well, but your darts scatter. Go and have a bash at the tins.',
    sway: 'Your hand shakes more than my old pinball table. Try the water glass.',
    timing: 'You let go too early one time, too late the next. Listen to the beat.',
    finish: 'Fine until the double, then you get jumpy. We can practise that.',
    tired: 'You hold too long, any arm would tire. Off to the Marathon.',
    throws: '', lowest: 'Start with whatever you’ve practised least.'
  } as Record<Advice['why'], string>,
  idle: 'Doesn’t count on ‘Calm’',
  calmHand: 'With your ‘Calm’ throw assist, timing doesn’t count. Don’t bother with Arm and Timing while you play like that.',
  quickArm: 'Your timing’s better already. A quicker dart forgives the rest, so off to the balloons.',
  done: 'I’ve nothing left to teach you. You can still come and watch me, mind.',
  at: (places: readonly string[]) => `At: ${places.join(', ')}`,
  hits: {
    can: 'Tin down!', canMiss: 'The tin’s still up', pop: 'Pop!', popMiss: 'No balloon hit',
    dry: 'Not a drop spilt!', drops: 'A few drops', splash: 'It’s slopping over', spilled: 'All spilt', short: 'Let go too soon',
    beat: 'Bang on the beat!', near: 'Nearly in time', off: 'Off the beat', early: 'too early', late: 'too late',
    double: 'Ice cold! Double hit', almost: 'Close! Right number', nerves: 'Missed', lit: 'Light hit!', dark: (n: number) => `It wanted the ${n}`
  },
  water: (percent: number) => `Glass ${percent}%`
};
