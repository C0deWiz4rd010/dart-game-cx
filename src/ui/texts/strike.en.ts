import type { Text } from '../../i18n/lang';
import type { strikeDe } from './strike.de';
const list = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`);

/** Karte am STRIKE-O-MAT. */
export const strikeEn: Text<typeof strikeDe> = {
  count: 'Wie viele spielen mit?',
  counts: ['Allein', 'Zu zweit', 'Zu dritt', 'Zu viert'],
  against: 'Gegen wen?',
  kinds: { rivals: 'Gegen Gäste', people: 'Freunde am Gerät' },
  alone: 'Nur du und die Scheibe',
  versus: (names: readonly string[]) => `Du gegen ${list(names)}`,
  friends: (names: readonly string[]) => list(names),
  change: 'Ändern',
  start: 'Los geht’s',
  more: 'Mehr am Automaten',
  modes: 'Alle Spiele',
  modesText: 'Killer und Co.',
  short: { countUp: 'Acht Runden', warmUp: 'Ohne Punkte' },
  best: (points: number) => `Rekord ${points}`,
  /** Der zweite Automat steht noch unter einer Plane. */
  secret: { title: 'Unter der Plane …', locked: 'Es brummt und leuchtet lila. Lotte lüftet sie erst, wenn der DART-O-MAT besiegt ist.', soon: 'Du hast den DART-O-MAT besiegt. Lotte wartet nebenan mit der Plane in der Hand.', open: 'Vier Spiele fürs Dunkle. Flix hängt schon bereit.', touch: 'BITTE NICHT … BERÜHREN …' },
  led: (names: readonly string[]) => `gegen ${list(names)}`,
  ledAlone: 'Wer traut sich?',
  ledStart: '1 Münze · 1 Spiel',
  ledCount: (n: number) => (n === 1 ? '1 Spieler' : `${n} Spieler`)
} as const;
