import type { Mark, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, only, palOf, says } from './pals';

// Kapitel 2: Fremdes Wasser. Im Klabauter geht es um den Topf, und Enno hat Post vom Kontor.

const PALS = ['heinz', 'mia', 'kalle'] as const;
const ENNO: Mark = { who: 'enno', x: 0.1, z: 4.96, heading: Math.PI, pose: 'bar', up: 0.18 };
const JOERG: Mark = { who: 'joerg', x: 1.15, z: 3.25 };
const SELF = { x: 0.3, z: 3.12, heading: 0.1 };
const WIDE = { eye: { x: -1.05, y: 1.75, z: 0.6 }, target: { x: 0.2, y: 1.2, z: 4 } };

export const scenes: SceneBook = {
  moin: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'hafen',
      self: SELF,
      cast: [ENNO, JOERG, { who: pal, x: -0.68, z: 3.3 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'Zum Klabauter, unten am Hafen. Der Boden knarrt, als hätte er eine eigene Meinung.', shot: 'wide' },
        { who: 'enno', text: 'Moin.', face: 'neutral', shot: 'close' },
        says(pal, {
          heinz: { text: 'Das war für Enno schon eine Rede.', face: 'wink' },
          mia: { text: 'Hallo! Ich bin Mia! Riecht das hier immer so nach Fisch?', face: 'cheer', clip: 'wave', to: 'enno' },
          kalle: { text: 'Kollege Tide. Schöner Tresen. War das mal ein Boot?', face: 'smile', to: 'enno' }
        }),
        { who: 'enno', text: { heinz: 'Heinz. Du lebst noch.', mia: 'Nein. Morgens riecht es nach Tang.', kalle: 'Ist noch eins. Es fährt nur nicht.' }[pal], face: 'neutral', to: pal, shot: 'two' },
        { who: 'enno', text: 'Und was treibt euch aufs Wasser?', face: 'squint' },
        {
          ask: [
            { text: 'Wir brauchen Geld. Viel Geld.', flag: 'offen', then: [{ who: 'enno', text: 'Ehrlich. Das kriegt man hier selten zu hören.', face: 'smile' }] },
            { text: 'Wir sind hier, um zu gewinnen.', flag: 'forsch', then: [{ who: 'enno', text: 'Das sagen alle. Dann kommt die erste Welle.', face: 'smug' }] },
            { text: 'Moin.', flag: 'moin', then: [{ who: 'enno', text: 'Endlich mal jemand mit Manieren.', face: 'smile' }, { who: null, text: 'Enno schiebt dir ungefragt einen Tee hin. Jörg schaut neidisch.', shot: 'two', react: { joerg: 'shocked' } }] }
          ]
        },
        { who: 'joerg', text: 'Samstags liegt hier der große Topf auf dem Tisch. Wer da ran will, muss erst an mir vorbei.', face: 'grin', clip: 'flex' },
        { who: 'enno', text: 'Hausregel: Im Klabauter zählen nur Doppel.', face: 'focus', shot: 'close', react: { [pal]: 'shocked', self: 'shocked' } },
        says(pal, { heinz: 'Nur Doppel? Wer denkt sich denn so was aus?', mia: 'NUR DOPPEL? Das ist ja wie Fahrradfahren ohne Fahrrad!', kalle: 'Nur Doppel? Da werden ja die Getränke warm.' }, { face: 'shocked', to: 'enno' }),
        { who: 'enno', text: 'Das Boot hat auch einen doppelten Boden. Einer davon ist dicht.', face: 'neutral', to: pal },
        { who: 'joerg', text: 'Und wenn es knarrt, halt dich fest. Dann kommt eine Welle.', face: 'wink', shot: 'two' }
      ]
    };
  },

  post: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'hafen',
      self: SELF,
      cast: [ENNO, JOERG, { who: pal, x: -0.68, z: 3.3 }],
      wide: WIDE,
      beats: () => [
        { who: 'joerg', text: 'Ich hab schon Klaviere in den vierten Stock getragen. Aber das hier war schwerer.', face: 'sad', clip: 'towel', shot: 'two' },
        { who: 'enno', text: 'Nicht schlecht. Für jemanden von an Land.', face: 'smile' },
        says(pal, { heinz: 'Fehlt nur noch Enno. Dann gehört der Topf uns.', mia: 'JA! Noch einer, dann gehört uns der ganze Topf!', kalle: 'Noch einer, dann ist der Topf unser. Ich trau mich kaum zu atmen.' }, { face: 'cheer' }),
        { who: 'enno', text: 'Wartet.', face: 'sad', shot: 'close' },
        { who: null, text: 'Er legt einen Umschlag auf den Tresen. Das silberne Siegel kennt ihr. Nur die kleine Krone darauf fällt euch erst jetzt auf.', show: 'siegel', shot: 'wide', react: { [pal]: 'shocked', self: 'shocked', joerg: 'nervous' } },
        { who: 'enno', text: 'Kontor Silber und Partner. Fünfhundert Taler für mich, wenn ihr mit leeren Taschen nach Hause geht.', face: 'neutral' },
        says(pal, { heinz: { text: 'Und? Hast du sie genommen?', face: 'angry' }, mia: { text: 'Das ist ja … Das ist ja BESTECHUNG!', face: 'angry', clip: 'bust' }, kalle: { text: 'Enno. Von Wirt zu Wirt: Sag, dass das nicht wahr ist.', face: 'sad' } }, { to: 'enno' }),
        { who: 'enno', text: 'Das Dach ist undicht. Das Geld liegt in der Schublade. Noch.', face: 'sad', clip: 'rub', shot: 'close' },
        {
          ask: [
            { text: 'Behalt es für dein Dach. Wir spielen trotzdem ehrlich.', flag: 'dach', then: [{ who: 'enno', text: 'Für mein Dach.', face: 'shocked' }, { who: 'enno', text: 'So was hat hier noch keiner gesagt. Dann spielen wir. Ohne Umschlag und ohne Tricks.', face: 'relief' }] },
            { text: 'Nimm das Geld und setz es auf uns.', flag: 'spiess', then: [{ who: 'enno', text: 'Das Geld vom Kontor. Auf euch.', face: 'squint' }, { who: 'enno', text: 'Du hättest Pirat werden sollen.', face: 'grin' }] },
            { text: 'Du hättest uns verkauft?', flag: 'feind', then: [{ who: 'enno', text: 'Hätte ich den Mund gehalten, wüsstest du nichts davon.', face: 'angry' }, { who: 'enno', text: 'Aber gut. Klären wir das an der Scheibe. Geschenkt kriegst du hier nichts mehr.', face: 'focus' }] }
          ]
        },
        { who: 'joerg', text: 'Oha. Ich geh mal ein Stück zur Seite.', face: 'nervous', clip: 'shake' }
      ]
    };
  },

  topf: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    const isFoe = flags.has('feind');
    return {
      site: 'hafen',
      self: SELF,
      cast: [ENNO, JOERG, { who: pal, x: -0.68, z: 3.3 }],
      wide: WIDE,
      beats: () => [
        ...only(
          isFoe,
          { who: 'enno', text: 'Verloren. Und recht hattest du auch noch.', face: 'sad', shot: 'two' },
          { who: 'enno', text: 'Der Brief geht zurück. Mein Dach flick ich allein. Hab ich immer.', face: 'neutral' }
        ),
        ...only(
          !isFoe,
          { who: 'enno', text: 'Gut gesegelt.', face: 'smile', shot: 'two' },
          { who: 'enno', text: flags.has('spiess') ? 'Das Kontor hat gerade auf euch gewettet und gewonnen. Ich schreib ihnen eine Karte.' : 'Die fünfhundert hab ich zurückgeschickt. Ohne Briefmarke.', face: 'grin' }
        ),
        { who: null, text: 'Zweitausendeinhundertsechzig Taler. In Scheinen, Münzen und einem halben Fischbrötchen.', shot: 'wide', sound: 'coin', react: { [pal]: 'cheer', joerg: 'grin', self: 'cheer' } },
        says(pal, { heinz: 'Das Fischbrötchen zählt aber extra.', mia: 'ZWEITAUSEND! Ich trag das! Nein, trag du. Ich verlier das!', kalle: 'So viel hab ich im ganzen Oktober nicht eingenommen.' }, { face: 'cheer' }),
        ...echo(flags, {
          offen: { who: 'enno', text: 'Ihr habt gleich gesagt, worum es geht. Darum hab ich euch den Brief gezeigt.', face: 'neutral', shot: 'close' },
          forsch: { who: 'enno', text: 'Ihr wolltet gewinnen, und ihr habt gewonnen. Sonst sagen das immer nur alle.', face: 'squint', shot: 'close' },
          moin: { who: 'enno', text: 'Und nehmt Tee mit. Wer Moin sagen kann, zahlt hier keinen.', face: 'smile', shot: 'close', react: { joerg: 'shocked' } }
        }),
        { who: 'enno', text: 'Auf dem Umschlag stand noch was. „Festzelt, Tisch neun“. Da sitzt einer vom Kontor.', face: 'focus', shot: 'close' },
        { who: 'joerg', text: 'Im Festzelt? Da tritt doch Violetta Samt auf. Die hat mich mal angelächelt. Also, in meine Richtung.', face: 'smile' },
        ...only(isFoe, { who: 'enno', text: 'Eins noch. Du hast dich nicht kaufen lassen und nichts geglaubt. Das merk ich mir.', face: 'neutral' }),
        ...only(
          !isFoe,
          { who: 'enno', text: 'Wenn du willst, steh ich ab jetzt in deiner Ecke. Ich sag nicht viel. Hilft aber.', face: 'smile' },
          {
            ask: [
              { text: 'Enno, komm mit an Land.', corner: 'enno', then: [{ who: 'enno', text: 'Jo.', face: 'smile' }, says(pal, { heinz: 'Dann hab ich endlich Zeit für mein Bier.', mia: 'Dann bin ich eben Fanblock! Lauter bin ich eh!', kalle: 'Gut. Einer muss ja auch zapfen.' }, { face: 'smile' })] },
              { text: `${NAMES[pal]} macht das schon gut.`, corner: pal, then: [says(pal, { heinz: 'Ich hab doch nur dagestanden. Aber gut dagestanden.', mia: 'HAST DU GEHÖRT? Ich mach das GUT!', kalle: 'Jetzt krieg ich feuchte Augen. Das ist der Seewind.' }, { face: 'relief' }), { who: 'enno', text: 'Verstanden. Ihr wisst, wo der Tee steht.', face: 'smile' }] }
            ]
          }
        ),
        { who: null, text: 'Draußen tutet ein Frachter. Enno tutet zurück.', shot: 'wide', sound: 'horn', react: { enno: 'wink', [pal]: 'smile', joerg: 'smile', self: 'smile' } }
      ]
    };
  }
};
