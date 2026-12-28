import type { EveningId } from '../../game/bar/evenings';
import type { Talk } from '../../game/bar/Chatter';
import type { FigureId } from '../../game/characters/figures';

/** Frage, richtige Antwort, zwei falsche und was Kalle dazu sagt. */
export type Question = readonly [ask: string, right: string, wrong: string, wrong2: string, note: string];

const questions: readonly Question[] = [
  ['Welche Zahl liegt rechts neben der 20?', 'Die 1', 'Die 5', 'Die 18', 'Und links die 5. Deshalb tut danebenwerfen so weh.'],
  ['Wie viel zählt die Mitte vom Bull?', '50', '25', '100', 'Und der Ring drum herum 25.'],
  ['Wie viele Punkte sind mit drei Darts höchstens drin?', '180', '170', '150', 'Dreimal Dreifach-20. Mehr geht nicht.'],
  ['Was ist das höchste Finish mit Doppel-Out?', '170', '180', '167', 'Zweimal Dreifach-20, dann Bull.'],
  ['Wie weit steht man beim Steeldart von der Scheibe weg?', '2,37 Meter', '2,00 Meter', '3,05 Meter', 'Am E-Dart sind es 2,44 Meter.'],
  ['Wie hoch hängt die Mitte der Scheibe?', '1,73 Meter', '1,50 Meter', '2,37 Meter', 'Nachgemessen. Mit Heinz als Zollstock.'],
  ['Wie viele Darts braucht ein perfektes 501?', '9', '12', '6', 'Ein Neundarter. Den rahm ich dir ein.'],
  ['Welche Zahl steht ganz unten auf der Scheibe?', 'Die 3', 'Die 6', 'Die 19', 'Wer die 3 trifft, hat Gefühl. Für den Boden.'],
  ['Woraus ist eine gute Steeldartscheibe?', 'Sisal', 'Kork', 'Stroh', 'Pflanzenfasern. Die Löcher gehen fast von allein zu.'],
  ['Wie viel zählt die Doppel-16?', '32', '16', '48', 'Beliebt, weil man sie so oft halbieren kann.'],
  ['Du hast noch 40. Womit machst du mit einem Dart aus?', 'Doppel-20', 'Dreifach-20', 'Bull', 'Ganz oben, der schmale Ring außen.'],
  ['Wie nennt man es, wenn man zu viel wirft?', 'Überworfen', 'Überrundet', 'Übergossen', 'Der alte Rest gilt wieder. Und ich schau weg.'],
  ['Welche Zahlen zählen beim Cricket?', '15 bis 20 und Bull', '1 bis 6', 'Nur die geraden', 'Der Rest ist Deko.'],
  ['Wie viel ist eine Dreifach-19?', '57', '38', '59', 'Drei weniger als die Dreifach-20.'],
  ['Welche Zahl liegt der 20 genau gegenüber?', 'Die 3', 'Die 19', 'Die 17', 'Ganz oben die 20, ganz unten die 3.'],
  ['Du hast noch 1 Punkt und Doppel-Out. Was nun?', 'Geht nicht, überworfen', 'Einfach-1', 'Bull', 'Weniger als 2 gibt es bei Doppel-Out nicht.'],
  ['Wie viele Felder hat die Scheibe rundherum?', '20', '18', '24', 'Kann man nachzählen. Hat Selma schon.'],
  ['Wer darf anfangen, wenn es ums Bull geht?', 'Wer näher dran ist', 'Wer älter ist', 'Wer lauter ist', 'Sonst finge hier immer Bruno an.'],
  ['Wie viele Darts wirft man in einer Aufnahme?', '3', '5', '2', 'Danach holen. Nicht warten, bis sie von allein kommen.'],
  ['Wie viel zählen Dreifach-20, Dreifach-20, Dreifach-5?', '135', '125', '140', 'Zweimal 60 und einmal 15.']
];

const lines: Record<EveningId, readonly Talk['lines'][]> = {
  strom: [
    [[0, 'Bei Kerzenlicht siehst du richtig gut aus.'], [1, 'Du siehst mich doch gar nicht.']],
    [[0, 'Wer hat die Sicherung geklaut?'], [1, 'Der Automat. Der frisst alles.']],
    [[0, 'Früher war es immer so dunkel.'], [1, 'Früher warst du auch schon alt.']]
  ],
  geburtstag: [
    [[0, 'Ist noch Torte da?'], [1, 'Definiere Torte.']],
    [[0, 'Hoch die Gläser, es wird gefeiert!'], [1, 'Auf den Jahrgang!']],
    [[0, 'Wie viele Kerzen wären es wirklich?'], [1, 'Dafür fehlt uns die Feuerwehr.']]
  ],
  quiz: [
    [[0, 'Ich weiß die Antwort!'], [1, 'Du kennst die Frage noch gar nicht.']],
    [[0, 'Was ist 3 mal 19?'], [1, 'Knapp daneben.']],
    [[0, 'Einflüstern gilt nicht.'], [1, 'Ich denke nur laut.']]
  ],
  fernsehen: [
    [[0, 'Psst, gleich kommt der Matchdart!'], [1, 'Das ist die Werbung.']],
    [[0, 'Den hätte ich auch getroffen.'], [1, 'Vom Sofa aus trifft jeder.']],
    [[0, 'Geh mal aus dem Bild!'], [1, 'Ich bin die bessere Hälfte davon.']]
  ]
};

/** Der Anlass ist überall dasselbe Thema, egal wer da ist. */
export const eveningTalks = (id: EveningId, ids: readonly FigureId[]): Talk[] =>
  ids.length < 2 ? [] : lines[id].map((entry, i) => ({ who: [ids[(i + 1) % ids.length], ids[(i + 2) % ids.length]] as const, lines: entry, topic: true, ...(id === 'geburtstag' && i === 1 && { toast: true }) }));

export const eveningsDe = {
  lines,
  questions,
  strom: {
    dark: 'Stockdunkel, nur die Kerzen flackern. Eine Sicherung ist herausgesprungen, die mit dem roten Punkt.',
    lit: 'Der Strom ist wieder da. Schade eigentlich, bei Kerzenlicht war es gemütlich.',
    fix: 'Sicherung reindrehen',
    out: 'Noch einmal Kerzenlicht'
  },
  geburtstag: {
    text: (name: string) => `${name} hat heute Geburtstag. Wie viele Jahre es sind, steht nicht auf der Torte. Aus Gründen.`,
    cheer: 'Alle hochleben lassen',
    cheered: (name: string) => `Hoch soll ${name} leben! Die Kerzen sind aus, die Torte hält noch genau fünf Minuten.`
  },
  quiz: {
    says: 'Kalle liest vor:',
    right: (coins: number) => `Richtig! Dafür gibt es ${coins} ${coins === 1 ? 'Münze' : 'Münzen'}.`,
    wrong: (answer: string) => `Leider nein. Richtig ist: ${answer}.`,
    done: 'Für heute ist die Frage beantwortet. Beim nächsten Quizabend kommt eine neue.',
    score: (count: number) => (count === 1 ? 'Eine richtige Antwort bisher' : `${count} richtige Antworten bisher`)
  },
  fernsehen: {
    text: (a: string, b: string) => `Übertragung aus dem Kronenpalast: ${a} gegen ${b}. Der Ton ist kaputt, dafür kommentieren alle.`,
    own: 'Das ist dein Turnier. Morgen reden sie hier über dich.',
    cheer: 'Mitfiebern'
  }
};
