import type { Text } from '../../i18n/lang';
import type { tentDe } from './tent.de';
/** Alles rund ums Festzelt. */
export const tentEn: Text<typeof tentDe> = {
  away: 'away at the beer tent',
  /** `name` ist leer, wenn es um einen selbst geht. */
  carries: (name: string | null) => (name ? `The tent sings for ${name}` : 'The tent sings for you'),
  carriesSub: 'Keep it up',
  boos: (name: string | null) => (name ? `Boos for ${name}` : 'The tent’s booing'),
  boosSub: 'One good visit wins them back',
  friendly: (name: string) => `Play ${name}`,
  locked: 'Only club members get a seat at the table. Play your way there.',
  hint: 'Too packed for a wander in here. But the board’s up.',
  guide: {
    title: 'Mood in the beer tent',
    text: 'The tent watches your last two visits. After 60 points or more it claps along and takes the pressure off. Under 26 points or a bust, it boos and your pulse climbs. Same goes for your opponent.',
    tip: 'All the tent can do is lift the pressure. It never makes you throw better than usual.'
  }
} as const;
