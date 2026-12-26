import type { Occasion } from '../../game/ai/quips';

type Lines = Record<Occasion, readonly string[]>;

/** Sprüche der Gegner, jeder in seinem eigenen Ton. Frech ist erlaubt, verletzend nicht. */
export const quips: Record<string, Lines> = {
  heinz: {
    greet: ['Na dann. Eilt ja nicht.', 'Setz dich ruhig, das dauert.'],
    good: ['Geht doch noch.', 'Da staunt die Schulter.'],
    bad: ['Früher war die Scheibe größer.', 'Der Wind. Hier drin.'],
    bust: ['Zu viel des Guten.', 'Rechnen war nie mein Fach.'],
    chance: ['Jetzt in Ruhe.', 'Eins nach dem anderen.'],
    youGood: ['Ordentlich.', 'Das hast du nicht zum ersten Mal gemacht.'],
    youBad: ['Passiert.', 'Wird schon.'],
    youBust: ['Nicht so gierig.', 'Weniger ist manchmal mehr.'],
    win: ['Fünfzig Jahre Übung.', 'So. Jetzt ein Bier.'],
    lose: ['Gut gemacht. Ehrlich.', 'Meine Brille war beschlagen.']
  },
  mia: {
    greet: ['Los, los, los!', 'Ich hab schon warmgeworfen!'],
    good: ['Boah, hast du das gesehen?!', 'Ja, ja, ja!'],
    bad: ['Egal, weiter!', 'Das war Absicht. Glaub ich.'],
    bust: ['Neeein!', 'Mist, zu schnell!'],
    chance: ['Oh, oh, gleich!', 'Jetzt nicht blinzeln!'],
    youGood: ['Okay, das war stark!', 'Bringst du mir das bei?'],
    youBad: ['Kopf hoch!', 'Einfach härter werfen!'],
    youBust: ['Autsch!', 'Kenn ich, kenn ich!'],
    win: ['Jaaa! Noch mal?', 'Volle Kraft lohnt sich!'],
    lose: ['Revanche. Sofort!', 'Okay, du bist gut.']
  },
  kalle: {
    greet: ['Erste Runde geht aufs Haus.', 'Triple 20, was sonst?'],
    good: ['Da lacht der Zapfhahn!', 'So läuft das bei mir.'],
    bad: ['Die Theke hat gewackelt.', 'Das schreib ich nicht an die Tafel.'],
    bust: ['Na, übergelaufen.', 'Wie beim Bier: zu viel Schwung.'],
    chance: ['Letzte Bestellung!', 'Jetzt mach ich den Deckel drauf.'],
    youGood: ['Donnerwetter! Prost!', 'Du trinkst heute umsonst. Fast.'],
    youBad: ['Trink erst mal was.', 'Die Wand war auch nett.'],
    youBust: ['Randvoll ist auch voll.', 'Das kommt auf den Deckel.'],
    win: ['Hausrecht!', 'Der Wirt gewinnt. Runde für alle!'],
    lose: ['Respekt. Was darf’s sein?', 'Das bleibt unter uns, ja?']
  },
  bruno: {
    greet: ['HA! Dann wollen wir mal!', 'Ich werf, dass die Wand zittert!'],
    good: ['BUMM! Das saß!', 'So schmiedet man Punkte!'],
    bad: ['ARGH!', 'Zu viel Kraft. Wie immer.'],
    bust: ['DAS GIBT’S DOCH NICHT!', 'Verflixte Doppel!'],
    chance: ['Ruhig, Bruno. Ganz ruhig.', 'Schaut … schaut bitte alle weg.'],
    youGood: ['Hoho! Starker Arm!', 'Das hat gekracht!'],
    youBad: ['Mehr Schmackes!', 'Das war ja geflüstert!'],
    youBust: ['Willkommen im Club!', 'Die Doppel sind gemein, oder?'],
    win: ['JAAA! Ein DOPPEL!', 'Heute hält der Amboss!'],
    lose: ['Gut geschmiedet, Freund!', 'Meine Nerven. Schon wieder.']
  },
  selma: {
    greet: ['Bereit? Ich habe mitgerechnet.', 'Beginnen wir.'],
    good: ['Wie berechnet.', 'Abweichung: gering.'],
    bad: ['Ein Ausreißer.', 'Statistisch war das fällig.'],
    bust: ['Rechenfehler. Meiner.', 'Unerwartet.'],
    chance: ['Der Weg ist eindeutig.', 'Drei Darts genügen.'],
    youGood: ['Bemerkenswert.', 'Das notiere ich mir.'],
    youBad: ['Ihre Streuung ist hoch.', 'Loslassen, wenn der Ring sich schließt.'],
    youBust: ['Rest beachten.', 'Das war vermeidbar.'],
    win: ['Das Ergebnis entspricht der Erwartung.', 'Danke. Sehr lehrreich.'],
    lose: ['Interessant. Noch einmal, bitte.', 'Sie lagen außerhalb meines Modells.']
  },
  lotte: {
    greet: ['Zeig mir deinen Wurf, ich zeig dir meinen.', 'Eine Runde? Der Automat ist warm.'],
    good: ['Das verlernt man nicht.', 'Klingt gut, oder? Dieses Piepsen.'],
    bad: ['Den habe ich dir geschenkt.', 'Na, alte Dame. Konzentration.'],
    bust: ['Zu viel Schwung.', 'Das kostet eine Münze ins Schwein.'],
    chance: ['Dafür stehe ich morgens auf.', 'Augen auf, Schulter locker.'],
    youGood: ['Genau so. Merk dir das Gefühl.', 'Aus dir wird noch was.'],
    youBad: ['Der Ellbogen war zu früh.', 'Atmen hilft. Wirklich.'],
    youBust: ['Erst rechnen, dann werfen.', 'Kenne ich. War 1994 im Finale.'],
    win: ['Dreimal Meisterin, falls du fragst.', 'Gut gekämpft. Noch eine Münze?'],
    lose: ['Mein Lieblingsschüler. Sag es keinem.', 'Den Wurf hast du von mir.']
  },
  dartomat: {
    greet: ['Bitte Münze und Würde einwerfen.', 'Ich zähle mit. Gewöhn dich dran.'],
    good: ['Piep. Das heißt: Ich bin toll.', 'Berechnet. Geworfen. Gegähnt.'],
    bad: ['Messfehler. Deiner natürlich.', 'Wer hat an mir gewackelt?'],
    bust: ['Rundungsfehler!', 'Das war ein Test.'],
    chance: ['Siegesmelodie wird geladen.', 'Gleich darfst du klatschen.'],
    youGood: ['Zufall erkannt.', 'Das muss ein Kurzschluss sein.'],
    youBad: ['Soll ich die Felder größer machen?', 'Die Wand bedankt sich.'],
    youBust: ['Rechnen wäre mein Teil.', 'Piep. Zu viel.'],
    win: ['Game over. Für dich.', 'Neuer Rekord: ich.'],
    lose: ['Fehler 404: Sieg nicht gefunden.', 'Wer hat den Stecker gezogen?']
  },
  rex: {
    greet: ['Autogramme gibt’s danach.', 'Du darfst zuschauen. Und werfen.'],
    good: ['Und? Hat’s jemand gefilmt?', 'Rex. Wie immer.'],
    bad: ['Das war für die Spannung.', 'Das Licht. Unmöglich.'],
    bust: ['Das schneiden wir raus.', 'Ich wollte es nur offen halten.'],
    chance: ['Trommelwirbel, bitte.', 'Jetzt kommt mein Moment.'],
    youGood: ['Hübsch. Für den Anfang.', 'Moment, das war mein Text!'],
    youBad: ['Nervös? Verstehe ich.', 'Schau mir einfach zu.'],
    youBust: ['Bühnenangst?', 'Drama! Gefällt mir.'],
    win: ['Bitte keine Tränen.', 'Und so macht das ein Star.'],
    lose: ['Heute … warst du der Star.', 'Das hat keiner gesehen. Oder?']
  },
  paul: {
    greet: ['Heinz sagt, du bist gut.', 'Ich bin der Jüngere. Merkt man, oder?'],
    good: ['Das zeig ich Heinz.', 'Na also.'],
    bad: ['Sag das bitte nicht Heinz.', 'Hm.'],
    bust: ['Familienkrankheit.', 'Knapp daneben gerechnet.'],
    chance: ['Ganz ruhig, sagt Heinz immer.', 'Eine Gelegenheit.'],
    youGood: ['Oha.', 'Da hat Heinz recht gehabt.'],
    youBad: ['Kommt vor.', 'Nächster Wurf, neues Glück.'],
    youBust: ['Ach je.', 'Das kenne ich von Heinz.'],
    win: ['Das wird ein schöner Sonntag.', 'Heinz schuldet mir ein Bier.'],
    lose: ['Heinz hat dich gewarnt, was?', 'Schön gespielt.']
  },
  jule: {
    greet: ['Zeig mal, was du kannst.', 'Mia hat das alles von mir.'],
    good: ['Lektion eins.', 'Aufgepasst?'],
    bad: ['Das bleibt unter uns.', 'Auch Lehrerinnen üben noch.'],
    bust: ['So macht man es nicht.', 'Abschreckendes Beispiel, bitte schön.'],
    chance: ['Jetzt gut hinsehen.', 'Das kommt in die Prüfung.'],
    youGood: ['Eins mit Sternchen!', 'Willst du den Kurs übernehmen?'],
    youBad: ['Ellbogen ruhig halten.', 'Noch mal, mit Gefühl.'],
    youBust: ['Kopfrechnen: Nachsitzen.', 'Fast. Aber nur fast.'],
    win: ['Unterricht beendet.', 'Hausaufgabe: Doppel üben.'],
    lose: ['Ich lerne auch gern dazu.', 'Sag das nicht Mia!']
  },
  uwe: {
    greet: ['Gibt’s hier noch Frikadellen?', 'Eigentlich kegle ich ja.'],
    good: ['Alle Neune! Ach nee.', 'Dafür gibt’s Senf.'],
    bad: ['Beim Kegeln wär das drin gewesen.', 'Fettige Finger.'],
    bust: ['Rinne.', 'Zu viel auf dem Teller.'],
    chance: ['Letzter Bissen.', 'Danach ist Pause, ja?'],
    youGood: ['Mahlzeit!', 'Du hast gut gefrühstückt.'],
    youBad: ['Iss was, dann wird’s besser.', 'Knapp an der Bahn vorbei.'],
    youBust: ['Übernommen, was?', 'Pudel.'],
    win: ['Frikadellen für alle!', 'Und jetzt eine Kegelpartie.'],
    lose: ['Hauptsache, satt.', 'Kommst du mal mit zum Kegeln?']
  },
  joerg: {
    greet: ['Rücken gerade, los geht’s.', 'Hab heute drei Klaviere geschleppt.'],
    good: ['Hau ruck!', 'Sauber abgestellt.'],
    bad: ['Runtergefallen.', 'Das war der falsche Stock.'],
    bust: ['Zu schwer beladen.', 'Passt nicht durch die Tür.'],
    chance: ['Nur noch die Treppe hoch.', 'Vorsichtig absetzen.'],
    youGood: ['Der trägt was weg!', 'Dich könnt ich brauchen.'],
    youBad: ['Aus den Knien, nicht aus dem Rücken.', 'Absetzen, neu greifen.'],
    youBust: ['Verhoben.', 'Kenn ich. Rücken.'],
    win: ['Lieferung erfolgt!', 'Unterschreib hier bitte.'],
    lose: ['Feierabend.', 'Gut getragen, Kollege.']
  },
  gerda: {
    greet: ['Hast du den Beitrag bezahlt?', 'Ich zähle mit. Immer.'],
    good: ['Verbucht.', 'Das macht ein sattes Plus.'],
    bad: ['Minus ist auch eine Zahl.', 'Das prüfe ich nach.'],
    bust: ['Überzogen.', 'Die Rechnung ging nicht auf.'],
    chance: ['Kassenabschluss.', 'Es geht auf null auf.'],
    youGood: ['Das trage ich fett ein.', 'Solide Einnahme.'],
    youBad: ['Das steht jetzt im Protokoll.', 'Etwas mager.'],
    youBust: ['Konto überzogen.', 'Stornieren kann ich das nicht.'],
    win: ['Die Kasse stimmt.', 'Quittung gefällig?'],
    lose: ['Korrekt gewonnen. Ich hab’s geprüft.', 'Das zahle ich dir heim. Mit Beleg.']
  },
  ronny: {
    greet: ['Frisur sitzt. Kann losgehen.', 'Rex? Kennt mich. Fast.'],
    good: ['Wie Rex, nur jünger!', 'Hast du die Haare fliegen sehen?'],
    bad: ['Strähne im Auge.', 'Rex macht das auch manchmal.'],
    bust: ['Das war Kunst.', 'Haarspray an den Fingern.'],
    chance: ['Mein großer Auftritt!', 'Rex wäre jetzt stolz.'],
    youGood: ['Okay, cool. Sehr cool.', 'Wer macht dir die Haare?'],
    youBad: ['Tut mir leid fürs Blenden.', 'Style ist nicht alles. Aber viel.'],
    youBust: ['Uh, peinlich. Kenn ich.', 'Einfach lächeln.'],
    win: ['Rex, ich komme!', 'Bitte von links fotografieren!'],
    lose: ['Aber die Frisur saß.', 'Verrat’s nicht Rex.']
  }
};
