import { STOOL_Y } from '../../../game/bar/guests';
import type { Mark, SceneBook } from '../../../game/tale/script';

// Kapitel 1: Letzte Runde. Kalle soll den Pfeil räumen, und die Stammgäste legen zusammen.

const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const SELF = { x: 0.45, z: 3.62, heading: 0.1 };
const WIDE = { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } };

export const scenes: SceneBook = {
  brief: {
    site: 'kneipe',
    self: SELF,
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.5, z: 4.15 }],
    wide: WIDE,
    beats: (flags) => [
      { who: null, text: 'Zum Pfeil, kurz vor Feierabend. Kalle poliert seit zehn Minuten dasselbe Glas.', shot: 'wide', react: { kalle: 'sad', heinz: 'neutral', mia: 'neutral' } },
      ...(flags.has('benannt')
        ? []
        : [
            { who: 'kalle' as const, text: 'Ach, du bist ja auch noch da. Wie heißt du eigentlich? Dann kriegst du einen eigenen Deckel.', face: 'smile' as const, shot: 'close' as const },
            {
              name: true,
              ask: [
                { text: 'Ich heiße {name}.', then: [{ who: 'kalle' as const, text: '{name}. Steht drauf. Und wehe, einer legt sein Bier woanders ab.', face: 'wink' as const }] },
                { text: 'Sag einfach du.', then: [{ who: 'kalle' as const, text: 'Auch gut. Dann schreib ich „Du“ drauf. Das kann ich mir merken.', face: 'smile' as const }] }
              ]
            }
          ]),
      { who: 'mia', text: 'Kalle? Das Glas ist sauber. Das war es schon vorgestern.', face: 'squint', to: 'kalle', shot: 'close' },
      { who: 'kalle', text: 'Hm? Ach so. Setzt euch mal alle. Es ist Post gekommen.', face: 'sad', clip: 'lean' },
      { who: 'heinz', text: 'Wir sitzen doch schon, Junge. Also, ich jedenfalls.', face: 'smile', to: 'kalle' },
      { who: 'kalle', text: 'Das Haus hat einen neuen Eigentümer. „Kontor Silber und Partner“. Die machen aus dem Pfeil eine Lounge.', show: 'brief', face: 'sad' },
      { who: 'mia', text: 'Eine WAS?', face: 'shocked', clip: 'bust', to: 'kalle', react: { heinz: 'shocked', self: 'shocked' } },
      { who: 'kalle', text: 'Mit Loungemusik. Und Gurkenwasser. Die Scheibe kommt weg.', face: 'smug', react: { heinz: 'angry' } },
      { who: 'heinz', text: 'An dieser Scheibe hab ich meine Frau kennengelernt. Sie hat gewonnen.', face: 'sad', to: 'kalle', shot: 'close' },
      { who: 'kalle', text: 'Zehntausend Taler bis Silvester, dann gehört das Haus uns. Sonst ist hier letzte Runde. Für immer.', face: 'neutral', shot: 'two' },
      {
        ask: [
          { text: 'Dann spielen wir um jeden Taler.', flag: 'kampf', then: [{ who: 'mia', text: 'JA! Genau so! Wo muss ich hinwerfen?', face: 'grin', clip: 'good' }] },
          { text: 'Zehntausend. Lass uns mal rechnen.', flag: 'rechnen', then: [{ who: 'kalle', text: 'Hab ich. Das sind viertausend Bier. Das schafft nicht mal Uwe.', face: 'smug' }] },
          { text: 'Gurkenwasser?!', flag: 'gurke', then: [{ who: 'kalle', text: 'Mit einem Blättchen Minze. Für neun Taler.', face: 'sad' }, { who: 'heinz', text: 'Unmenschen.', face: 'angry', to: 'kalle' }] }
        ]
      },
      { who: 'heinz', text: 'Früher hat der Pfeil um Geld gespielt. Im Hafen, im Festzelt, einmal sogar in der Stadthalle.', face: 'smile' },
      { who: 'mia', text: 'Dann machen wir das wieder! Einer wirft für alle!', face: 'cheer', clip: 'clap', to: 'heinz' },
      { who: 'heinz', text: 'Aber nicht irgendeiner. Wer für den Pfeil antritt, muss erst an mir vorbei.', face: 'focus' },
      { who: 'kalle', text: 'Und zwar mit den Hausdarts. So ist es Brauch. Die liegen seit 1974 unter dem Tresen.', face: 'wink', react: { heinz: 'smile', mia: 'grin' } },
      { who: 'heinz', text: 'Keine Sorge. Eilt ja nicht. Aber ich werf nicht absichtlich daneben.', face: 'wink', shot: 'close' }
    ]
  },

  glas: {
    site: 'kneipe',
    self: SELF,
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.5, z: 4.15 }, { who: 'bruno', x: 1.95, z: 3.05 }],
    wide: WIDE,
    beats: (flags) => [
      { who: 'heinz', text: 'Vierzig Jahre hat mich hier keiner so freundlich verprügelt. Du bist unser Pfeil.', face: 'smile', clip: 'sitToast', shot: 'two' },
      { who: 'bruno', text: 'HA! Hab ich was verpasst? Warum gucken alle so feierlich?', face: 'grin', clip: 'wave' },
      { who: 'mia', text: 'Kalle verliert den Pfeil. Wir brauchen zehntausend Taler.', face: 'sad', to: 'bruno' },
      { who: 'bruno', text: 'Zehn… tausend. Gut. Ich hab zwölf dabei.', face: 'nervous', to: 'mia', react: { kalle: 'smile' } },
      { who: 'kalle', text: 'Leute, das geht nicht. Ich kann von euch kein Geld nehmen.', face: 'sad' },
      { who: 'heinz', text: 'Du nimmst seit achtundzwanzig Jahren Geld von uns. Stell das Gurkenglas auf den Tresen.', face: 'smug', to: 'kalle', shot: 'close' },
      ...(flags.has('gurke') ? [{ who: 'kalle' as const, text: 'Ein Gurkenglas gegen Gurkenwasser. Das hat Stil.', face: 'grin' as const }] : []),
      { who: null, text: 'Es klimpert. Heinz leert sein Portemonnaie. Bruno seine Hosentaschen, samt einer Schraube.', shot: 'wide', sound: 'coin', react: { kalle: 'relief', mia: 'cheer', bruno: 'grin', heinz: 'smile' } },
      { who: 'mia', text: 'Mein Trinkgeld vom ganzen Monat. Ich wollte eh keine neuen Schuhe. Fast nicht.', face: 'wink', to: 'kalle' },
      { who: 'kalle', text: 'Ihr seid ja verrückt. Alle miteinander.', face: 'relief', clip: 'rub' },
      { who: 'bruno', text: 'Und ich häng euch gleich die Scheibe gerade! Die ist ja krumm wie ein Hufeisen!', face: 'grin', clip: 'flex', to: 'kalle', shot: 'two' },
      { who: 'heinz', text: 'Finger weg von der Scheibe!', face: 'angry', to: 'bruno', shot: 'close', react: { bruno: 'shocked', mia: 'shocked', kalle: 'nervous' } },
      { who: 'kalle', text: 'Frag nicht. So ist er, seit ich den Laden hab. Die Scheibe hängt schief, und dabei bleibt es.', face: 'squint', to: 'bruno' },
      { who: 'bruno', text: 'Und unser Pfeil? Legst du auch was rein? Bringt Glück! Sagt meine Mutter!', face: 'smile' }
    ]
  },

  dunkel: {
    site: 'kneipe',
    self: { x: 0.3, z: 3.4, heading: 0.2 },
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.3, z: 3.9 }],
    wide: WIDE,
    beats: () => [
      { who: 'kalle', text: 'Das Glas steht gut da. Heute kommen sogar Leute, die sonst nur zum Telefonieren …', face: 'smile', shot: 'two' },
      { who: null, text: 'Klack.', shot: 'wide', dark: true, sound: 'fuse', react: { kalle: 'shocked', mia: 'shocked', heinz: 'blink', self: 'shocked' } },
      { who: 'heinz', text: 'Bin ich eingeschlafen?', face: 'blink', to: 'kalle', shot: 'close' },
      { who: 'kalle', text: 'Der Strom ist weg. Im ganzen Haus. „Wartungsarbeiten“, stand im Brief. Ganz klein, unten.', face: 'angry' },
      { who: 'mia', text: 'Die wollen uns rausgraulen! Mit DUNKELHEIT!', face: 'angry', to: 'kalle' },
      { who: 'heinz', text: 'Kerzen. Links neben den Bierdeckeln. 1978 hatten wir drei Tage keinen Strom. Beste drei Tage.', face: 'smile', to: 'kalle' },
      { who: null, text: 'Eine Kerze nach der anderen brennt. Auf einmal ist es sehr gemütlich.', shot: 'wide', react: { kalle: 'smile', mia: 'smile', heinz: 'smile', self: 'smile' } },
      { who: 'mia', text: 'Moment. Kerzenlicht. Scheibe. Volle Hütte. Denkst du, was ich denke?', face: 'squint', shot: 'close' },
      {
        ask: [
          { text: 'Kerzenturnier!', flag: 'kerzen', then: [{ who: 'mia', text: 'KERZENTURNIER! Du und ich! Fünf Taler Eintritt!', face: 'cheer', clip: 'good' }] },
          { text: 'Romantisches Abendessen?', flag: 'romantik', then: [{ who: 'mia', text: 'Was? Nein! Darts! Du Quatschkopf!', face: 'shocked' }, { who: 'heinz', text: 'So fing das bei mir auch an.', face: 'wink', to: 'kalle' }] },
          { text: 'Dass wir nichts sehen?', flag: 'blind', then: [{ who: 'mia', text: 'Genau! Das ist ja das Gute! Dafür zahlen die Leute!', face: 'grin' }] }
        ]
      },
      { who: 'kalle', text: 'Der Erste, der meine Gardinen anzündet, zahlt sie auch.', face: 'smug', react: { mia: 'grin' } }
    ]
  },

  aufbruch: {
    site: 'kneipe',
    self: SELF,
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.5, z: 4.15 }],
    wide: WIDE,
    dark: true,
    beats: (flags) => [
      { who: 'mia', text: 'Verloren im Kerzenschein. Das erzähl ich so nicht weiter. Ich sag, es war ein Drache.', face: 'smug', shot: 'two' },
      { who: null, text: 'Das Licht springt an. Der ganze Laden klatscht, keiner weiß genau, wofür.', shot: 'wide', dark: false, sound: 'applause', react: { kalle: 'cheer', mia: 'cheer', heinz: 'smile' } },
      { who: 'kalle', text: 'Sechshundertvierzig Taler! An einem Abend! Bei Stromausfall!', face: 'cheer', clip: 'clap' },
      { who: 'heinz', text: flags.has('rechnen') ? 'Fehlen noch dreitausendsiebenhundertvierundvierzig Bier. Hier wird ja jetzt gerechnet.' : 'Fehlen noch neuntausend und ein paar Zerquetschte.', face: 'neutral', to: 'kalle' },
      { who: 'kalle', text: 'Danke, Heinz.', face: 'squint', to: 'heinz', shot: 'two' },
      { who: 'heinz', text: 'Im Klabauter unten am Hafen spielen sie um richtiges Geld. Enno Tide schmeißt den Laden. Ein harter Hund.', face: 'focus' },
      { who: 'mia', text: 'Hafen! Ich war noch nie auswärts! Darf ich mit? Bitte, bitte, bitte?', face: 'cheer' },
      { who: 'heinz', text: 'Am Oche steht man allein. Aber in deiner Ecke darf einer stehen, der dich runterholt, wenn die Hand flattert.', face: 'smile' },
      {
        ask: [
          { text: 'Heinz. Der verliert nie die Ruhe.', corner: 'heinz', then: [{ who: 'heinz', text: 'Dann pack ich die Thermoskanne ein.', face: 'smile' }, { who: 'mia', text: 'Pff. Ich komm trotzdem mit. Als Fanblock.', face: 'smug' }] },
          { text: 'Mia. Die reißt mich mit.', corner: 'mia', then: [{ who: 'mia', text: 'JAAA! Du wirst es nicht bereuen! Höchstens deine Ohren!', face: 'cheer', clip: 'good' }, { who: 'heinz', text: 'Gute Wahl. Ich hüte solang das Gurkenglas.', face: 'smile' }] },
          { text: 'Kalle. Es ist sein Laden.', corner: 'kalle', then: [{ who: 'kalle', text: 'Ich? Ich war seit elf Jahren nicht draußen. Gut. Ich hol meine Jacke.', face: 'relief' }] }
        ]
      },
      { who: 'kalle', text: 'Also dann. Auf den Pfeil. Und dass das hier nicht die letzte Runde war.', face: 'smile', clip: 'toast', shot: 'wide', react: { heinz: 'smile', mia: 'smile', self: 'smile' } }
    ]
  }
};
