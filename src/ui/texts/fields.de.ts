import { topRanks, type Mastery, type Quote, type RankId, type RankUp } from '../../game/career/fieldStats';
import { de } from '../strings.de';

const numberName = (n: number): string => (n === 25 ? 'Das Bull' : `Die ${n}`);
const doubleName = (n: number): string => (n === 25 ? 'Bull' : `Doppel ${n}`);
const metals: Record<RankId, string> = { bronze: 'Bronze', silber: 'Silber', gold: 'Gold' };
const metalNames = ['', metals.bronze, metals.silber, metals.gold];
const many = (n: number, one: string, more: string): string => `${n.toLocaleString('de')} ${n === 1 ? one : more}`;

/** Trefferkarte und Scheibenmeister. */
export const fieldsDe = {
  title: 'Trefferkarte',
  views: { hits: 'Treffer', doubles: 'Doppel' },
  boards: { steel: 'Scheibe', soft: 'Automat' },
  map: (n: number) => `Trefferkarte aus ${many(n, 'Treffer', 'Treffern')}. Die Zahlen stehen darunter.`,
  pick: 'Zahl der Scheibe',
  number: numberName,
  empty: 'Hier gibt es noch keine Treffer. Spiel ein paar Aufnahmen, dann glüht die Scheibe.',
  heat: 'Je heller, desto öfter getroffen, gemessen an der Größe des Felds.',
  quotes: (n: number) => `Je heller, desto sicherer. Eine Quote steht erst ab ${n} Versuchen da.`,
  hits: (single: number, triple: number, double: number) => `${many(single, 'Einfaches', 'Einfache')}, ${triple.toLocaleString('de')} Triple, ${double.toLocaleString('de')} Doppel`,
  bulls: (outer: number, inner: number) => `${outer.toLocaleString('de')}-mal außen, ${inner.toLocaleString('de')}-mal genau in der Mitte`,
  aimed: ({ number, made, aimed, share }: Quote) => (aimed === 0 ? `${doubleName(number)}: noch nie gezielt` : `${doubleName(number)}: ${made} von ${aimed} gezielten Darts getroffen, ${de.percent(share)}`),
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
    const top = topRanks(ups);
    const [{ number, rank }] = top;
    if (top.length > 1) return `Neue Sterne an deiner Scheibe: ${top.map((up) => `${up.number === 25 ? 'Bull' : up.number} ${metals[up.rank]}`).join(', ')}`;
    const why = number === 25
      ? { bronze: 'schon 10 Treffer', silber: '5-mal genau in die Mitte', gold: '15-mal genau in die Mitte' }
      : { bronze: 'schon 10 Treffer', silber: `5-mal die Triple ${number}`, gold: `3-mal gezielt die Doppel ${number}` };
    return `${metals[rank]}stern für ${number === 25 ? 'das Bull' : `die ${number}`}: ${why[rank]}`;
  }
};
