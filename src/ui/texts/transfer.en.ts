import type { Text } from '../../i18n/lang';
import type { transferDe } from './transfer.de';
import type { ReadProblem } from '../../game/save/transfer';

/** Texte zum Mitnehmen und Einlesen des Spielstands. */
export const transferEn: Text<typeof transferDe> = {
  title: 'Spielstand',
  note: 'Er liegt nur auf diesem Gerät. Zum Umziehen hier mitnehmen und auf dem anderen Gerät einlesen.',
  take: 'Mitnehmen',
  copy: 'Als Text kopieren',
  read: 'Einlesen',
  back: 'Vorigen Stand zurückholen',
  file: (day: string) => `dart-strike-${day}.txt`,
  saved: 'Datei gespeichert',
  copied: 'Kopiert',
  copiedText: 'Füge den Text auf dem anderen Gerät unter „Einlesen“ ein.',
  byHand: { title: 'Text kopieren', text: 'Dieser Browser kopiert nicht von selbst. Markiere den Text und kopiere ihn.', close: 'Fertig' },
  open: {
    title: 'Spielstand einlesen',
    text: 'Wähle die Datei vom anderen Gerät oder füge den Text ein.',
    file: 'Datei wählen',
    paste: 'Oder Text einfügen',
    next: 'Weiter',
    cancel: 'Abbrechen'
  },
  problems: {
    empty: 'Hier steht noch nichts. Wähle eine Datei oder füge den Text ein.',
    foreign: 'Das ist kein Spielstand von Dart Strike.',
    newer: 'Dieser Stand kommt aus einer neueren Fassung. Lade das Spiel hier neu und versuche es noch einmal.',
    broken: 'Der Text ist unvollständig. Kopiere ihn noch einmal ganz oder nimm die Datei.'
  } satisfies Record<ReadProblem, string>,
  swap: {
    title: 'Diesen Stand übernehmen?',
    text: 'Er ersetzt den Stand auf diesem Gerät, auch offene Matches. Der jetzige bleibt aufgehoben und lässt sich in den Optionen zurückholen. Ton, Grafik und Steuerung bleiben, wie sie sind.',
    here: 'Jetzt hier',
    there: 'Neu',
    yes: 'Übernehmen',
    no: 'Behalten'
  },
  rows: { name: 'Name', level: 'Stufe', coins: 'Münzen', medals: 'Orden', tier: 'Karriere', darts: 'Darts', when: 'Zuletzt' },
  done: 'Spielstand übernommen',
  full: 'Kein Platz, um den jetzigen Stand aufzuheben. Es bleibt alles, wie es ist.',
  failed: 'Das Speichern klappt hier nicht. Der neue Stand gilt nur, bis du das Spiel schließt.'
} as const;
