import type { Text } from '../../i18n/lang';
import type { fieldsDe } from './fields.de';
import type { Mastery, Quote, RankId, RankUp } from '../../game/career/fieldStats';
import { en } from '../strings.en';

const numberName = (n: number): string => (n === 25 ? 'Das Bull' : `Die ${n}`);
const doubleName = (n: number): string => (n === 25 ? 'Bull' : `Doppel ${n}`);
const metals: Record<RankId, string> = { bronze: 'Bronze', silber: 'Silber', gold: 'Gold' };
const metalNames = ['', metals.bronze, metals.silber, metals.gold];
const many = (n: number, one: string, more: string): string => `${n.toLocaleString('en-GB')} ${n === 1 ? one : more}`;

/** Trefferkarte und Scheibenmeister. */
export const fieldsEn: Text<typeof fieldsDe> = {
  title: 'Trefferkarte',
  views: { hits: 'Treffer', doubles: 'Doppel' },
  boards: { steel: 'Scheibe', soft: 'Automat' },
  map: (n: number) => `Trefferkarte aus ${many(n, 'Treffer', 'Treffern')}. Die Zahlen stehen darunter.`,
  pick: 'Zahl der Scheibe',
  number: numberName,
  empty: 'Hier gibt es noch keine Treffer. Spiel ein paar Aufnahmen, dann glüht die Scheibe.',
  heat: 'Je heller, desto öfter getroffen, gemessen an der Größe des Felds.',
  quotes: (n: number) => `Je heller, desto sicherer. Eine Quote steht erst ab ${n} Versuchen da.`,
  hits: (single: number, triple: number, double: number) => `${many(single, 'Einfaches', 'Einfache')}, ${triple.toLocaleString('en-GB')} Triple, ${double.toLocaleString('en-GB')} Doppel`,
  bulls: (outer: number, inner: number) => `${outer.toLocaleString('en-GB')}-mal außen, ${inner.toLocaleString('en-GB')}-mal genau in der Mitte`,
  aimed: ({ number, made, aimed, share }: Quote) => (aimed === 0 ? `${doubleName(number)}: noch nie gezielt` : `${doubleName(number)}: ${made} von ${aimed} gezielten Darts getroffen, ${en.percent(share)}`),
  advice: ({ best, worst }: { best: Quote; worst: Quote }) =>
    `${doubleName(best.number)} liegt dir: ${best.made} von ${best.aimed}. ${doubleName(worst.number)} trifft nur ${worst.made} von ${worst.aimed}. Stell dir deinen Rest danach zurecht.`,
  show: 'Auf der Scheibe zeigen',
  hide: 'Scheibe wieder normal zeigen',

  master: 'Scheibenmeister',
  masterText: (gold: number, all: number) => `${gold} von ${all} auf Gold. Jede Stufe bringt Münzen und Erfahrung, und neben der Zahl an deiner Scheibe stehen ihre Sterne: einer für Bronze, zwei für Silber, drei für Gold.`,
  rank: (rank: number) => metalNames[rank] || 'Noch ohne Stern',
  next: ({ rank, next }: Mastery): string => {
    if (!next) return 'Mehr geht nicht: Gold!';
    const what = {
      hits: many(next.missing, 'Treffer', 'Treffer'),
      triples: many(next.missing, 'Triple', 'Triple'),
      doubles: many(next.missing, 'gezieltes Doppel', 'gezielte Doppel'),
      bulls: `${next.missing}-mal genau in die Mitte`
    }[next.task];
    return `Noch ${what} bis ${metalNames[rank + 1]}`;
  },
  /** Meldung nach einer Aufnahme. Mehrere auf einmal werden zusammengefasst. */
  up: (ups: readonly RankUp[]): string => {
    const [{ number, rank }] = ups;
    return ups.length === 1 ? `${numberName(number)} hat jetzt ${metals[rank]}, so oft triffst du sie!` : `${ups.length} neue Meistersterne an deiner Scheibe`;
  }
};
