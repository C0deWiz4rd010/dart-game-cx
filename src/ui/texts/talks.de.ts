import type { Talk } from '../../game/bar/Chatter';
import type { FigureId } from '../../game/characters/figures';

/** Was die Gäste in der Bar untereinander reden. */
export const talks: readonly Talk[] = [
  { who: ['heinz', 'kalle'], lines: [[0, 'Noch eins, Kalle.'], [1, 'Kommt, Heinz. Wie immer.']] },
  { who: ['kalle', 'heinz'], lines: [[0, 'Letzte Runde ist erst, wenn ich das sage.'], [1, 'Das sagst du seit 1987.']] },
  { who: ['mia', 'kalle'], lines: [[0, 'Kalle, mach mal lauter!'], [1, 'Die Musikbox steht da drüben.']] },
  { who: ['bruno', 'kalle'], lines: [[0, 'Auf Doppel krieg ich feuchte Hände.'], [1, 'Dann nimm ein Handtuch. Nicht meins.']] },
  { who: ['selma', 'kalle'], lines: [[0, 'Ein Wasser, bitte. Still.'], [1, 'Still ist hier nur das Wasser.']] },
  { who: ['rex', 'kalle'], lines: [[0, 'Heute schreibst du mich an die Tafel.'], [1, 'Erst zahlst du den Deckel.']] },
  { who: ['heinz', 'mia'], lines: [[0, 'Früher haben wir leiser gewonnen.'], [1, 'Früher gab’s ja auch nichts zu jubeln!']] },
  { who: ['heinz', 'bruno'], lines: [[0, 'Schöner Bart.'], [1, 'Der wirft mit.']] },
  { who: ['bruno', 'heinz'], lines: [[0, 'Auf die Triple 20!'], [1, 'Und auf die Felder daneben.']], toast: true },
  { who: ['heinz', 'selma'], lines: [[0, 'Immer nach Lehrbuch, was?'], [1, 'Seite zwölf: Beim Werfen nicht reden.']] },
  { who: ['heinz', 'rex'], lines: [[0, 'Du hast da was am Ärmel.'], [1, 'Das ist Glitzer, Opa.']] },
  { who: ['bruno', 'mia'], lines: [[0, 'Armdrücken?'], [1, 'Darts. Da hab ich eine Chance!']] },
  { who: ['mia', 'bruno'], lines: [[0, 'Auf uns!'], [1, 'Und auf die Wand. Die hält viel aus.']], toast: true },
  { who: ['mia', 'selma'], lines: [[0, 'Drei Darts, drei Treffer!'], [1, 'In drei verschiedenen Nachbarfeldern.']] },
  { who: ['selma', 'bruno'], lines: [[0, 'Dein Ellbogen wandert.'], [1, 'Der geht nur spazieren.']] },
  { who: ['rex', 'mia'], lines: [[0, 'Zugucken kostet nichts.'], [1, 'Verlieren auch nicht!']] },
  { who: ['rex', 'selma'], lines: [[0, 'Statistik ist was für Verlierer.'], [1, 'Dann lies mal deine.']] },
  { who: ['rex', 'bruno'], lines: [[0, 'Pass auf, gleich werd ich warm.'], [1, 'Das sagt die Heizung auch immer.']] }
];

/** In der Spielhalle, Lotte ist immer dabei. */
export const arcadeTalks: readonly Talk[] = [
  { who: ['heinz', 'lotte'], lines: [[0, 'Wo ist hier der Knopf für leise?'], [1, 'Der heißt Tür, Heinz.']] },
  { who: ['mia', 'lotte'], lines: [[0, 'Ich hab den Bären fast gehabt!'], [1, 'Fast steht bei mir ganze Regale voll.']] },
  { who: ['bruno', 'lotte'], lines: [[0, 'Der Greifarm ist zu schwach.'], [1, 'Der Arm ist gut. Geduld fehlt.']] },
  { who: ['selma', 'lotte'], lines: [[0, 'Ihr Flipper steht 0,4 Grad schief.'], [1, 'Das ist der Heimvorteil.']] },
  { who: ['rex', 'lotte'], lines: [[0, 'Mach Platz auf der Bestenliste.'], [1, 'Unter mir ist noch viel frei.']] },
  { who: ['lotte', 'mia'], lines: [[0, 'Nicht am Automaten rütteln!'], [1, 'Ich hab ihn nur umarmt.']] },
  { who: ['lotte', 'heinz'], lines: [[0, 'Noch eine Runde Kometenjagd?'], [1, 'Erst wenn der Rücken mitspielt.']] },
  { who: ['heinz', 'mia'], lines: [[0, 'Früher hatte ein Spiel drei Tasten.'], [1, 'Und wie viele hast du getroffen?']] },
  { who: ['bruno', 'rex'], lines: [[0, 'Lufthockey?'], [1, 'Nur wenn meine Haare heil bleiben.']] },
  { who: ['selma', 'lotte'], lines: [[0, 'Der Automat mag Kreise. Pi, wenn du mich fragst.'], [1, 'Finger von meinen Spielertasten, Doktor.']] },
  { who: ['selma', 'mia'], lines: [[0, 'Blocksturz ist reine Geometrie.'], [1, 'Bei mir ist es reines Geschrei.']] },
  { who: ['rex', 'heinz'], lines: [[0, 'Turbo 3000, meine Bestzeit!'], [1, 'Du bist gegen den Baum gefahren.']] },
  { who: ['bruno', 'selma'], lines: [[0, 'Der Automat piepst, wenn ich treffe.'], [1, 'Bei Fehlwürfen auch.']] },
  { who: ['mia', 'rex'], lines: [[0, 'Auf den neuen Highscore!'], [1, 'Also auf mich.']], toast: true },
  { who: ['heinz', 'bruno'], lines: [[0, 'Prost. Mit Limo.'], [1, 'Die ist neongrün, Heinz.']], toast: true }
];

/** Auf der Bühne der Halle stehen wechselnde Figuren, deshalb passen diese Zeilen zu jedem. */
const HALL_LINES: readonly Talk['lines'][] = [
  [[0, 'Volle Halle heute.'], [1, 'Und alle schauen auf deine Hand.']],
  [[0, 'Bist du nervös?'], [1, 'Nein. Meine Knie tanzen nur.']],
  [[0, 'Doppel oder nichts.'], [1, 'Bei dir meistens nichts.']],
  [[0, 'Das Licht ist ganz schön hell.'], [1, 'Dann sieht man endlich, wie du wirfst.']],
  [[0, 'Der Pokal würde gut auf meinen Kühlschrank passen.'], [1, 'Da steht er dann neben deiner Ausrede.']],
  [[0, 'Hast du trainiert?'], [1, 'Ich habe an Training gedacht. Fest.']]
];

/** Reihum reden immer zwei andere miteinander. */
export const hallTalks = (ids: readonly FigureId[]): Talk[] =>
  ids.length < 2 ? [] : HALL_LINES.map((lines, i) => ({ who: [ids[i % ids.length], ids[(i + 1) % ids.length]], lines }));

/** Sprüche, wenn zwei Gäste gegeneinander werfen. */
export const pubGameDe = {
  ask: ['Kurze Runde? 170!', 'Wer verliert, zahlt.', 'Komm, eine Partie.', 'Zeig mal, was du kannst.'],
  lane: ['Achtung, Wurfbahn!', 'Moment, da steht wer in der Bahn.', 'Vorsicht, hier fliegt gleich was.'],
  room: ['Bitte, du bist dran.', 'Wir machen Platz.', 'Die Scheibe gehört dir.'],
  win: ['Und aus!', 'Das war’s. Revanche?', 'Aufschreiben, Kalle!']
} as const;
