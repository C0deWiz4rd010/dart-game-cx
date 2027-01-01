import type { Text } from '../../i18n/lang';
import type { seasonDe } from './season.de';
import type { Division, SeasonEnd, Twist } from '../../game/career/season';
import type { FameRank } from '../../game/rpg/fame';

const divisions = ['District League', 'County League', 'Top League'] as const;
const ranks = ['Regular Face', 'Local Hero', 'Crowd Favourite', 'Talk of the Town', 'Honorary Member', 'Pub Legend', 'Unforgettable'] as const;
const rims = { bronze: 'Bronze rim', silber: 'Silver rim', gold: 'Gold rim', neon: 'Glowing rim' } as const;

const ordinal = (n: number): string => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** Texte zur Kneipenliga und zum Ruhm. */
export const seasonEn: Text<typeof seasonDe> = {
  title: 'Pub League',
  divisions: divisions as Readonly<Record<Division, string>>,
  twists: {
    finale: ['Grand finale', 'The last matchday counts double.'],
    doppelIn: ['Double in', 'Every leg starts with a double.'],
    automat: ['On the machines', 'Every match is played at the arcade.'],
    blitz: ['Sprint season', 'One single leg decides it.'],
    fair: ['Level playing field', 'Training, polish, parts and talents are off.'],
    lang: ['Long night', 'First to three legs.']
  } as Record<Twist, readonly [name: string, text: string]>,
  /** Kurz auf dem Wimpel. */
  flag: ordinal,
  season: (no: number) => `Season ${no + 1}`,
  day: (day: number) => `Matchday ${day + 1}`,
  dayOf: (day: number, all: number) => `Matchday ${day + 1} of ${all}`,
  next: (day: number, name: string) => `Matchday ${day + 1}: ${name}`,
  against: (name: string) => `League match against ${name}`,
  start: 'Start season',
  again: 'New season',
  coming: (division: Division, twist: Twist) => `Coming up: ${divisions[division]}, ${seasonEn.twists[twist][0]}. ${seasonEn.twists[twist][1]}`,
  intro: 'Eight players, seven matchdays, everyone plays everyone. Top two go up, nobody goes down.',
  locked: (level: number) => `Opens after your first tournament, or at level ${level}.`,
  finalDay: 'This matchday counts double.',
  you: 'You',
  head: ['Place', 'Name', 'Played', 'Legs', 'Points'] as const,
  short: ['', '', 'Pl', 'Legs', 'Pts'] as const,
  diff: (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'),
  results: (day: number) => `Results from matchday ${day + 1}`,
  score: (own: number, other: number) => `${own}–${other}`,
  place: (place: number) => `${ordinal(place)} place`,
  standing: (place: number, division: Division) => `${ordinal(place)} in the ${divisions[division]}`,
  marks: { up: 'Promotion spot' },
  discard: { title: 'Forfeit league match?', text: 'The matchday counts as a loss. Otherwise just leave it, you can carry on any time.', confirm: 'Forfeit', cancel: 'Finish later' },
  end: {
    kicker: 'Prize-giving',
    title: ({ place, division }: SeasonEnd) => (place === 1 ? `${divisions[division]} champion!` : `${ordinal(place)} in the ${divisions[division]}`),
    up: (division: Division) => `Promoted to the ${divisions[division]}`,
    stay: (division: Division) => `You’re staying in the ${divisions[division]}. Nobody gets relegated round here.`,
    pennant: 'Your pennant is up on the pub wall.',
    coins: (coins: string) => `Prize money: ${coins}`,
    fame: (n: number) => `+${n} fame`
  },
  fame: {
    title: 'Fame',
    of: (n: number) => `${n} fame`,
    name: (rank: number) => (rank <= 0 ? '' : rank <= ranks.length ? ranks[rank - 1] : `${ranks[ranks.length - 1]} with ${rank - ranks.length === 1 ? 'one star' : `${rank - ranks.length} stars`}`),
    kicker: 'Word’s spreading',
    reward: ({ rim, glow }: FameRank, glowName: (id: string) => string) => (rim ? `${rims[rim]} round your level` : glow ? `Glow colour: ${glowName(glow)}` : ''),
    star: 'Another star next to your name',
    next: (left: number, name: string) => `${left} to go until ‘${name}’`,
    text: 'You earn fame in the league, and from all experience after level 30. It only changes your looks.'
  },
  pennants: (titles: readonly number[]) => titles.flatMap((n, i) => (n > 0 ? [`${n === 1 ? '' : `${n}-time `}${divisions[i as Division]} champion`] : [])).join(', ')
};
