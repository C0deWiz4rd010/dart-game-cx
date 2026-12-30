import type { Text } from '../../i18n/lang';
import type { arcadeDe } from './arcade.de';
const ordinal = (n: number): string => `${n}${(n % 100 >= 11 && n % 100 <= 13 ? '' : ['', 'st', 'nd', 'rd'][n % 10]) || 'th'}`;
const many = (points: number): string => (points === 1 ? '1 point' : `${points} points`);

/** Texte der Spielhalle. */
export const arcadeEn: Text<typeof arcadeDe> = {
  level: (points: number) => `Soft tip, average ${points}`,
  guest: 'It’s soft tips in here. Losing still stings.',
  welcome: ['New here? Coins left, fun on the right.', 'Welcome to the Strike Zone. Hands off the claw.'],
  sets: 'Browse darts',
  setsText: 'Buy and pack sets',
  training: 'Lottie practised for her titles here. Tins, balloons and lots of patience.',
  countUp: ['Count-Up', 'Eight rounds, every point counts'],
  warmUp: ['Warm-up', 'Throw freely, no score'],
  scores: 'HIGH SCORES',
  game: 'Count-Up',
  rank: (place: number, points: number) => (place === 1 ? `1st place with ${many(points)}. Lottie acts like she doesn’t care.` : `You’re ${ordinal(place)} with ${many(points)}.`),
  unranked: 'Play a game of Count-Up and your name goes up on the board.'
} as const;
