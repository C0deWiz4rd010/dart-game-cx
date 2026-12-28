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
  { who: ['rex', 'bruno'], lines: [[0, 'Pass auf, gleich werd ich warm.'], [1, 'Das sagt die Heizung auch immer.']] },
  { who: ['paul', 'heinz'], lines: [[0, 'Darf ich jetzt mitspielen?'], [1, 'Gleich, Paul. Gleich.']] },
  { who: ['heinz', 'paul'], lines: [[0, 'Wo warst du heute Mittag?'], [1, 'Im Gartenhaus. Tomaten gießen.']] },
  { who: ['paul', 'kalle'], lines: [[0, 'Sag Heinz nichts von der 140.'], [1, 'Welche 140? Schreib ich an.']] },
  { who: ['jule', 'mia'], lines: [[0, 'Der Abwasch wartet auf dich.'], [1, 'Doppelt oder nichts!']] },
  { who: ['jule', 'bruno'], lines: [[0, 'Einmal um den Block?'], [1, 'Mit dem Auto gern.']] },
  { who: ['uwe', 'kalle'], lines: [[0, 'Sind noch Frikadellen da?'], [1, 'Du hast den Schlüssel, schau selbst nach.']] },
  { who: ['kalle', 'uwe'], lines: [[0, 'Auf die alten Kegelzeiten!'], [1, 'Und auf die Frikadellen.']], toast: true },
  { who: ['joerg', 'bruno'], lines: [[0, 'Dein Amboss, wie schwer?'], [1, 'Schwerer als dein Klavier.']] },
  { who: ['joerg', 'kalle'], lines: [[0, 'Der Tresen steht schief.'], [1, 'Lass ihn stehen, Jörg.']] },
  { who: ['gerda', 'kalle'], lines: [[0, 'Auf dem Deckel fehlt ein Strich.'], [1, 'Das war ein Geschenk.'], [0, 'Dann verbuche ich es als Spende.']] },
  { who: ['gerda', 'rex'], lines: [[0, 'Dein Beitrag fehlt noch.'], [1, 'Ein Autogramm deckt das locker.']] },
  { who: ['ronny', 'rex'], lines: [[0, 'Die Verbeugung kann ich jetzt auch.'], [1, 'Schön. Und wer bist du noch gleich?']] },
  { who: ['willi', 'heinz'], lines: [[0, 'Junger Mann, ist hier noch frei?'], [1, 'So hat mich seit 1974 keiner genannt.']] },
  { who: ['willi', 'kalle'], lines: [[0, 'Ein Kleines. Ich zittere sonst zu viel raus.'], [1, 'Dann kriegst du ein großes Glas.']] },
  { who: ['pia', 'mia'], lines: [[0, 'Sag was, wir sind live!'], [1, 'Hallo Mama! Hallo Lotte!']] },
  { who: ['pia', 'kalle'], lines: [[0, 'Hast du hier WLAN?'], [1, 'Klar. Heißt Heinz und erzählt alles weiter.']] },
  { who: ['enno', 'kalle'], lines: [[0, 'Der Tresen liegt gut im Wasser.'], [1, 'Das ist Bier, Enno.']] },
  { who: ['enno', 'heinz'], lines: [[0, 'Der Anker auf deinen Pfeilen. Woher?'], [1, 'Gewonnen. Von einem Matrosen.'], [0, 'Soso.']] },
  { who: ['violetta', 'rex'], lines: [[0, 'Dein Glitzer ist verrutscht.'], [1, 'Das ist ein Statement.']] },
  { who: ['violetta', 'kalle'], lines: [[0, 'Kein Vorhang? Kein Orchester?'], [1, 'Eine Musikbox. Nimmt auch Knöpfe.']] },
  { who: ['ronny', 'selma'], lines: [[0, 'Sitzt die Frisur?'], [1, 'Die Frisur ja. Der Ellbogen nein.']] },
  { who: ['ronny', 'kalle'], lines: [[0, 'Hängt hier irgendwo ein Bild von mir?'], [1, 'Auf dem Klo. Ehrenplatz.']] },
  { who: ['jule', 'kalle'], lines: [[0, 'Ein Wasser. Ich laufe nachher heim.'], [1, 'Das sind elf Kilometer, Jule.'], [0, 'Umweg eingeplant.']] },
  { who: ['buchhalter', 'kalle'], lines: [[0, 'Auf dem Deckel fehlen zwölf Cent.'], [1, 'Die sind im Trinkgeld versickert.']] },
  { who: ['buchhalter', 'gerda'], lines: [[0, 'Ihre Buchführung ist tadellos.'], [1, 'Sagen Sie so was öfter?']] },
  { who: ['buchhalter', 'bruno'], lines: [[0, 'Sie werfen 4,2 Prozent zu fest.'], [1, 'Nur? Dann geht ja noch was!']] },
  { who: ['kron', 'kalle'], lines: [[0, 'Hier hab ich mal angefangen.'], [1, 'Dein Deckel hängt noch, Viktor.']] },
  { who: ['kron', 'heinz'], lines: [[0, 'Du hast mir damals den Griff gezeigt.'], [1, 'Und du hast nie Danke gesagt.'], [0, 'Danke, Heinz.']] },
  { who: ['kron', 'mia'], lines: [[0, 'Willst du ein Autogramm?'], [1, 'Lieber eine Revanche!']] },
  { who: ['kron', 'rex'], lines: [[0, 'Netter Glitzer.'], [1, 'Nette Krone. Ach nein, die ist ja weg.']], row: true },
  // Hier wird gezankt.
  { who: ['heinz', 'rex'], lines: [[0, 'Der war draußen.'], [1, 'Der war so was von drin!'], [0, 'Hol die Brille.'], [1, 'Hol du dir Geschmack.']], row: true },
  { who: ['mia', 'rex'], lines: [[0, 'Du hast übergetreten!'], [1, 'Mein Schatten zählt nicht.'], [0, 'Dein Fuß schon!']], row: true },
  { who: ['selma', 'bruno'], lines: [[0, 'Das waren 57. Nicht 75.'], [1, 'Ich lese andersrum!'], [0, 'Man merkt es.']], row: true },
  { who: ['bruno', 'heinz'], lines: [[0, 'Fußball ist auch Sport!'], [1, 'Mit so einem großen Ball? Kinderkram.']], row: true },
  { who: ['kalle', 'rex'], lines: [[0, 'Der Deckel hat Überlänge.'], [1, 'Den signier ich dir.'], [0, 'Bezahlen, Rex. Bezahlen.']], row: true },
  { who: ['selma', 'heinz'], lines: [[0, 'Glück ist messbar.'], [1, 'Dann miss mal meins.'], [0, 'Zu klein für mein Gerät.']], row: true },
  { who: ['heinz', 'kalle'], lines: [[0, 'Wo ist der Kater hin?'], [1, 'Immer da, wo du gleich sitzen willst.']] },
  { who: ['mia', 'selma'], lines: [[0, 'Auf die Wissenschaft!'], [1, 'Und auf Ausreißer nach oben.']], toast: true },
  { who: ['rex', 'heinz'], lines: [[0, 'Auf mich!'], [1, 'Na gut. Einer muss ja.']], toast: true }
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

/** In der Hafenkneipe, Enno ist immer dabei. */
export const harbourTalks: readonly Talk[] = [
  { who: ['willi', 'enno'], lines: [[0, 'Schwankt das Haus oder ich?'], [1, 'Ja.']] },
  { who: ['pia', 'enno'], lines: [[0, 'Enno, sag was für den Stream!'], [1, 'Moin.']] },
  { who: ['joerg', 'enno'], lines: [[0, 'Was gibt es heute zu essen?'], [1, 'Fisch. Morgen auch.']] },
  { who: ['gerda', 'enno'], lines: [[0, 'Ist das Fernrohr geputzt?'], [1, 'Innen nicht.']] },
  { who: ['paul', 'enno'], lines: [[0, 'Hat hier schon mal jemand 180 geworfen?'], [1, 'Bei Flaute, ja.']] },
  { who: ['uwe', 'enno'], lines: [[0, 'Ist das Boot da vorn deins?'], [1, 'War es. Jetzt ist es der Tresen.']] },
  { who: ['enno', 'willi'], lines: [[0, 'Wind dreht auf Nordwest.'], [1, 'Und mein Pfeil auf die Eins.']] },
  { who: ['enno', 'pia'], lines: [[0, 'Leg mal das Telefon weg.'], [1, 'Das ist mein Kompass, Enno.']] },
  { who: ['pia', 'willi'], lines: [[0, 'Gleich kommt wieder eine Welle!'], [1, 'Dann werf ich in der Pause.']] },
  { who: ['joerg', 'uwe'], lines: [[0, 'Mir ist ein bisschen flau.'], [1, 'Schau auf den Horizont. Oder aufs Bier.']] },
  { who: ['gerda', 'paul'], lines: [[0, 'Früher fuhr hier noch die Fähre.'], [1, 'Und heute schwimmt nur die Kneipe.']] },
  { who: ['willi', 'joerg'], lines: [[0, 'Auf eine ruhige Hand!'], [1, 'Und auf ruhige See.']], toast: true },
  { who: ['paul', 'gerda'], lines: [[0, 'Prost, Gerda.'], [1, 'Immer eine Handbreit Limo unterm Kiel.']], toast: true }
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
