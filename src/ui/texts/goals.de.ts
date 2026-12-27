import type { GoalNews } from '../../game/extras/goals';

/** Tagestafel und Stempelkarte. */
export const goalsDe = {
  board: 'Tagestafel',
  boardNote: (done: number, all: number) => (done === all ? 'Alles geschafft, morgen schreibt Kalle neu' : `${done} von ${all} abgehakt`),
  card: 'Stempelkarte',
  cardNote: (days: number) => (days === 0 ? 'Letzter Tag für diese Karte' : days === 1 ? 'Noch 1 Tag' : `Noch ${days} Tage`),
  cardFull: 'Karte voll! Montag gibt es eine neue',
  prize: (isBig: boolean) => (isBig ? 'Volle Karte: großes Geschenk' : 'Volle Karte: Geschenk von Kalle'),
  fullCards: (n: number) => (n === 1 ? '1 Karte voll' : `${n} Karten voll`),
  progress: (n: number, target: number) => `${n} von ${target}`,
  done: 'geschafft',
  news: { day: 'Von der Tafel gewischt!', week: 'Stempel drauf!', card: 'Stempelkarte voll!' },
  from: { day: 'Tagesziel', week: 'Wochenziel', card: 'Geschenk von Kalle' },
  line: (news: GoalNews): string => (news.kind === 'card' ? goalsDe.fullCard : `${goalsDe.from[news.kind]} geschafft: +${news.coins} Münzen`),
  fullCard: 'Stempelkarte voll, Kalle schenkt dir was',
  names: {
    bett: 'Drei im Bett: alle Darts einer Aufnahme in dieselbe Zahl',
    strasse: 'Kleine Straße: drei Zahlen in Folge, etwa 5, 6, 7',
    schnapszahl: 'Schnapszahl: eine Aufnahme mit 33, 44, 55 …',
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
