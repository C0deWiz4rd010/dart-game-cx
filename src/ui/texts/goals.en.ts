import type { Text } from '../../i18n/lang';
import type { goalsDe } from './goals.de';
import type { GoalNews } from '../../game/extras/goals';
import { createRng, hashInts } from '../../game/rules/rng';

/** Kalles Name für ein Ziel. Die übrigen tragen ihn schon vor dem Doppelpunkt. */
const NICKS: Record<string, string> = {
  triples: 'Dreifach hält besser', doppel: 'Alles doppelt', bull: 'Stier bei den Hörnern', zwanziger: 'Stammplatz 20', sechziger: 'Sechzig und mehr', hunderter: 'Der Hunderter', finish: 'Feierabend', sieg: 'Heimsieg',
  gerade: 'Gerade Sache', ungerade: 'Krumme Dinger', neunzehn: 'Neunzehn-Club', vierziger: 'Vierzig reicht', partien: 'Sitzfleisch', automat: 'Neonluft'
};
const SAYINGS = {
  open: ['Wer 26 wirft, kriegt ein Spiegelei.', 'Kreide ist billiger als Pokale.', 'Heinz sagt, das schafft keiner.', 'Erst treffen, dann trinken.', 'Die Wand zählt nicht. Frag Mia.', 'Ich wisch erst, wenn es stimmt.', 'Bruno übt das heimlich.', 'Heute gut lüften, heute fliegt was.', 'Locker im Arm, streng beim Zählen.'],
  some: ['Läuft doch. Weiter so.', 'Der Schwamm ist schon nass.', 'Siehste, geht doch.', 'Den Rest schaffst du auch noch.'],
  all: ['Blank! Mehr fällt mir heut nicht ein.', 'Tafel leer, Schwamm müde.', 'Sauber! Morgen schreib ich größer.']
};

/** Tagestafel und Stempelkarte. */
export const goalsEn: Text<typeof goalsDe> = {
  owner: 'Kalles',
  board: 'Tagestafel',
  weekday: (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long' }),
  nick: (id: string): string => NICKS[id] ?? goalsEn.names[id].split(': ')[0],
  /** Ohne den Namen davor, denn der steht schon darüber. */
  task: (id: string): string => {
    const text = goalsEn.names[id].split(': ').slice(-1)[0];
    return text[0].toUpperCase() + text.slice(1);
  },
  /** Was Kalle heute dazu meint. Am selben Tag bleibt er dabei, bis etwas geschafft ist. */
  say: (day: string, done: number, all: number): string => {
    const list = done === all ? SAYINGS.all : done > 0 ? SAYINGS.some : SAYINGS.open;
    return list[Math.floor(createRng(hashInts(...[...day].map((char) => char.charCodeAt(0)), done)).next() * list.length)];
  },
  wiped: 'weggewischt',
  open: 'noch offen',
  boardNote: (done: number, all: number) => (done === all ? 'alles geschafft' : `${done} von ${all} geschafft`),
  card: 'Stempelkarte',
  cardNote: (days: number) => (days === 0 ? 'Letzter Tag für diese Karte' : days === 1 ? 'Noch 1 Tag' : `Noch ${days} Tage`),
  cardFull: 'Karte voll! Montag gibt es eine neue',
  prize: (isBig: boolean) => (isBig ? 'Großes Geschenk' : 'Geschenk von Kalle'),
  toGift: (n: number) => (n === 1 ? 'noch 1 Stempel' : `noch ${n} Stempel`),
  gifted: 'abgeholt',
  fullCards: (n: number) => (n === 1 ? 'Schon 1 Karte voll' : `Schon ${n} Karten voll`),
  progress: (n: number, target: number) => `${n} von ${target}`,
  done: 'geschafft',
  news: { day: 'Von der Tafel gewischt!', week: 'Stempel drauf!', card: 'Stempelkarte voll!' },
  from: { day: 'Tagesziel', week: 'Wochenziel', card: 'Geschenk von Kalle' },
  line: (news: GoalNews): string => (news.kind === 'card' ? goalsEn.fullCard : `${goalsEn.from[news.kind]} geschafft: +${news.coins} Münzen`),
  fullCard: 'Stempelkarte voll, Kalle schenkt dir was',
  /** Bei mehr als acht wird die Liste zu lang. */
  missing: (left: readonly string[]): string => {
    if (left.length === 0 || left.length > 8) return '';
    return `Es fehlt: ${left.map((one) => (one === 'steel' ? 'Scheibe' : one === 'soft' ? 'Automat' : one)).join(', ')}`;
  },
  names: {
    bett: 'Drei im Bett: alle Darts einer Aufnahme in dieselbe Zahl',
    strasse: 'Kleine Straße: drei Zahlen in Folge, etwa 5, 6, 7',
    schnapszahl: 'Schnapszahl: eine Aufnahme mit 33, 44, 55 …',
    gerade: '3 Aufnahmen nur mit geraden Zahlen',
    ungerade: '3 Aufnahmen nur mit ungeraden Zahlen',
    neunzehn: 'Triff 10-mal die 19',
    vierziger: '6 Aufnahmen mit mindestens 40 Punkten',
    fruehstueck: 'Kneipenfrühstück: wirf genau 26',
    partien: 'Spiele 3 Partien zu Ende',
    automat: 'Spiele eine Partie am Automaten',
    glueckszahl: 'Glückszahl: triff 7-mal die 7',
    'w-triples': 'Triff 40 Triples',
    'w-doppel': 'Triff 30 Doppel',
    'w-bullen': 'Triff 20-mal das Bull',
    'w-hunderter': '5 Aufnahmen über 100',
    'w-finish': 'Checke 8-mal aus',
    'w-bett': '4-mal drei im Bett',
    'w-siege': 'Gewinne 6 Matches',
    'w-rivalen': 'Schlag 3 verschiedene Gegner',
    'w-runde': 'Triff jede Zahl von 1 bis 20',
    'w-modi': 'Spiele 4 verschiedene Modi',
    'w-beide': 'Gewinne an Scheibe und Automat',
    'w-tage': 'Spiele an 4 Tagen',
    'w-tafel': 'Hake 8 Ziele der Tafel ab'
  } as Record<string, string>
};
