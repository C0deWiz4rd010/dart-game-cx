import type { Text } from '../../i18n/lang';
import type { leagueDe } from './league.de';
import type { BossTrick } from '../../game/flow/modes/bossMode';

/** Texte der Arcade-Liga und des DART-O-MAT. */
export const leagueEn: Text<typeof leagueDe> = {
  title: 'Arcade-Liga',
  intro: 'Sechs Gegner, jeder in seinem Lieblingsspiel. Danach spielt der Automat selbst.',
  tile: (won: number, all: number) => `${won} von ${all}`,
  names: { automat1: 'DART-O-MAT I', automat2: 'DART-O-MAT II', automat3: 'DART-O-MAT III' } as Record<string, string>,
  says: {
    heinz: '„Halbieren? Beim Rentner bleibt immer was übrig.“',
    mia: '„Das Licht rennt. Ich auch!“',
    kalle: '„Drei gute von sieben. Das schaff ich nach Feierabend.“',
    bruno: '„Sichern ist was für Leute mit Angst.“',
    selma: '„Mein Gedächtnis hat keine Lücken. Ihres?“',
    lotte: '„Mein Laden, mein Gebiet. Hol es dir.“',
    automat1: 'Trickst in drei Runden und sagt es vorher an.',
    automat2: 'Trickst fast in jeder Runde und trifft besser.',
    automat3: 'Zwei Tricks zugleich, am Ende alle drei.'
  } as Record<string, string>,
  strength: (n: number) => `Schnitt ${n}`,
  reward: (coins: number) => `Sieg: ${coins} Münzen`,
  prize: 'Dazu das Set „Laserlicht“ und ein Erfolg',
  won: (n: number) => (n === 1 ? 'Einmal besiegt' : `${n}-mal besiegt`),
  next: 'Jetzt dran',
  locked: 'Noch gesperrt',
  lockedText: 'Erst den Gegner davor schlagen.',
  play: (name: string) => `Gegen ${name} antreten`,
  goOn: (name: string) => `Als Nächstes: ${name}`,
  again: 'Noch einmal',
  back: 'Zur Liga',
  done: 'Alles gewonnen. Der Automat verlangt eine Beschwerdestelle.',
  tricks: {
    dark: { name: 'Stromausfall', tip: 'Merk dir das Licht', short: 'Merken' },
    swap: { name: 'Lampen vertauscht', tip: 'Ziel liegt gegenüber', short: 'Gegenüber' },
    rush: { name: 'Zeitdruck', tip: 'Schnell werfen', short: 'Eile' }
  } as Record<BossTrick, { name: string; tip: string; short: string }>,
  tip: 'Das Licht zählt vierfach',
  lamp: (n: number) => `Die ${n} leuchtet`,
  time: (seconds: number) => `${seconds} s`,
  hit: (field: string, points: number) => `Volltreffer! ${field} · +${points}`
} as const;
