import type { Text } from '../../i18n/lang';
import type { paperDe } from './paper.de';
import type { IssueKind, PhotoId } from '../../game/career/press';

/** `{n}` man selbst, `{r}` der letzte Gegner, `{c}` wer gewonnen hat, `{l}` das Ergebnis, `{o}` der Ort der Runde. */
interface Story {
  heads: readonly string[];
  subs: readonly string[];
  opens: readonly string[];
  middles: readonly string[];
  quotes: readonly string[];
}

const won: Record<IssueKind, Story> = {
  stadt: {
    heads: ['{n} holt den Pokal!', 'Die Stadt gehört {n}', 'Pokal! Pokal! Pokal!'],
    subs: ['{r} im Finale mit {l} geschlagen', 'Halle steht Kopf, Hausmeister auch', 'Aus dem Pfeil aufs Podest'],
    opens: [
      'Es war kurz vor Zapfenstreich, als in der Stadthalle der letzte Pfeil einschlug und keiner mehr auf seinem Stuhl saß.',
      'Wer gestern Abend nicht in der Stadthalle war, behauptet es ab heute trotzdem.'
    ],
    middles: [
      '{n} besiegte {r} im Finale mit {l} und ließ dabei selbst den Hausmeister das Fegen vergessen.',
      'Mit {l} ging das Finale an {n}. {r} gratulierte, prüfte danach aber lange die eigenen Pfeile.'
    ],
    quotes: ['„Ich habe nur auf die Scheibe geschaut“, sagte {n}. Mehr war im Lärm nicht zu verstehen.', 'Kalle vom Tresen wischte sich die Augen. „Das ist der Rauch“, sagte er. Geraucht wird dort seit Jahren nicht.']
  },
  krone: {
    heads: ['Majestät! {n} trägt die Krone', 'Der Palast verneigt sich', '{n} ist Kronenmeister'],
    subs: ['{r} fällt im Finale mit {l}', '16 kamen, eine Krone blieb', 'Vom Stammtisch auf den Thron'],
    opens: [
      'Dreitausend Kehlen, ein Pfeil, dann Stille. Und dann hob das Dach des Kronenpalasts beinahe ab.',
      'Man wird noch davon erzählen, wenn die Pfeile längst in einer Vitrine liegen.'
    ],
    middles: [
      '{n} schlug {r} mit {l} und stemmte die Krone in die Höhe, als wöge sie nichts. Sie wiegt neun Kilo.',
      'Das Finale gegen {r} endete {l}. Die Kronleuchter wackelten, die Statik war vorher geprüft worden.'
    ],
    quotes: ['„Ich ruf jetzt Kalle an“, sagte {n} auf dem Podest, und genau das geschah auch.', 'Im Pfeil sprang bei der Übertragung ein Glas vom Regal. Es gilt als Freudensprung.']
  },
  liga: {
    heads: ['Meister! {n} macht es klar', 'Wimpel für {n}', 'Die Liga hat {n} am Hals'],
    subs: ['Letzter Spieltag, letzter Zweifel weg', 'Tabelle gerahmt, Kreide ausverkauft', 'Oben bleibt oben'],
    opens: ['Am Ende half kein Rechnen mehr: Platz eins ist Platz eins.', 'Sieben Abende lang wurde geworfen, gerechnet und gehofft. Dann stand es an der Tafel.'],
    middles: ['{n} beendet die Saison der Kneipenliga ganz oben. Ab heute hängt ein neuer Wimpel über dem Regal.', 'Die Kneipenliga hat einen Namen auf Platz eins, und der lautet {n}.'],
    quotes: ['„Ich habe das immer gewusst“, sagten acht Leute, die es nie gesagt hatten.', 'Heinz schrieb die Tabelle ab, faltete sie und steckte sie ins Portemonnaie.']
  },
  pfeil: {
    heads: ['Der Pfeil bleibt!', 'Gerettet! Kalle zapft weiter', '„Zum Pfeil“ macht nicht zu'],
    subs: ['Eine ganze Kneipe wirft sich frei', 'Gurkenglas voll, Kontor leer ausgegangen', '{n} und die Stammgäste feiern'],
    opens: ['Die Letzte Runde ist abgesagt. Für immer.', 'Das Schild „Zu vermieten“ liegt im Altpapier, gleich neben unserer Ausgabe von gestern.'],
    middles: ['{n} hat mit den Stammgästen die Kneipe „Zum Pfeil“ gerettet, Pfeil für Pfeil und Münze für Münze.', 'Was als Sammlung im Gurkenglas begann, endete im Kronenpalast. Die Kneipe gehört wieder Kalle.'],
    quotes: ['„Heute geht alles aufs Haus“, rief Kalle. Nach einer Stunde nahm er es zurück.', 'Das Gurkenglas bleibt auf dem Tresen. Gurken kommen da keine mehr rein.']
  }
};

const lost: Record<'stadt' | 'krone', Story> = {
  stadt: {
    heads: ['Knapp daneben ist auch Kunst', '{c} holt den Pokal', 'Der Pokal muss noch warten'],
    subs: ['Für {n} ist gegen {r} Schluss', '{n} scheidet mit {l} aus', 'Kopf hoch, Ellbogen auch'],
    opens: ['Es gibt Abende, da ist der Draht einfach dicker als sonst.', 'Der Applaus war lang, der Heimweg länger.'],
    middles: ['{n} verlor gegen {r} mit {l}. Den Pokal nahm am Ende {c} mit nach Hause.', 'Gegen {r} stand es am Schluss {l}. Gewonnen hat das Turnier {c}, die Herzen aber {n}.'],
    quotes: ['„Nächstes Mal“, sagte {n}, bestellte ein Wasser und warf noch zwei Stunden.', 'Lotte notierte drei Dinge auf einem Deckel und sagte, zwei davon seien leicht.']
  },
  krone: {
    heads: ['Die Krone war schon zu sehen', '{c} krönt sich im Palast', 'Großer Abend, kleiner Draht'],
    subs: ['{n} scheitert mit {l} an {r}', 'Der Palast klatscht trotzdem', 'Für {n} endet der Traum vorerst'],
    opens: ['So weit kommt aus unserer Kneipe sonst nur der Geruch von Frikadellen.', 'Im Kronenpalast ist jeder Fehler dreitausendmal zu hören.'],
    middles: ['{n} unterlag {r} mit {l}. Die Krone trägt nun {c}, und sie sitzt dem Vernehmen nach etwas eng.', 'Nach {l} gegen {r} war Schluss. Am Ende jubelte {c}, und im Pfeil jubelte man für {n}.'],
    quotes: ['„Ich weiß jetzt, wo die Tür ist“, sagte {n}. „Ich komme wieder.“', 'Dr. Frost hat den Abend ausgewertet. Ergebnis: Es fehlten vier Millimeter.']
  }
};

export const paperEn: Text<typeof paperDe> = {
  /** Wenn niemand Bestimmtes gemeint ist. */
  others: 'the opposition',
  name: 'Der Kneipenbote',
  motto: 'Unabhängig · Überparteilich · Meist nüchtern',
  number: (no: number): string => `Nr. ${no}`,
  day: (day: string): string => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  stories: { won, lost },
  ears: [
    ['Wetter', 'Innen trocken, Kehle feucht'], ['Wetter', 'Pfeilregen am Abend'], ['Wetter', 'Im Keller weiter Nebel'], ['Wetter', 'Heiter bis Holz'],
    ['Preis', 'Ein Lächeln oder 20 Cent'], ['Preis', 'Im Pfeil umsonst'], ['Heute', 'Frikadelle mit Senf'], ['Heute', 'Kater Triple schläft']
  ] as readonly (readonly [string, string])[],
  numbers: 'Zahlen zum Abend',
  rows: { result: 'Ergebnis', average: 'Schnitt', big: 'Beste Aufnahme', path: 'Der Weg' },
  rumours: 'Aus der Gerüchteküche',
  gossip: [
    'Rex soll heimlich stricken. Der Schal sei schon drei Meter lang.', 'Kalle spült das Lieblingsglas von Heinz angeblich von Hand.', 'Dr. Frost hat gelacht. Zwei Zeugen, kein Foto.',
    'Bruno übt Doppel, wenn keiner hinsieht. Alle sehen hin.', 'Mia wirft schneller, als die Tafel schreiben kann. Die Kreide klagt.', 'Kater Triple soll einen eigenen Hocker beantragt haben.',
    'Ein Nebelhorn wurde am Hafen vermisst. Enno weiß von nichts, aber laut.', 'Opa Willi zittert nur, damit die anderen nervös werden.', 'Der Buchhalter hat einen Bierdeckel falsch addiert. Er nahm einen Tag frei.',
    'Violetta Samt übt den Knicks. Der Boden der Stadthalle auch.', 'Im Pfeil fehlt ein Gurkenglas. Der Löffel steckt noch.', 'Lotte trainiert mit verbundenen Augen. Die Wand trägt jetzt Helm.',
    'Viktor Kron soll seine Krone im Kühlschrank lagern.', 'Pia Funke filmt alles. Auch diesen Satz.', 'Gerda strickt Flights. Sie fliegen angeblich gut, aber warm.', 'Der STRIKE-O-MAT blinkt nachts. Niemand hat ihn eingesteckt.'
  ],
  ads: 'Kleinanzeigen',
  notices: [
    'Suche linken Handschuh. Biete rechten.', 'Verkaufe Dartscheibe, kaum getroffen.', 'Kater entlaufen. Hat sich erledigt, liegt auf dem Tresen.', 'Nachhilfe im Kopfrechnen, nur Doppel. Chiffre 32.',
    'Tausche 26 Punkte gegen 180. Ernst gemeint.', 'Gebiss gefunden, Festzelt, Tisch 9. Bitte lächelnd abholen.', 'Wer hat meinen Pfeil? Er steckt vermutlich noch.', 'Kaufe Ausreden, auch gebraucht.',
    'Mitfahrt zum Hafen gesucht. Bin seefest, das Auto nicht.', 'Biete Frikadellenrezept gegen Schweigen.', 'Glücksschwein zu verleihen. Kein Pech bisher.', 'Suche Mitspieler. Muss verlieren können.'
  ],
  caption: { won: 'Unser Bild: {n} mit dem guten Stück. Der Fotograf hielt Abstand.', liga: 'Unser Bild: {n} und das Gefühl, oben zu stehen.', pfeil: 'Unser Bild: {n} und Kalle. Das Bier hielt, wer noch konnte.', lost: 'Unser Bild: {c} jubelt, {n} übt das Gratulieren.' },
  open: 'Zeitung lesen',
  fresh: 'Frisch gedruckt: Zeitung lesen',
  close: 'Zuklappen',
  save: 'Als Bild speichern',
  saved: 'Gespeichert',
  file: (no: number): string => `kneipenbote-${no}.png`,
  older: 'Ältere Ausgabe',
  newer: 'Neuere Ausgabe',
  of: (at: number, all: number): string => `${at} von ${all}`,
  photos: { krone: 'Krone!', pokal: 'Stadtmeister', max: 'Meine erste 180', liga: 'Platz 1', finish: 'Was für ein Finish' } satisfies Record<PhotoId, string>,
  /** Handgeschriebener Zettel von Kalle an einer noch leeren Pressewand. */
  room: ['Hier ist noch', 'viel Platz!', 'Kalle'],
  wall: {
    title: 'Aus der Presse',
    text: 'Kalle schneidet alles aus, was über dich in der Zeitung steht.',
    onlyPhotos: 'Kalle hängt auf, worauf er stolz ist. Nach dem nächsten Turnier kommt die Zeitung dazu.',
    list: (n: number): string => (n === 1 ? 'Eine Ausgabe im Archiv' : `${n} Ausgaben im Archiv`)
  },
  archive: (n: number): string => (n === 1 ? 'Der Kneipenbote, eine Ausgabe' : `Der Kneipenbote, ${n} Ausgaben`)
};
