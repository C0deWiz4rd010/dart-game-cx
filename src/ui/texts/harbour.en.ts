import type { Text } from '../../i18n/lang';
import type { harbourDe } from './harbour.de';
/** Alles, was nur in der Hafenkneipe steht. */
export const harbourEn: Text<typeof harbourDe> = {
  away: 'auswärts im „Klabauter“',
  swell: 'Seegang!',
  swellSub: 'Der Boden wiegt sich',
  wheel: {
    text: 'Von einem echten Kutter. Enno schwört, es sei noch angeschlossen.',
    turn: 'Kräftig drehen',
    turned: ['Hart Backbord! Hinten rutscht ein Glas.', 'Hart Steuerbord! Das ganze Haus folgt.', 'Kurs auf den Zapfhahn. Alle Mann bereit.']
  },
  horn: {
    text: 'Einmal ziehen, und der ganze Hafen weiß Bescheid.',
    pull: 'Tuten',
    pulled: ['Von draußen tutet jemand zurück.', 'Enno zuckt nicht einmal mit der Braue.', 'Drei Möwen kündigen fristlos.']
  },
  scope: {
    text: 'Rausschauen kostet nichts.',
    turn: 'Weiterschwenken',
    alt: 'Blick durchs Fernrohr',
    /** `at` ist die Stelle im Bild von links und oben, in Prozent. */
    looks: [
      { at: [46, 74], text: 'Ennos Kutter, die „Trude“. Die Lichterkette brennt auch im Sommer.' },
      { at: [81, 38], text: 'Der Leuchtturm. Früher putzte Enno dort die Lampe.' },
      { at: [25, 18], text: 'Der Mond hängt schief. Oder das Fernrohr.' },
      { at: [57, 47], text: 'Drüben die Kräne. Nachts sehen sie aus wie Störche.' },
      { at: [70, 86], text: 'Eine Möwe auf dem Poller. Sie schaut zurück.' }
    ]
  },
  spirit: {
    text: 'Der Klabauter passt aufs Haus auf. Wer ihm die Nase reibt, soll Glück haben.',
    rub: 'Nase reiben',
    rubbed: ['Hat er gerade gezwinkert?', 'Die Nase ist schon ganz blank.', 'Es riecht kurz nach Pfeifentabak.', 'Irgendwo im Gebälk kichert es.']
  },
  door: ['Zum Hafen', 'Zu Enno in den „Klabauter“'],
  guide: {
    title: 'Seegang im „Klabauter“',
    text: 'In der Hafenkneipe wiegt sich jede vierte Runde der Boden. Dann schwankt deine Hand etwas mehr, und auch dein Gegner trifft schlechter. Es trifft immer beide in derselben Runde.',
    tip: 'Ruhe hilft am meisten. Mit den Wurfhilfen „Locker“ und „Ruhig“ spürst du nur die Hälfte.'
  }
} as const;
