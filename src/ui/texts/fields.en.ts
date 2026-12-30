import type { Text } from '../../i18n/lang';
import type { fieldsDe } from './fields.de';
import { topRanks, type Mastery, type Quote, type RankId, type RankUp } from '../../game/career/fieldStats';
import { en } from '../strings.en';

const numberName = (n: number): string => (n === 25 ? 'The bull' : `The ${n}`);
const doubleName = (n: number): string => (n === 25 ? 'Bull' : `Double ${n}`);
const metals: Record<RankId, string> = { bronze: 'Bronze', silber: 'Silver', gold: 'Gold' };
const metalNames = ['', metals.bronze, metals.silber, metals.gold];
const many = (n: number, one: string, more: string): string => `${n.toLocaleString('en-GB')} ${n === 1 ? one : more}`;

/** Trefferkarte und Scheibenmeister. */
export const fieldsEn: Text<typeof fieldsDe> = {
  title: 'Hit map',
  views: { hits: 'Hits', doubles: 'Doubles' },
  boards: { steel: 'Board', soft: 'Machine' },
  map: (n: number) => `Hit map from ${many(n, 'hit', 'hits')}. The numbers are listed below.`,
  pick: 'Board number',
  number: numberName,
  empty: 'No hits here yet. Play a few visits and the board will start to glow.',
  heat: 'The brighter, the more often hit, allowing for the size of each field.',
  quotes: (n: number) => `The brighter, the surer. A rate only shows after ${n} tries.`,
  hits: (single: number, triple: number, double: number) => `${many(single, 'single', 'singles')}, ${many(triple, 'treble', 'trebles')}, ${many(double, 'double', 'doubles')}`,
  bulls: (outer: number, inner: number) => `${outer.toLocaleString('en-GB')} in the outer, ${inner.toLocaleString('en-GB')} dead centre`,
  aimed: ({ number, made, aimed, share }: Quote) => (aimed === 0 ? `${doubleName(number)}: never aimed at yet` : `${doubleName(number)}: hit with ${made} of ${many(aimed, 'dart', 'darts')} aimed at it, ${en.percent(share)}`),
  advice: ({ best, worst }: { best: Quote; worst: Quote }) =>
    `${doubleName(best.number)} suits you: ${best.made} of ${best.aimed}. ${doubleName(worst.number)} only goes in ${worst.made} of ${worst.aimed}. Set up your finishes to match.`,
  show: 'Show on the board',
  hide: 'Back to the normal board',

  master: 'Board master',
  masterText: (gold: number, all: number) => `${gold} of ${all} on gold. Each level earns coins and experience, and its stars appear by that number on your board: one for bronze, two for silver, three for gold.`,
  rank: (rank: number) => metalNames[rank] || 'No star yet',
  next: ({ rank, next }: Mastery): string => {
    if (!next) return 'As good as it gets: gold!';
    const what = {
      hits: many(next.missing, 'more hit', 'more hits'),
      triples: many(next.missing, 'more treble', 'more trebles'),
      doubles: many(next.missing, 'more aimed double', 'more aimed doubles'),
      bulls: `${next.missing} more dead centre`
    }[next.task];
    return `${what} to reach ${metalNames[rank + 1]}`;
  },
  /** Meldung nach einer Aufnahme. Mehrere auf einmal werden zusammengefasst. */
  up: (ups: readonly RankUp[]): string => {
    const top = topRanks(ups);
    const [{ number, rank }] = top;
    if (top.length > 1) return `New stars on your board: ${top.map((up) => `${up.number === 25 ? 'bull' : up.number} ${metals[up.rank].toLowerCase()}`).join(', ')}`;
    const why = number === 25
      ? { bronze: '10 hits so far', silber: '5 dead centre', gold: '15 dead centre' }
      : { bronze: '10 hits so far', silber: `5 in treble ${number}`, gold: `3 in double ${number}, all aimed` };
    return `${metals[rank]} star for ${number === 25 ? 'the bull' : `the ${number}`}: ${why[rank]}`;
  }
};
