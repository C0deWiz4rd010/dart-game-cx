import { STOOL_Y } from '../../../game/bar/guests';
import type { Mark, SceneBook } from '../../../game/tale/script';

// Die kleinen Geschichten der Stammgäste: je drei Szenen. Zwischen der ersten und der zweiten liegt ein Auftrag, vor der dritten ein Match.

const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const BAR = { site: 'kneipe', self: { x: 0.45, z: 3.62, heading: 0.1 }, wide: { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } } } as const;
/** Steht neben einem an der Theke. */
const beside = (who: Mark['who']): Mark => ({ who, x: 1.45, z: 4.1 });
const HALL = { site: 'halle', self: { x: -0.2, z: 2.05, heading: 0 }, wide: { eye: { x: -1.15, y: 1.75, z: 0.42 }, target: { x: 0.1, y: 1.28, z: 3 } } } as const;
const ARCADE = { site: 'spielhalle', self: { x: -0.6, z: 1.95, heading: 0.6 }, wide: { eye: { x: 0.1, y: 1.75, z: 0.46 }, target: { x: -0.12, y: 1.28, z: 2.5 } } } as const;
const LOTTE: Mark = { who: 'lotte', x: 0.5, z: 2.5 };

export const scenes: SceneBook = {
  // --- Heinz: fünfzig Jahre Linie 6 -------------------------------------------
  heinz1: {
    ...BAR,
    cast: [KALLE, HEINZ],
    beats: () => [
      { who: null, text: 'Heinz dreht einen alten Fahrschein in den Fingern. Linie 6, einfache Fahrt.', shot: 'wide', react: { heinz: 'smile', kalle: 'neutral' } },
      { who: 'heinz', text: 'Fünfzig Jahre, sagt sie. Am Samstag. Goldene Hochzeit.', face: 'smile', shot: 'close' },
      { who: 'kalle', text: 'Und das sagst du mir HEUTE?', face: 'shocked', to: 'heinz' },
      { who: 'heinz', text: 'Rosi ist damals in meine Bahn gestiegen und an der Endhaltestelle nicht wieder aus.', face: 'smile', shot: 'two' },
      { who: 'heinz', text: 'Dann hat sie mich an der Scheibe da drüben geschlagen. Und gesagt: „Den nehm ich.“', face: 'wink' },
      { ask: [
        { text: 'Und du hast nie Revanche bekommen?', then: [{ who: 'heinz', text: 'Fünfzig Jahre lang hat sie gesagt: „Später, Heinz.“', face: 'smug' }] },
        { text: 'Was schenkst du ihr?', then: [{ who: 'heinz', text: 'Tja. Sie will nur eins, sagt sie: dass ich mal ordentlich verliere.', face: 'nervous' }] }
      ] },
      { who: 'heinz', text: 'Am Samstag spielen wir. Ich muss üben. Heimlich. Hilfst du mir erst mal bei einer Kleinigkeit?', face: 'focus' }
    ]
  },
  heinz2: {
    ...BAR,
    cast: [KALLE, HEINZ],
    beats: () => [
      { who: null, text: 'Heinz trägt heute eine Krawatte. Kalle versucht, nicht hinzusehen.', shot: 'wide', react: { heinz: 'smug', kalle: 'squint' } },
      { who: 'kalle', text: 'Ist das … meine Krawatte?', face: 'squint', to: 'heinz' },
      { who: 'heinz', text: 'Geliehen. 1998. Du wolltest sie nie zurück.', face: 'grin', to: 'kalle' },
      { who: 'heinz', text: 'So. Du bist jetzt Rosi. Wirf so gut du kannst, und wenn ich danebenwerfe, sagst du: „Ach, Heinz.“', face: 'focus', shot: 'two' },
      { ask: [
        { text: 'Ach, Heinz.', then: [{ who: 'heinz', text: 'Unheimlich. Genau so.', face: 'shocked' }] },
        { text: 'Soll ich dich gewinnen lassen?', then: [{ who: 'heinz', text: 'Untersteh dich. Sie merkt so was. Sie merkt ALLES.', face: 'shocked' }] }
      ] },
      { who: 'kalle', text: 'Ich hol schon mal die gute Tischdecke. Die ohne Brandloch.', face: 'smile', to: 'heinz' }
    ]
  },
  heinz3: {
    ...BAR,
    cast: [KALLE, HEINZ],
    beats: () => [
      { who: null, text: 'Sonntag. Auf dem Tresen liegt noch Konfetti. Heinz hat ein Foto dabei.', shot: 'wide', react: { heinz: 'smile', kalle: 'smile' } },
      { who: 'kalle', text: 'Und? UND? Ich musste ja in der Küche stehen!', face: 'nervous', to: 'heinz' },
      { who: 'heinz', text: 'Fünfzig Jahre geübt. Fünfzig!', face: 'neutral', shot: 'close' },
      { who: 'heinz', text: 'Sie hat gewonnen. Mit dem letzten Dart. Und dann hat sie gesagt: „Den nehm ich noch mal.“', face: 'smile' },
      { who: 'kalle', text: 'Ich hab was im Auge.', face: 'sad', clip: 'rub', to: 'heinz' },
      { who: 'heinz', text: 'Hier. Ein Abzug für dich. Ohne dich hätte ich mich blamiert. So hab ich nur verloren.', face: 'wink', shot: 'two' },
      { who: null, text: 'Auf dem Foto: zwei alte Leute vor einer Dartscheibe. Beide lachen so sehr, dass es verwackelt ist.', shot: 'wide', react: { self: 'smile', heinz: 'smile' } }
    ]
  },

  // --- Mia: ohne Stimme --------------------------------------------------------
  mia1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('mia')],
    beats: () => [
      { who: null, text: 'Irgendetwas stimmt nicht. Es ist still. Mia sitzt da und macht den Mund auf, aber es kommt nichts.', shot: 'wide', react: { mia: 'sad', kalle: 'nervous', heinz: 'squint' } },
      { who: 'heinz', text: 'Ist die Musikbox kaputt? Oder ich?', face: 'squint', to: 'kalle' },
      { who: 'mia', text: '(ein Zettel) STIMME WEG!!!', face: 'shocked', clip: 'bust', shot: 'close' },
      { who: 'kalle', text: 'Man kann also auch auf Papier brüllen.', face: 'smug', to: 'mia' },
      { who: 'mia', text: '(noch ein Zettel) Zu laut gejubelt. Arzt sagt: 7 Tage Ruhe. SIEBEN!', face: 'angry' },
      { ask: [
        { text: 'Das schaffst du nie.', then: [{ who: 'mia', text: '(Zettel, dreimal unterstrichen) DOCH!!!', face: 'angry' }] },
        { text: 'Soll ich für dich jubeln?', then: [{ who: 'mia', text: '(Zettel) Ja bitte. Aber RICHTIG.', face: 'smile' }] }
      ] },
      { who: 'mia', text: '(Zettel) Mir ist langweilig. Tust du mir einen Gefallen? Dann hab ich was zum Zuschauen.', face: 'sad', shot: 'two' }
    ]
  },
  mia2: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('mia')],
    beats: () => [
      { who: null, text: 'Tag fünf. Mia hat vier Notizblöcke verbraucht.', shot: 'wide', react: { mia: 'focus', kalle: 'relief' } },
      { who: 'kalle', text: 'Gestern hab ich zum ersten Mal den Kühlschrank gehört. Der singt ja.', face: 'smile', to: 'heinz' },
      { who: 'mia', text: '(Zettel) Match! Du und ich! Wer lacht oder jubelt, verliert 50 Punkte!', face: 'grin', shot: 'two' },
      { who: 'heinz', text: 'Das ist unfair. Sie darf ja gar nicht.', face: 'squint', to: 'mia' },
      { who: 'mia', text: '(Zettel mit einer Zeichnung von Heinz als Frikadelle)', face: 'smug', shot: 'close' },
      { ask: [
        { text: 'Pff… hahaha!', then: [{ who: 'mia', text: '(Zettel) FÜNFZIG PUNKTE FÜR MICH!', face: 'cheer', clip: 'flex' }] },
        { text: 'Ich lache nicht. Ich huste.', then: [{ who: 'mia', text: '(Zettel) Husten kostet auch 50.', face: 'smug' }] }
      ] }
    ]
  },
  mia3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('mia')],
    beats: () => [
      { who: null, text: 'Tag sieben. Mia räuspert sich. Kalle stellt vorsichtshalber die Gläser in die Mitte.', shot: 'wide', react: { mia: 'focus', kalle: 'nervous', heinz: 'nervous' } },
      { who: 'mia', text: 'Hallo.', face: 'neutral', shot: 'close' },
      { who: 'heinz', text: 'Nanu. Das war ja leise.', face: 'relief', to: 'mia' },
      { who: 'mia', text: 'HALLOOOO! ICH BIN WIEDER DA! HABT IHR MICH VERMISST?', face: 'cheer', clip: 'win', shot: 'wide', react: { kalle: 'shocked', heinz: 'shocked', self: 'shocked' } },
      { who: null, text: 'In der Spielhalle nebenan geht ein Alarm los.', shot: 'wide' },
      { who: 'mia', text: 'Weißt du, was ich gemerkt hab? Wenn man still ist, hört man, wie nett alle sind.', face: 'smile', shot: 'two' },
      { who: 'mia', text: 'Hier, mein letzter Zettel. Nur für dich. Steht was Leises drauf.', face: 'smile' },
      { who: null, text: 'Auf dem Zettel steht, ganz klein: „danke“.', shot: 'close', react: { self: 'smile' } }
    ]
  },

  // --- Kalle: das Rezept -------------------------------------------------------
  kalle1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('uwe')],
    beats: () => [
      { who: null, text: 'Uwe hat eine Frikadelle liegen lassen. Eine halbe. Das ist noch nie passiert.', shot: 'wide', react: { uwe: 'sad', kalle: 'shocked', heinz: 'shocked' } },
      { who: 'uwe', text: 'Ich will ja nichts sagen. Aber die schmeckt nach … nichts.', face: 'sad', to: 'kalle' },
      { who: 'kalle', text: 'Omas Rezept ist weg. Der Zettel klebte seit dreißig Jahren am Kühlschrank.', face: 'sad', shot: 'close' },
      { who: 'kalle', text: 'Ich mach sie seit Montag aus dem Kopf. Irgendwas fehlt. Etwas Kleines. Oma hat immer gelacht und nie gesagt, was.', face: 'nervous' },
      { ask: [
        { text: 'Vielleicht Muskat?', then: [{ who: 'uwe', text: 'Hab ich auch gesagt. Und Lakritz. Und Senf. Und Liebe.', face: 'squint' }] },
        { text: 'Vielleicht war es Liebe.', then: [{ who: 'heinz', text: 'Nein, die ist drin. Das schmeckt man. Es fehlt was Saures.', face: 'focus' }] }
      ] },
      { who: 'kalle', text: 'Ich muss in Ruhe nachdenken. Kannst du hier vorn kurz etwas für mich erledigen?', face: 'sad', shot: 'two' }
    ]
  },
  kalle2: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('uwe')],
    beats: () => [
      { who: null, text: 'Auf dem Tresen stehen zwölf Teller. Auf jedem liegt eine Frikadelle mit einem Fähnchen.', shot: 'wide', react: { kalle: 'focus', uwe: 'nervous', heinz: 'nervous' } },
      { who: 'kalle', text: 'Versuch eins bis zwölf. Einer muss probieren. Uwe hat schon.', face: 'focus', shot: 'two' },
      { who: 'uwe', text: 'Nicht die Sieben. Bitte nicht die Sieben.', face: 'shocked', to: 'self' },
      { who: 'kalle', text: 'Wir spielen drum. Verlierst du, probierst du alle zwölf. Gewinnst du, probiere ich.', face: 'smug' },
      { ask: [
        { text: 'Was ist denn in der Sieben?', then: [{ who: 'kalle', text: 'Kaffee.', face: 'neutral' }, { who: 'uwe', text: 'Und Gummibärchen!', face: 'sad', to: 'self' }] },
        { text: 'Ich gewinne. Aus Angst.', then: [{ who: 'heinz', text: 'Die beste Motivation, die es gibt.', face: 'grin' }] }
      ] }
    ]
  },
  kalle3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('uwe')],
    beats: () => [
      { who: null, text: 'Kalle kaut. Elf Teller sind leer. Er sieht aus wie jemand, der die Sieben gegessen hat.', shot: 'wide', react: { kalle: 'sad', uwe: 'nervous', heinz: 'smile' } },
      { who: 'kalle', text: 'Nichts. Keine davon. Ich geb auf. Gib mir mal was gegen den Geschmack.', face: 'sad', shot: 'close' },
      { who: null, text: 'Heinz schiebt ihm das Nächstbeste rüber. Ein Glas Gurkenwasser.', shot: 'wide', react: { heinz: 'neutral' } },
      { who: 'kalle', text: 'Moment.', face: 'shocked', shot: 'close' },
      { who: 'kalle', text: 'Das IST es. Oma hat Gurkenwasser in die Frikadellen getan. GURKENWASSER!', face: 'shocked', react: { uwe: 'shocked', heinz: 'grin' } },
      { who: 'heinz', text: 'Ausgerechnet.', face: 'grin', to: 'kalle' },
      { ask: [
        { text: 'Das bleibt unter uns.', then: [{ who: 'kalle', text: 'Kein Wort. Zu niemandem. NIEMALS.', face: 'nervous' }] },
        { text: 'Deine Oma war ein Genie.', then: [{ who: 'kalle', text: 'Und eine Trickserin. Dreißig Jahre hat sie dichtgehalten!', face: 'smile' }] }
      ] },
      { who: 'uwe', text: 'Schmeckt wieder wie früher. Ich nehm sechs.', face: 'cheer', clip: 'bellyPat', shot: 'two' },
      { who: 'kalle', text: 'Hier, das neue Rezept. Die einzige Abschrift. Falls mein Kühlschrank noch mal umzieht.', face: 'smile' }
    ]
  },

  // --- Bruno: das Gedicht ------------------------------------------------------
  bruno1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('bruno')],
    beats: () => [
      { who: null, text: 'Unter Brunos Hocker liegt ein gefaltetes Blatt. Du hebst es auf.', shot: 'wide', react: { bruno: 'neutral' } },
      { who: 'self', text: '„Du bist mein Amboss, ich bin dein …“', face: 'squint', shot: 'close' },
      { who: 'bruno', text: 'GIB DAS HER.', face: 'angry', clip: 'bust' },
      { who: 'bruno', text: 'Das ist … eine Rechnung. Für ein Gartentor.', face: 'nervous', shot: 'two' },
      { ask: [
        { text: 'Eine Rechnung, die sich reimt?', then: [{ who: 'bruno', text: 'Moderne Buchhaltung.', face: 'nervous' }] },
        { text: 'Bruno. Das ist schön.', then: [{ who: 'bruno', text: 'Findest du? Ich … sag das nicht so laut.', face: 'shocked' }] }
      ] },
      { who: 'bruno', text: 'Na gut. Anni hat Geburtstag. Ich will ihr was vorlesen. Vor allen. Mir zittert jetzt schon die Hand.', face: 'sad', shot: 'close' },
      { who: 'bruno', text: 'Hilf mir erst bei was Einfachem. Dann reden wir über Reime.', face: 'focus' }
    ]
  },
  bruno2: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('bruno')],
    beats: () => [
      { who: null, text: 'Bruno steht am Tresen und murmelt. Kalle tut so, als würde er zapfen.', shot: 'wide', react: { bruno: 'nervous', kalle: 'smile', heinz: 'smile' } },
      { who: 'bruno', text: 'Reimt sich „Schweißnaht“ auf irgendwas?', face: 'squint' },
      { who: 'heinz', text: '„Leiß war’s“?', face: 'neutral', to: 'bruno' },
      { who: 'bruno', text: 'Das ist kein Wort, Heinz.', face: 'sad', to: 'heinz' },
      { ask: [
        { text: 'Es muss sich nicht reimen.', then: [{ who: 'bruno', text: 'Nicht? Und das sagt mir keiner? Drei Wochen!', face: 'shocked' }] },
        { text: 'Lies es, wie du wirfst: einfach loslassen.', then: [{ who: 'bruno', text: 'Beim Doppel lass ich nie los. Das ist ja das Problem.', face: 'sad' }] }
      ] },
      { who: 'bruno', text: 'Weißt du was? Wir üben. Nur Doppel. Wenn ich das aushalte, halte ich alles aus.', face: 'focus', shot: 'two' }
    ]
  },
  bruno3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('bruno')],
    beats: () => [
      { who: null, text: 'Annis Geburtstag. Die Kneipe ist voll. Bruno faltet das Blatt auf. Seine Hand zittert nicht.', shot: 'wide', react: { bruno: 'focus', kalle: 'smile', heinz: 'smile' } },
      { who: 'bruno', text: '„Ich kann Eisen biegen, bis es bricht.“', face: 'neutral', shot: 'close' },
      { who: 'bruno', text: '„Nur dich, mein Schatz, dich bieg ich nicht.“', face: 'smile' },
      { who: 'bruno', text: '„Mein Doppel treff ich, wenn du lachst. Weil du mich gar nicht zittern machst.“', face: 'smile' },
      { who: null, text: 'Einen Moment lang ist es still. Dann ruft Anni von hinten: „Lauter!“', shot: 'wide', sound: 'applause', react: { kalle: 'relief', heinz: 'cheer', bruno: 'shocked', self: 'cheer' } },
      { who: 'kalle', text: 'Ich zapfe heute für alle. Schwielen und Reime. Das hätte ich nicht gedacht.', face: 'relief', clip: 'rub', to: 'bruno' },
      { who: 'bruno', text: 'Hier. Die Reinschrift. Anni hat gesagt, die zweite Abschrift kriegt, wer mir den Mut gemacht hat.', face: 'smile', shot: 'two' },
      { who: 'bruno', text: 'Und wenn du im Verein was sagst, schmiede ich dir die Tür zu.', face: 'wink' }
    ]
  },

  // --- Dr. Frost: Seite 215 ----------------------------------------------------
  selma1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('selma')],
    beats: () => [
      { who: null, text: 'Dr. Frost hat ihr Wurfbuch aufgeschlagen. Seite 214. Dort steht nur ein Wort: „Zufall?“', shot: 'wide', react: { selma: 'squint' } },
      { who: 'selma', text: 'Heinz hat dreimal in Folge getroffen, nachdem er auf Holz geklopft hatte. Das ist inakzeptabel.', face: 'squint', clip: 'glasses' },
      { who: 'heinz', text: 'Es war Eiche. Mit Fichte geht das nicht.', face: 'smug', to: 'selma' },
      { who: 'selma', text: 'Ich beweise jetzt, dass es kein Glück gibt. Mit einem vierblättrigen Kleeblatt. Im Reagenzglas. Steril.', face: 'focus', shot: 'close' },
      { ask: [
        { text: 'Und wenn es doch wirkt?', then: [{ who: 'selma', text: 'Dann muss ich ein sehr dickes Buch umschreiben.', face: 'nervous' }] },
        { text: 'Darf ich es mal reiben?', then: [{ who: 'selma', text: 'NICHT ANFASSEN. Sie sind die Kontrollgruppe.', face: 'shocked' }] }
      ] },
      { who: 'selma', text: 'Für den Versuch brauche ich Daten. Ich hätte da eine Bitte.', face: 'neutral', shot: 'two' }
    ]
  },
  selma2: {
    ...BAR,
    dark: true,
    cast: [KALLE, HEINZ, beside('selma')],
    beats: () => [
      { who: null, text: 'Auf dem Tresen stehen neun Kerzen im exakt gleichen Abstand.', shot: 'wide', react: { selma: 'focus', kalle: 'squint', heinz: 'neutral' } },
      { who: 'selma', text: 'Ich habe alle Störquellen entfernt. Licht, Lärm und Heinz.', face: 'focus' },
      { who: 'heinz', text: 'Ich sitze doch hier.', face: 'neutral', to: 'selma' },
      { who: 'selma', text: 'Statistisch sitzen Sie im Nebenraum.', face: 'neutral', to: 'heinz' },
      { ask: [
        { text: 'Und wer hat das Kleeblatt?', then: [{ who: 'selma', text: 'Das weiß nicht einmal ich. Es heißt doppelblind. Das macht mich wahnsinnig.', face: 'nervous' }] },
        { text: 'Bei Kerzenlicht? Sehr romantisch.', then: [{ who: 'selma', text: 'Es sind genormte Kerzen.', face: 'squint' }] }
      ] },
      { who: 'selma', text: 'Beginnen wir. Möge das … Entschuldigung. Möge der Mittelwert mit Ihnen sein.', face: 'smile', shot: 'two' }
    ]
  },
  selma3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('selma')],
    beats: () => [
      { who: 'selma', text: 'Das Ergebnis liegt vor. Das Kleeblatt lag die ganze Zeit in MEINER Tasche. Und ich habe verloren.', face: 'neutral', shot: 'two' },
      { who: 'heinz', text: 'Dann bringt es also kein Glück.', face: 'smug', to: 'selma' },
      { who: 'selma', text: 'Das dachte ich auch. Dann bin ich nach Hause gegangen und habe an der Haltestelle gelacht. Einfach so. Vier Minuten.', face: 'smile', shot: 'close' },
      { who: 'selma', text: 'Das ist mir zuletzt 2009 passiert. Es war ein sehr schöner Abend. Mit Ihnen allen.', face: 'relief' },
      { ask: [
        { text: 'Klingt nach Glück.', then: [{ who: 'selma', text: 'Es ist nicht auszuschließen.', face: 'smile' }] },
        { text: 'Kommt das jetzt ins Buch?', then: [{ who: 'selma', text: 'Seite 215. Ein Wort: „Doch.“', face: 'smile' }] }
      ] },
      { who: 'selma', text: 'Behalten Sie das Reagenzglas. Ich brauche es nicht mehr. Ich habe ja den Pfeil.', face: 'smile', shot: 'two' },
      { who: 'kalle', text: 'Hat sie gerade etwas Nettes gesagt? Heinz, klopf auf Holz!', face: 'shocked', to: 'heinz' }
    ]
  },

  // --- Rex: ohne Glanz ---------------------------------------------------------
  rex1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('rex')],
    beats: () => [
      { who: null, text: 'Rex kommt durch den Hintereingang. In einen Mantel gewickelt. Im Sommer wäre das seltsam. Jetzt auch.', shot: 'wide', react: { rex: 'nervous', kalle: 'squint', heinz: 'squint' } },
      { who: 'rex', text: 'Keiner lacht.', face: 'angry', shot: 'close' },
      { who: 'kalle', text: 'Warum sollten wir …', face: 'neutral', to: 'rex' },
      { who: 'rex', text: 'Ronny wollte mir einen Gefallen tun. Er hat meine Glanzjacke gewaschen. Bei neunzig Grad.', face: 'sad', shot: 'two' },
      { who: null, text: 'Rex legt die Jacke auf den Tresen. Sie würde einem Teddybären passen. Einem kleinen.', shot: 'wide', react: { kalle: 'shocked', heinz: 'grin', self: 'shocked' } },
      { ask: [
        { text: 'Süß!', then: [{ who: 'rex', text: 'Ich hab gesagt: KEINER.', face: 'angry' }] },
        { text: 'Hat die nicht deine Oma genäht?', then: [{ who: 'rex', text: 'Drei Wochen lang. Jede Paillette einzeln. Ich kann es ihr nicht sagen.', face: 'sad' }] }
      ] },
      { who: 'rex', text: 'Am Freitag trete ich auf. Ohne Jacke bin ich einfach nur Reinhold. Lenk mich ab. Ich hab da was für dich zu tun.', face: 'sad', shot: 'close' }
    ]
  },
  rex2: {
    ...HALL,
    cast: [{ who: 'ronny', x: -1.05, z: 2.8 }, { who: 'rex', x: 0.5, z: 2.95 }],
    beats: () => [
      { who: null, text: 'Freitag, Stadthalle. Rex steht im Pullover auf der Bühne. Er ist grau. Der Pullover auch.', shot: 'wide', react: { rex: 'nervous', ronny: 'sad' } },
      { who: 'ronny', text: 'Es tut mir so leid! Auf dem Zettel stand „30“, und ich dachte, viel hilft viel!', face: 'sad', to: 'rex' },
      { who: 'rex', text: 'Die Leute kennen mich so nicht. Keiner hat geklatscht. Einer hat mich nach der Toilette gefragt.', face: 'sad', shot: 'close' },
      { ask: [
        { text: 'Die Jacke wirft nicht. Du wirfst.', then: [{ who: 'rex', text: '… Das hat Oma auch immer gesagt.', face: 'shocked' }] },
        { text: 'Dann zeig ihnen Reinhold.', then: [{ who: 'rex', text: 'Den kennt hier keiner.', face: 'nervous' }, { who: 'self', text: 'Noch nicht.', face: 'wink' }] }
      ] },
      { who: 'rex', text: 'Gut. Ein Match. Kein Glitzer, keine Verbeugung. Nur werfen.', face: 'focus', shot: 'two' }
    ]
  },
  rex3: {
    ...HALL,
    cast: [{ who: 'ronny', x: -1.05, z: 2.8 }, { who: 'rex', x: 0.5, z: 2.95 }],
    beats: () => [
      { who: null, text: 'Verloren. Und trotzdem steht die ganze Halle auf. In der dritten Reihe am lautesten eine alte Dame.', shot: 'wide', sound: 'applause', react: { rex: 'shocked', ronny: 'cheer', self: 'cheer' } },
      { who: 'rex', text: 'Sie rufen „Reinhold“. Hörst du das? Woher wissen die das?', face: 'shocked', shot: 'close' },
      { who: 'ronny', text: 'Von mir! Ich hab es auf ein Schild geschrieben! Viel hilft viel!', face: 'cheer', to: 'rex' },
      { who: 'rex', text: 'Oma wusste das mit der Jacke längst. Sie hat gelacht und gesagt: „Die war sowieso zu eng, Junge.“', face: 'smile', shot: 'two' },
      { who: 'rex', text: 'Die neue ist schon fertig. Mit doppelt so viel Glitzer. Man muss es ja nicht übertreiben mit der Bescheidenheit.', face: 'grin', clip: 'flex' },
      { ask: [
        { text: 'Und die kleine?', then: [{ who: 'rex', text: 'Die kriegst du. Damit dich jemand dran erinnert, dass du auch ohne gut bist.', face: 'smile' }] },
        { text: 'Darf ich Reinhold sagen?', then: [{ who: 'rex', text: 'Einmal im Jahr. Und nimm die kleine Jacke mit, bevor Ronny sie noch mal wäscht.', face: 'wink' }] }
      ] }
    ]
  },

  // --- Lotte: das Finale von 1994 ----------------------------------------------
  lotte1: {
    ...ARCADE,
    cast: [LOTTE],
    beats: () => [
      { who: null, text: 'Es rasselt. Lotte hat den Münzwechsler aufgeschraubt und hält etwas ins Neonlicht.', shot: 'wide', react: { lotte: 'squint' } },
      { who: 'lotte', text: 'Na sieh mal an. Achtzehnhundert Marken, drei Hosenknöpfe und du.', face: 'shocked', shot: 'close' },
      { who: 'self', text: 'Was ist das?', face: 'squint', shot: 'two' },
      { who: 'lotte', text: 'Mein vierter Titel. Fast. Finale 1994, hier in der Halle. Wer gewinnt, bekommt die silberne Marke.', face: 'smile' },
      { who: 'lotte', text: 'Eins zu eins stand es. Letztes Leg. Dann war der Strom weg. In der ganzen Straße.', face: 'neutral' },
      { ask: [
        { text: 'Und wer war der Gegner?', then: [{ who: 'lotte', text: 'Heinz. Der wartet bis heute, dass das Licht wieder angeht.', face: 'grin' }] },
        { text: 'Warum war der Strom weg?', then: [{ who: 'lotte', text: 'Weil jemand sieben Automaten in eine Steckdose gesteckt hatte. Frag nicht, wer.', face: 'nervous' }] }
      ] },
      { who: 'lotte', text: 'Ich denk drüber nach. Tu mir solange einen Gefallen, ja?', face: 'wink' }
    ]
  },
  lotte2: {
    ...ARCADE,
    cast: [LOTTE, { who: 'heinz', x: -0.2, z: 2.85 }],
    beats: () => [
      { who: null, text: 'Heinz steht in der Spielhalle. Er blinzelt, als hätte ihn jemand auf einem Raumschiff abgesetzt.', shot: 'wide', react: { heinz: 'squint', lotte: 'grin' } },
      { who: 'heinz', text: 'Ist der Strom wieder da?', face: 'neutral', to: 'lotte' },
      { who: 'lotte', text: 'Seit 1994, Heinz.', face: 'smug', to: 'heinz' },
      { who: 'heinz', text: 'Dann können wir ja weitermachen. Es stand eins zu eins. Ich hatte Anwurf.', face: 'focus', to: 'lotte', shot: 'two' },
      { who: 'lotte', text: 'Hattest du NICHT. Und meine Schulter macht nicht mehr mit. Du da! Du wirfst für mich.', face: 'angry', to: 'self', shot: 'close' },
      { ask: [
        { text: 'Es ist mir eine Ehre.', then: [{ who: 'lotte', text: 'Das will ich meinen. Verlier nicht. Ich hab ein Gedächtnis wie ein Automat.', face: 'grin' }] },
        { text: 'Kein Druck, oder?', then: [{ who: 'lotte', text: 'Nur zweiunddreißig Jahre.', face: 'smug' }] }
      ] },
      { who: 'heinz', text: 'Ein Leg. Am Automaten. Und diesmal zieht keiner den Stecker.', face: 'wink', shot: 'two' }
    ]
  },
  lotte3: {
    ...ARCADE,
    cast: [LOTTE, { who: 'heinz', x: -0.2, z: 2.85 }],
    beats: () => [
      { who: null, text: 'Alle Automaten der Halle spielen gleichzeitig ihre Siegesmelodie. Es klingt furchtbar. Es klingt wunderbar.', shot: 'wide', react: { lotte: 'cheer', heinz: 'grin', self: 'cheer' } },
      { who: 'lotte', text: 'Vier Titel. VIER! Das hat in dieser Stadt noch keine geschafft!', face: 'cheer', clip: 'robot', shot: 'close' },
      { who: 'heinz', text: 'Glückwunsch, Lotte. Ehrlich verdient. Nur ein bisschen spät.', face: 'smile', to: 'lotte', shot: 'two' },
      { who: 'lotte', text: 'Weißt du, was komisch ist? Die drei Pokale hab ich eingeschmolzen, ohne mit der Wimper zu zucken.', face: 'smile' },
      { ask: [
        { text: 'Und die Marke?', then: [{ who: 'lotte', text: 'Die nicht. Die steckst du ein. Du hast sie geworfen.', face: 'smile' }] },
        { text: 'Wird sie jetzt ein Automat?', then: [{ who: 'lotte', text: 'Untersteh dich. Die gehört dir. Ohne dich läge sie noch zwischen den Knöpfen.', face: 'smile' }] }
      ] },
      { who: 'heinz', text: 'Revanche?', face: 'wink', to: 'lotte' },
      { who: 'lotte', text: 'In zweiunddreißig Jahren, Heinz. Trag dich ein.', face: 'grin', to: 'heinz', shot: 'close' }
    ]
  }
};
