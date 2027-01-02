import { STOOL_Y } from '../../../game/bar/guests';
import type { Mark, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, palOf, says } from './pals';

// Kapitel 5: Der Palast ruft. Dr. Frost baut Nerven, der Buchhalter findet einen Fehler, und der Partner stellt sich vor.

const PALS = ['heinz', 'mia', 'kalle', 'enno', 'violetta', 'rex'] as const;
const IN_PALACE = [...PALS, 'selma'] as const;
const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const PUB = { self: { x: 0.45, z: 3.62, heading: 0.1 }, wide: { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } } };

export const scenes: SceneBook = {
  nerven: {
    site: 'kneipe',
    ...PUB,
    cast: [KALLE, HEINZ, { who: 'selma', x: 1.45, z: 4.1 }],
    beats: () => [
      { who: null, text: 'Dr. Frost hat den Tresen in ein Labor verwandelt. Die Bierdeckel sind jetzt Messpunkte.', shot: 'wide', react: { kalle: 'nervous', heinz: 'squint' } },
      { who: 'selma', text: 'Ihr Puls im letzten Match: hunderteinundvierzig. Das ist kein Herz, das ist eine Waschmaschine.', face: 'neutral', clip: 'glasses', shot: 'two' },
      { who: 'heinz', text: 'Meiner liegt bei sechzig. Außer die Frikadellen sind alle.', face: 'smug', to: 'selma' },
      { who: 'selma', text: 'Im Kronenpalast schauen dreitausend Menschen zu. Ruhe ist kein Talent. Ruhe ist Training.', face: 'focus', shot: 'close' },
      {
        ask: [
          { text: 'Ich bin die Ruhe selbst.', flag: 'ruhig', then: [{ who: 'selma', text: 'Ihr linkes Augenlid widerspricht.', face: 'squint' }] },
          { text: 'Ehrlich? Ich hab Angst.', flag: 'angst', then: [{ who: 'selma', text: 'Gut. Angst heißt, dass es wichtig ist. Damit kann ich arbeiten.', face: 'smile' }] },
          { text: 'Krieg ich danach einen Lutscher?', flag: 'lutscher', then: [{ who: 'selma', text: 'Kirsche oder Zitrone. Aber erst nach der Behandlung.', face: 'neutral' }] }
        ]
      },
      { who: 'kalle', text: 'Und wie trainiert man Nerven? Kniebeugen?', face: 'squint', to: 'selma' },
      { who: 'selma', text: 'Mit mir. Ich spiele gegen Sie und rede dabei. Über Statistik. Ununterbrochen.', face: 'smug', to: 'self' },
      { who: 'heinz', text: 'Das ist grausam.', face: 'shocked', to: 'selma' },
      { who: 'selma', text: 'Außerdem beginne ich mit hundert Punkten Vorsprung. Ausreden sind damit rechnerisch ausgeschlossen.', face: 'neutral', shot: 'two' }
    ]
  },

  drahtseil: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'kneipe',
      ...PUB,
      cast: [KALLE, HEINZ, { who: 'selma', x: 1.45, z: 4.1 }],
      beats: () => [
        { who: 'selma', text: 'Zweiundachtzig. Und das, während ich über Mittelwerte sprach. Der Kater hat hundertvierzig, und der hat geschlafen.', face: 'smile', shot: 'two' },
        ...echo(flags, {
          ruhig: { who: 'selma', text: 'Auch Ihr linkes Augenlid hat am Ende aufgegeben. Ich nehme meinen Widerspruch zurück.', face: 'smug' },
          angst: { who: 'selma', text: 'Sie hatten Angst und haben trotzdem geworfen. Dafür gibt es ein Fachwort: Mut.', face: 'smile', shot: 'close' },
          lutscher: { who: 'selma', text: 'Der Lutscher muss warten. Die Behandlung ist erst nach dem Finale abgeschlossen.', face: 'smug' }
        }),
        { who: 'selma', text: 'Ich habe noch etwas ausgewertet. Das Kontor kauft seit zwei Jahren Kneipen. Aber nur solche mit alten Dartscheiben.', face: 'focus', clip: 'glasses' },
        { who: 'kalle', text: 'Alte Scheiben? Wozu das denn? Unsere hängt schief und hat Löcher.', face: 'shocked', to: 'selma' },
        { who: 'heinz', text: 'Hm.', face: 'sad', to: 'kalle', shot: 'close' },
        { who: 'kalle', text: 'Heinz? Du guckst so komisch.', face: 'squint', to: 'heinz' },
        { who: 'heinz', text: 'Ach. Alte Geschichten. Geht ihr mal spielen.', face: 'sad', to: 'kalle' },
        { who: 'selma', text: 'Ein Vorschlag: Meine Anwesenheit senkt Ihren Puls um elf Schläge. Ich habe es gemessen.', face: 'neutral', shot: 'two' },
        {
          ask: [
            { text: 'Dann kommen Sie in meine Ecke, Doktor.', corner: 'selma', then: [{ who: 'selma', text: 'Selma. In der Ecke duzt man sich. Das spart 0,3 Sekunden.', face: 'smile' }] },
            { text: `Danke, ich habe schon ${NAMES[pal]}.`, corner: pal, then: [{ who: 'selma', text: 'Vertrauen. Schwer zu messen, aber wirksam. Einverstanden.', face: 'smile' }] }
          ]
        },
        { who: 'kalle', text: 'Der Palast. Einer von uns im Palast. Heinz, halt mich fest.', face: 'cheer', clip: 'rub' }
      ]
    };
  },

  partner: ({ corner, flags }) => {
    const pal = palOf(corner, IN_PALACE);
    return {
      site: 'palast',
      self: { x: 0, z: 2.1, heading: 0 },
      cast: [{ who: pal, x: -0.95, z: 2.75 }, { who: 'buchhalter', x: 0.9, z: 2.65 }, { who: 'kron', x: 0.15, z: 3.3 }],
      wide: { eye: { x: -1.05, y: 1.72, z: 0.42 }, target: { x: 0.15, y: 1.3, z: 3.2 } },
      beats: () => [
        { who: null, text: 'Der Kronenpalast. Du hast dich qualifiziert. Tausendfünfhundert Taler Antrittsgeld, und unter der Glaskuppel rufen sie deinen Namen.', shot: 'wide', sound: 'applause', react: { [pal]: 'cheer', self: 'cheer', buchhalter: 'sad', kron: 'neutral' } },
        ...echo(flags, { gruss: { who: 'buchhalter', text: 'Ihren Gruß habe ich ausgerichtet. Man hat zurückgegrüßt. Paragraf drei ist jetzt gestrichen.', face: 'neutral', shot: 'two' } }),
        flags.has('rechner')
          ? { who: 'buchhalter', text: 'Ihre Frage aus dem Festzelt ließ mir keine Ruhe. Also habe ich für Sie gerechnet.', face: 'nervous', shot: 'close' }
          : { who: 'buchhalter', text: 'Ich konnte nicht schlafen. Also habe ich gerechnet. Das mache ich immer.', face: 'nervous', shot: 'close' },
        { who: 'buchhalter', text: 'Mein Fehler steht in Zeile neun: „Wert einer Kneipe“. Ich hatte zehntausend eingetragen.', face: 'sad' },
        { who: 'buchhalter', text: 'Da muss stehen: nicht berechenbar.', face: 'relief', react: { [pal]: 'smile' } },
        says(pal, { heinz: 'Junger Mann, Sie dürfen jederzeit auf ein Bier vorbeikommen.', mia: 'Oooh! Er hat ein HERZ! Ich hab’s gewusst!', kalle: 'Jetzt fang ich gleich an zu heulen. Im Palast.', enno: 'Willkommen an Bord.', violetta: 'Bravo! Ein Wendepunkt! Und so leise gespielt!', rex: 'Endlich mal eine Zahl, die ich verstehe.', selma: 'Ein sauberes Ergebnis. Ich gratuliere.' }, { face: 'smile', to: 'buchhalter' }),
        { who: 'buchhalter', text: 'Noch etwas. Der „Partner“ von Silber und Partner möchte Sie sprechen. Er steht hinter mir. Seit vier Minuten.', face: 'nervous' },
        { who: 'kron', text: 'Drei.', face: 'neutral', shot: 'close', to: 'buchhalter', react: { [pal]: 'shocked', self: 'shocked' } },
        says(pal, { heinz: 'Viktor Kron.', mia: 'Viktor KRON? Der VIKTOR KRON?', kalle: 'Viktor Kron will meine Kneipe?', enno: 'Der große Fisch.', violetta: 'Viktor Kron! Und niemand hat mir die Haare gemacht!', rex: 'Viktor Kron. Mein Poster. In echt.', selma: 'Viktor Kron. Interessant. Und plausibel.' }, { face: 'shocked', to: 'kron' }),
        { who: 'kron', text: 'Fünfmal Kronenmeister. Und bald um eine Dartscheibe reicher.', face: 'smug', to: 'self', shot: 'two' },
        ...echo(flags, {
          kampf: { who: 'kron', text: 'Ihr spielt um jeden Taler, hört man. Ich spiele nur um eine Scheibe.', face: 'neutral', shot: 'close' },
          rechnen: { who: 'kron', text: 'Ihr rechnet in Bier, hört man. Sympathisch. Hilft euch nur nichts.', face: 'neutral', shot: 'close' }
        }),
        {
          ask: [
            { text: 'Was wollen Sie mit unserer Scheibe?', flag: 'warum', then: [{ who: 'kron', text: 'Fragt euren Rentner. Den mit der Mütze.', face: 'neutral' }] },
            { text: 'Sie kriegen den Pfeil nicht.', flag: 'trotz', then: [{ who: 'kron', text: 'Dann nimm ihn mir weg. Und frag den Rentner mit der Mütze, warum ich ihn will.', face: 'squint' }] },
            { text: 'Gurkenwasser? Im Ernst?', flag: 'marketing', then: [{ who: 'kron', text: 'Das war die Marketingabteilung.', face: 'sad' }, { who: 'kron', text: 'Mir geht es nur um die Scheibe. Fragt den Rentner mit der Mütze.', face: 'neutral' }] }
          ]
        },
        { who: 'kron', text: 'Finale am Samstag. Gewinnst du, zahle ich, was euch fehlt. Gewinne ich, gehört die Scheibe mir.', face: 'focus', shot: 'close' },
        { who: null, text: 'Mehr sagt er nicht. Schweigen kann er besser als alle anderen.', shot: 'wide', react: { [pal]: 'nervous', buchhalter: 'nervous', self: 'focus' } },
        says(pal, { heinz: 'Die Mütze … Das bin dann wohl ich. Ich muss euch zu Hause was erzählen.', mia: 'Rentner mit Mütze? Das ist doch HEINZ!', kalle: 'Rentner mit Mütze. Heinz! Was hast du angestellt?', enno: 'Mütze. Er meint Heinz.', violetta: 'Ein Rentner mit Mütze und Geheimnis? Das kann nur Heinz sein.', rex: 'Mütze? Heinz? Der schläft doch die meiste Zeit.', selma: 'Rentner, Mütze: Das trifft mit 97 Prozent auf Heinz zu.' }, { face: 'nervous', to: 'self' })
      ]
    };
  }
};
