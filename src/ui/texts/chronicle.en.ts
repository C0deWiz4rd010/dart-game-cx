import type { Text } from '../../i18n/lang';
import type { chronicleDe } from './chronicle.de';
import type { Form, Mark, MatchNote, Measure, Stamp } from '../../game/career/chronicle';
import { dartSetById } from '../../game/darts/catalogue';
import { en } from '../strings.en';

/** Aus `2026-12-27` wird `27.12.` */
const short = (day: string): string => day.split('-').slice(1).reverse().join('/');
const stamps: Record<Stamp, string> = { cup: 'Cup', league: 'Promoted', max: '180', finish: 'Big finish', turn: 'Comeback' };
const measures: Record<Measure, string> = { average: 'Average', finish: 'Finishing', double: 'Doubles' };

/** Verlauf, Form und Matchbuch. */
export const chronicleEn: Text<typeof chronicleDe> = {
  day: short,
  curve: 'Progress',
  measures,
  about: {
    average: 'Your average each week, from all your X01 games.',
    finish: 'How many of your darts at a finish went in.',
    double: 'How often you hit the double you were aiming at.'
  } satisfies Record<Measure, string>,
  value: (measure: Measure, value: number): string => (measure === 'average' ? en.number(value) : en.percent(value)),
  week: (monday: string) => `Week of ${short(monday)}`,
  chart: (measure: Measure, values: string[]) => `${measures[measure]} by week: ${values.join(', ')}`,
  early: 'You’ll get a graph once you’ve thrown enough in two different weeks.',
  one: (measure: Measure, value: string) => `${measures[measure]} so far: ${value}`,
  mark: ({ kind, value }: Mark): string => (kind === 'level' ? `Reached level ${value}` : kind === 'set' ? `Switched set: ${dartSetById(value).name}` : kind === 'crown' ? 'Won the crown' : 'Won the cup'),

  form: 'Form',
  last: (results: readonly boolean[]) => `Recent results, newest on the right: ${results.map((won) => (won ? 'win' : 'loss')).join(', ')}`,
  won: 'W',
  lost: 'L',
  shape: ({ is, now, usual }: NonNullable<Form['shape']>, format: string): string => {
    const numbers = `average ${en.number(now)}, usually ${en.number(usual)}`;
    return { over: `You’re on form! ${format}: ${numbers}`, usual: `Business as usual. ${format}: ${numbers}`, under: `Bit of a sticky patch. ${format}: ${numbers}` }[is];
  },

  book: 'Match book',
  empty: 'Nothing in here yet. The book starts after your next match against someone.',
  result: ({ won, legs }: MatchNote): string => (legs && legs[0] + legs[1] > 1 ? `${legs[0]}–${legs[1]}` : won ? 'Win' : 'Loss'),
  spoken: (won: boolean): string => (won ? 'Won' : 'Lost'),
  average: (value: number) => `Average ${en.number(value)}`,
  stamps,
  more: 'Show all'
};
