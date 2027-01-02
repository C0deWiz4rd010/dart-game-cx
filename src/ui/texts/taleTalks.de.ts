import type { Talk } from '../../game/bar/Chatter';

/** Ein Gespräch zur Geschichte. */
export interface TaleTalk extends Pick<Talk, 'who' | 'lines' | 'toast' | 'row'> {
  /** Solange dieses Kapitel läuft, `ende` wenn alles erzählt ist. */
  at: string;
  /** Erst ab diesem Schritt im Kapitel. */
  from?: number;
  /** Nur wenn man so geantwortet hat. */
  flag?: string;
}

/** Worüber im Pfeil geredet wird, während die Geschichte läuft. Jede Zeile höchstens 48 Zeichen. */
export const taleTalksDe: readonly TaleTalk[] = [
  // Kapitel 1, das Glas steht schon auf dem Tresen
  { at: 'runde', from: 3, who: ['kalle', 'heinz'], lines: [[0, 'Wer hat Hosenknöpfe ins Glas geworfen?'], [1, 'Die waren schon drin. Glaub ich.']] },
  { at: 'runde', from: 3, who: ['mia', 'selma'], lines: [[0, 'Ich hab SIEBZIG CENT gespendet!'], [1, 'Achtundsechzig. Ich habe mitgezählt.']] },
  { at: 'runde', from: 3, who: ['bruno', 'heinz'], lines: [[0, 'Ein Nagel, und die Scheibe hängt gerade!'], [1, 'Die Scheibe bleibt, wie sie ist.'], [0, 'Ein KLEINER Nagel?'], [1, 'Nein!']], row: true },
  { at: 'runde', from: 3, flag: 'kampf', who: ['mia', 'heinz'], lines: [[0, 'Wir kämpfen um JEDEN TALER!'], [1, 'Ja. Aber leise, Mia.']] },
  { at: 'runde', from: 3, flag: 'rechnen', who: ['selma', 'kalle'], lines: [[0, 'Viertausend Bier also.'], [1, 'Uwe hat schon mal angefangen.']] },
  { at: 'runde', from: 3, flag: 'gurke', who: ['rex', 'kalle'], lines: [[0, 'Was kostet eigentlich Gurkenwasser?'], [1, 'Hausverbot.']] },
  // Kapitel 2, nach dem Abend im Dunkeln
  { at: 'wasser', flag: 'kerzen', who: ['mia', 'kalle'], lines: [[0, 'Machen wir heute wieder KERZEN?'], [1, 'Der Strom geht doch.'], [0, 'Na und?']] },
  { at: 'wasser', flag: 'romantik', who: ['heinz', 'kalle'], lines: [[0, 'Kerzen und Frikadellen. Wie bei meiner Hochzeit.'], [1, 'Nur mit weniger Geschrei.']] },
  { at: 'wasser', flag: 'blind', who: ['bruno', 'mia'], lines: [[0, 'Im Dunkeln wirfst du besser.'], [1, 'Da seh ich ja die Eins nicht!']] },
  { at: 'wasser', who: ['kalle', 'heinz'], lines: [[0, 'Am Hafen fragt wer nach uns. Grauer Anzug.'], [1, 'Am Hafen? Im Anzug?'], [0, 'Er ist schon zweimal ausgerutscht.']] },
  { at: 'wasser', who: ['selma', 'bruno'], lines: [[0, 'Seeluft verändert die Flugbahn.'], [1, 'Und mein Mittagessen.']] },
  // Kapitel 3
  { at: 'zelt', flag: 'dach', who: ['kalle', 'heinz'], lines: [[0, 'Enno flickt endlich sein Dach.'], [1, 'Dann kann er den Eimer wieder als Hut nehmen.']] },
  { at: 'zelt', flag: 'spiess', who: ['kalle', 'bruno'], lines: [[0, 'Enno hat das Kontor ausgetrickst.'], [1, 'ENNO? Der redet doch nur mit Möwen!']] },
  { at: 'zelt', flag: 'feind', who: ['kalle', 'heinz'], lines: [[0, 'Enno grüßt uns nicht mehr.'], [1, 'Hat er vorher auch nicht.'], [0, 'Aber jetzt mit Absicht.']] },
  { at: 'zelt', who: ['bruno', 'mia'], lines: [[0, 'Festzelt! Zeit für die Lederhose!'], [1, 'Die ging doch letztes Jahr schon nicht zu!']] },
  { at: 'zelt', who: ['heinz', 'kalle'], lines: [[0, 'Tisch neun. Da sitzt nie jemand.'], [1, 'Da zieht es ja auch.']] },
  // Kapitel 4
  { at: 'heim', flag: 'niemals', who: ['mia', 'rex'], lines: [[0, 'GURKENWASSER? NIEMALS!'], [1, 'Gern. Nur nicht in mein Ohr.']] },
  { at: 'heim', flag: 'slogan', who: ['kalle', 'selma'], lines: [[0, 'Die neuen Tassen sind von Pia.'], [1, 'Eine tropft.'], [0, 'Das ist die für Rex.']] },
  { at: 'heim', flag: 'senf', who: ['bruno', 'heinz'], lines: [[0, 'Das Senfplakat hängt jetzt in der Schmiede.'], [1, 'Warum das denn?'], [0, 'Macht Hunger.']] },
  { at: 'heim', who: ['heinz', 'kalle'], lines: [[0, 'Punkt 14. Wer liest denn so weit?'], [1, 'Keiner. Darum steht es da.']] },
  { at: 'heim', who: ['selma', 'heinz'], lines: [[0, 'Was will ein Buchhalter mit einer Dartscheibe?'], [1, 'Lass gut sein, Doktor.'], [0, 'Interessant. Ihr Ohr wird rot.']] },
  // Kapitel 5
  { at: 'palast', flag: 'rexfreund', who: ['rex', 'kalle'], lines: [[0, 'Ich zahl heute meinen Deckel.'], [1, 'Wer sind Sie, und wo ist Rex?']] },
  { at: 'palast', flag: 'rexfeind', who: ['kalle', 'heinz'], lines: [[0, 'Rex sitzt mit dem Rücken zu uns.'], [1, 'Auch da glitzert er.']] },
  { at: 'palast', who: ['selma', 'heinz'], lines: [[0, 'Darf ich die alte Scheibe mal vermessen?'], [1, 'Nein.'], [0, 'Ich habe noch gar nicht gesagt, womit.']] },
  { at: 'palast', who: ['mia', 'kalle'], lines: [[0, 'Der Scheck passt NICHT ins Gurkenglas!'], [1, 'Hast du es etwa versucht?'], [0, 'Zweimal!']] },
  // Kapitel 6
  { at: 'krone', flag: 'lutscher', who: ['selma', 'kalle'], lines: [[0, 'Wurde der Lutscher schon angerührt?'], [1, 'Nein. Aber angeschaut. Oft.']] },
  { at: 'krone', who: ['mia', 'bruno'], lines: [[0, 'Kron war FÜNFMAL Meister!'], [1, 'Dann weiß er ja, wie Verlieren NICHT geht!']] },
  { at: 'krone', from: 1, who: ['kalle', 'heinz'], lines: [[0, 'Du redest den ganzen Abend mit deinem Bier.'], [1, 'Ich übe.'], [0, 'Was denn?'], [1, 'Entschuldigung sagen.']] },
  { at: 'krone', from: 1, who: ['selma', 'mia'], lines: [[0, 'Neun Darts zu 501. Die Chance ist winzig.'], [1, 'Aber es GIBT sie!']] },
  // Kapitel 7, der Pfeil ist gerettet
  { at: 'post', who: ['kalle', 'heinz'], lines: [[0, 'Das Haus gehört jetzt uns allen.'], [1, 'Auch das Klo?'], [0, 'Vor allem das Klo, Heinz.']] },
  { at: 'post', flag: 'versoehnt', who: ['mia', 'bruno'], lines: [[0, 'Kron hat GELÄCHELT! Ich hab es gesehen!'], [1, 'Vielleicht musste er nur niesen.']] },
  { at: 'post', flag: 'abschied', who: ['heinz', 'kalle'], lines: [[0, 'Meinst du, Viktor kommt noch mal vorbei?'], [1, 'Die Tür ist offen. Sie klemmt nur.']] },
  { at: 'post', flag: 'rede', who: ['bruno', 'selma'], lines: [[0, 'Letzte Runde! Das war so eine schöne Rede!'], [1, 'Zwei Wörter. Ja.']] },
  { at: 'post', flag: 'toast', who: ['mia', 'kalle'], lines: [[0, 'Auf den PFEIL! Und auf UNS!'], [1, 'Das war vorgestern, Mia.'], [0, 'Gilt noch!']], toast: true },
  { at: 'post', from: 1, who: ['mia', 'heinz'], lines: [[0, 'WER schreibt denn einen Brief ohne Namen?'], [1, 'Einer, der lange überlegt hat.']] },
  { at: 'post', from: 1, who: ['bruno', 'kalle'], lines: [[0, 'Meine Schrift ist das nicht!'], [1, 'Stimmt. Man kann sie lesen.']] },
  // Kapitel 8
  { at: 'stecker', who: ['selma', 'kalle'], lines: [[0, 'Die Löcher sagen die Wahrheit.'], [1, 'Endlich mal jemand hier.']] },
  { at: 'stecker', who: ['mia', 'heinz'], lines: [[0, 'Was hast DU gemacht, als das Licht ausging?'], [1, 'Geflucht.']] },
  { at: 'stecker', who: ['bruno', 'selma'], lines: [[0, 'Ein Kind! Neun Darts! Ich schaff nicht mal drei!'], [1, 'Ich weiß. Ich führe die Liste.']] },
  // Kapitel 9
  { at: 'neun', who: ['heinz', 'kalle'], lines: [[0, 'Vierzehn nach neun.'], [1, 'Es ist erst halb acht, Heinz.'], [0, 'Damals, Kalle. Damals.']] },
  { at: 'neun', who: ['kalle', 'paul'], lines: [[0, 'Paul, du zitterst ja.'], [1, 'Das ist der Tee.'], [0, 'Du hast gar keinen Tee.']] },
  { at: 'neun', who: ['mia', 'selma'], lines: [[0, 'Jemand hat es GESEHEN und sagt NICHTS!'], [1, 'Manche flüstern eben sehr lange.']] },
  // Kapitel 10
  { at: 'eintrag', who: ['heinz', 'mia'], lines: [[0, 'Ich muss was sagen. Vor allen Leuten.'], [1, 'Ich kann es auch für dich RUFEN!'], [0, 'Davor hab ich ja Angst.']] },
  { at: 'eintrag', who: ['bruno', 'kalle'], lines: [[0, 'Neun Nadeln, selbst geschmiedet!'], [1, 'Die achte ist krumm.'], [0, 'Die ist HANDARBEIT!']] },
  { at: 'eintrag', who: ['paul', 'heinz'], lines: [[0, 'Was zieh ich am Freitag an?'], [1, 'Na, was du immer anhast.'], [0, 'Da sind Tomaten drauf.']] },
  // Danach
  { at: 'ende', who: ['heinz', 'paul'], lines: [[0, 'Nach dir, Paul.'], [1, 'Sag das noch mal. Langsam.']] },
  { at: 'ende', who: ['selma', 'bruno'], lines: [[0, 'Neun Nadeln, kaum Abweichung.'], [1, 'Die achte ist krumm. Sag es keinem.']] },
  { at: 'ende', who: ['mia', 'kalle'], lines: [[0, 'Alles ist GUT! Alle sind FROH!'], [1, 'Nur das Klo klemmt immer noch.']] },
  { at: 'ende', who: ['kron', 'heinz'], lines: [[0, 'Ist die Tafel nicht ein bisschen schief?'], [1, 'Hier hängt alles schief. Gewöhn dich dran.']] }
];
