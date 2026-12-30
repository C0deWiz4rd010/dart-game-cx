import type { Text } from '../../i18n/lang';
import type { chronicleDe } from './chronicle.de';
import type { Form, Mark, MatchNote, Measure, Stamp } from '../../game/career/chronicle';
import { dartSetById } from '../../game/darts/catalogue';
import { en } from '../strings.en';

/** Aus `2026-12-27` wird `27.12.` */
const short = (day: string): string => day.split('-').slice(1).reverse().join('.') + '.';
const stamps: Record<Stamp, string> = { cup: 'Pokal', league: 'Aufstieg', max: '180', finish: 'Hohes Finish', turn: 'Gedreht' };
const measures: Record<Measure, string> = { average: 'Schnitt', finish: 'Finish', double: 'Doppel' };

/** Verlauf, Form und Matchbuch. */
export const chronicleEn: Text<typeof chronicleDe> = {
  day: short,
  curve: 'Verlauf',
  measures,
  about: {
    average: 'Dein Schnitt je Woche, aus allen X01-Spielen.',
    finish: 'So viele deiner Darts aufs Finish saßen.',
    double: 'So oft hast du das Doppel getroffen, auf das du gezielt hast.'
  } satisfies Record<Measure, string>,
  value: (measure: Measure, value: number): string => (measure === 'average' ? en.number(value) : en.percent(value)),
  week: (monday: string) => `Woche ab ${short(monday)}`,
  chart: (measure: Measure, values: string[]) => `${measures[measure]} je Woche: ${values.join(', ')}`,
  early: 'Eine Kurve gibt es, sobald du in zwei Wochen genug geworfen hast.',
  one: (measure: Measure, value: string) => `${measures[measure]} bisher: ${value}`,
  mark: ({ kind, value }: Mark): string => (kind === 'level' ? `Stufe ${value} erreicht` : kind === 'set' ? `Set gewechselt: ${dartSetById(value).name}` : kind === 'crown' ? 'Krone gewonnen' : 'Pokal gewonnen'),

  form: 'Form',
  last: (results: readonly boolean[]) => `Letzte Ergebnisse, das neueste rechts: ${results.map((won) => (won ? 'Sieg' : 'Niederlage')).join(', ')}`,
  won: 'S',
  lost: 'N',
  shape: ({ is, now, usual }: NonNullable<Form['shape']>, format: string): string => {
    const numbers = `Schnitt ${en.number(now)}, sonst ${en.number(usual)}`;
    return { over: `Du bist in Form! ${format}: ${numbers}`, usual: `Du spielst wie immer. ${format}: ${numbers}`, under: `Gerade läuft es zäh. ${format}: ${numbers}` }[is];
  },

  book: 'Matchbuch',
  empty: 'Noch steht hier nichts. Nach deinem nächsten Match gegen jemanden beginnt das Buch.',
  result: ({ won, legs }: MatchNote): string => (legs && legs[0] + legs[1] > 1 ? `${legs[0]}:${legs[1]}` : won ? 'Sieg' : 'Niederlage'),
  spoken: (won: boolean): string => (won ? 'Gewonnen' : 'Verloren'),
  average: (value: number) => `Schnitt ${en.number(value)}`,
  stamps,
  more: 'Alle zeigen'
};
