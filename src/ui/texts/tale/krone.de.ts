import type { FigureId } from '../../../game/characters/figures';
import { STOOL_Y } from '../../../game/bar/guests';
import type { Answer, Mark, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, only, palOf, says } from './pals';

// Kapitel 6: Krone. Heinz erzählt, was damals war, und am Ende gibt es zwei Wege nach Hause.

const PALS = ['heinz', 'mia', 'kalle', 'enno', 'violetta', 'rex', 'selma'] as const;
const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const MIA: Mark = { who: 'mia', x: 1.5, z: 4.15 };
const PUB = { self: { x: 0.45, z: 3.62, heading: 0.1 }, wide: { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } } };

/** Wer vor dem Finale noch für die Ecke zur Wahl steht. */
const choices = (corner: FigureId | undefined, flags: ReadonlySet<string>): readonly Answer[] => {
  const pal = palOf(corner, PALS);
  const other = pal === 'heinz' ? 'mia' : 'heinz';
  const pro = flags.has('rexfreund') ? 'rex' : 'selma';
  return [
    { text: `${NAMES[pal]}. Wie bisher.`, corner: pal, then: [says(pal, { heinz: 'Bis zum letzten Dart, Junge. Oder Mädel. Oder Pfeil.', mia: 'ICH BIN BEREIT! Ich hab extra NICHT gefrühstückt!', kalle: 'Ich mach morgen den Laden zu. Zum ersten Mal seit 1998.', enno: 'Jo. Ich steh da.', violetta: 'Das Finale! Ich trage Gold.', rex: 'Finale. Meine Lieblingsstelle.', selma: 'Ich habe Traubenzucker dabei. Exakt neun Stück.' }, { face: 'smile', shot: 'wide' })].filter(({ who }) => ['heinz', 'mia', 'kalle'].includes(who as string)) },
    ...(other === 'heinz'
      ? [{ text: 'Heinz. Du musst ihm noch etwas sagen.', corner: other, then: [{ who: 'heinz', text: 'Ja. Das muss ich. Ich hab nur zweiunddreißig Jahre gebraucht.', face: 'relief' }] } as const]
      : [{ text: 'Mia. Ich brauch morgen jemanden, der laut ist.', corner: other, then: [{ who: 'mia', text: 'ICH KANN LAUT!', face: 'cheer', clip: 'good' }, { who: 'heinz', text: 'Ich komm trotzdem mit. Ich muss Viktor noch etwas sagen.', face: 'smile' }] } as const]),
    ...(pal === pro ? [] : [{ text: pro === 'rex' ? 'Rex. Der kennt die großen Bühnen.' : 'Dr. Frost. Die bleibt eiskalt.', corner: pro, then: [{ who: 'kalle', text: pro === 'rex' ? 'Rex? Der glitzert. Das blendet den Kron. Gute Idee.' : 'Die Doktorin? Dann kann ja nichts mehr schiefgehen. Rechnerisch.', face: 'grin' }] } as const])
  ];
};

export const scenes: SceneBook = {
  beichte: ({ corner, flags }) => ({
    site: 'kneipe',
    ...PUB,
    cast: [KALLE, HEINZ, MIA],
    beats: () => [
      { who: null, text: 'Der Abend vor dem Finale. Alle sind da, und keiner bestellt etwas. Das gab es noch nie.', shot: 'wide', react: { heinz: 'sad', mia: 'neutral', kalle: 'nervous' } },
      ...echo(flags, {
        dach: { who: 'kalle', text: 'Eine Karte aus dem Hafen. „Dach dicht. Kein Tropfen. Viel Glück. Enno.“ Der hat sich ja richtig verausgabt.', face: 'smile' },
        spiess: { who: 'kalle', text: 'Eine Karte aus dem Hafen. „Kontor wettet nie wieder. Viel Glück. Enno.“ Der hat sich ja richtig verausgabt.', face: 'smile' },
        feind: { who: 'kalle', text: 'Eine Karte aus dem Hafen. „Dach selbst geflickt. Daumen blau. Viel Glück. Enno.“ Das ist seine Art von Entschuldigung.', face: 'smile' }
      }),
      { who: 'heinz', text: '1994. Da stand ein Junge an der Scheibe. Zwölf Jahre alt, jeden Abend, immer allein.', face: 'sad', shot: 'close' },
      { who: 'heinz', text: 'Einmal kam er angerannt. Neun Darts, hat er gerufen. Das perfekte Leg! Nur gesehen hat es keiner.', face: 'sad', show: 'jugendfoto' },
      { who: 'mia', text: 'Und? Hat es gestimmt?', face: 'shocked', to: 'heinz' },
      { who: 'heinz', text: 'Ich hab gelacht. „Wer flunkert, gehört ins Bett.“ Dann hab ich ihn vor die Tür gesetzt.', face: 'sad', to: 'mia', shot: 'two' },
      { who: 'kalle', text: 'Der kleine Viktor. Das war VIKTOR KRON?', face: 'shocked', to: 'heinz' },
      { who: 'heinz', text: 'Am nächsten Morgen hab ich die Löcher gesehen. Neun Stück. Genau da, wo sie hingehören.', show: 'loecher', face: 'sad', clip: 'rub', shot: 'close' },
      { who: 'kalle', text: 'Deshalb durfte ich die Scheibe nie austauschen.', face: 'sad', to: 'heinz' },
      {
        ask: [
          { text: 'Er hat die Wahrheit gesagt, und keiner hat ihm geglaubt.', flag: 'mitgefuehl', then: [{ who: 'heinz', text: 'Daran denk ich seit zweiunddreißig Jahren. Meistens nachts.', face: 'sad' }] },
          { text: 'Das tut mir leid. Aber die Scheibe bleibt hier.', flag: 'hart', then: [{ who: 'mia', text: 'GENAU! Beides! Beides stimmt!', face: 'focus', clip: 'good' }] }
        ]
      },
      { who: 'kalle', text: 'Morgen also. Wer soll in deiner Ecke stehen?', face: 'focus', shot: 'two' },
      { ask: choices(corner, flags) },
      ...echo(flags, {
        kerzen: { who: 'mia', text: 'Und wenn es schiefgeht, machen wir eben JEDEN Abend Kerzenturnier!', face: 'cheer', clip: 'good' },
        romantik: { who: 'mia', text: 'Und danach gibt es dein romantisches Abendessen! Mit Frikadellen! Und mit ALLEN!', face: 'grin' },
        blind: { who: 'mia', text: 'Du hast im DUNKELN getroffen! Im Palast haben die LAMPEN! Das wird ein Kinderspiel!', face: 'cheer' }
      }),
      ...echo(flags, { lutscher: { who: null, text: 'In deinem Dartkoffer klemmt ein Lutscher. Kirsche. Am Stiel ein Zettel: „Erst danach. Dr. F.“', show: 'lutscher' } }),
      { who: 'kalle', text: 'Auf den Pfeil. Ganz egal, wie es ausgeht.', face: 'smile', clip: 'toast', shot: 'wide', react: { heinz: 'smile', mia: 'smile', self: 'smile' } },
      { who: 'mia', text: 'Mir ist es überhaupt nicht egal!', face: 'squint', to: 'kalle', shot: 'close' }
    ]
  }),

  neundarter: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    const cast: Mark[] = [{ who: pal, x: -0.95, z: 2.75 }, { who: 'buchhalter', x: 0.98, z: 2.6 }, { who: 'kron', x: 0.3, z: 3.35 }];
    // Heinz ist auf jeden Fall dabei, er hat noch etwas zu sagen.
    if (pal !== 'heinz') cast.push({ who: 'heinz', x: -0.5, z: 3.35 });
    return {
      site: 'palast',
      self: { x: 0, z: 2.1, heading: 0 },
      cast,
      wide: { eye: { x: -1.05, y: 1.72, z: 0.42 }, target: { x: 0.15, y: 1.3, z: 3.2 } },
      beats: () => [
        { who: null, text: 'Der letzte Dart steckt. Eine Sekunde lang ist es still. Dann bebt der ganze Palast.', shot: 'wide', sound: 'applause', react: { [pal]: 'cheer', heinz: 'cheer', self: 'cheer', buchhalter: 'relief', kron: 'shocked' } },
        { who: 'kron', text: 'Interessant.', face: 'neutral', shot: 'close' },
        { who: 'kron', text: 'Ich hatte Angst zu verlieren. Zum ersten Mal seit Jahren. Ich wusste gar nicht mehr, wie gut das ist.', face: 'relief' },
        ...echo(flags, {
          warum: { who: 'kron', text: 'Du hast mich gefragt, was ich mit eurer Scheibe will. Sonst fragt mich keiner was.', face: 'sad' },
          trotz: { who: 'kron', text: '„Sie kriegen den Pfeil nicht.“ So hat schon lange niemand mehr mit mir geredet. Ich hab es mir aufgeschrieben.', face: 'smile' },
          marketing: { who: 'kron', text: 'Die Marketingabteilung ist übrigens entlassen. Ich trinke wieder aus der Leitung.', face: 'smug' }
        }),
        { who: 'buchhalter', text: 'Fehlbetrag: ausgeglichen. Das Haus gehört Ihnen. Ich habe es dreimal nachgerechnet, weil es so schön war.', face: 'smile', shot: 'two' },
        { who: 'heinz', text: 'Viktor.', face: 'sad', to: 'kron', shot: 'close', react: { kron: 'squint' } },
        { who: 'heinz', text: 'Ich hab die Löcher gesehen. Alle neun. Ich hätte dir glauben müssen.', face: 'sad', to: 'kron', shot: 'two' },
        { who: 'kron', text: 'Zweiunddreißig Jahre hab ich auf diesen Satz gewartet.', face: 'sad', to: 'heinz', shot: 'close' },
        ...echo(flags, {
          mitgefuehl: { who: 'heinz', text: '„Keiner hat ihm geglaubt.“ Das hat gestern jemand zu mir gesagt. Da wusste ich, dass ich hier stehen muss.', face: 'relief', to: 'kron' },
          hart: [
            { who: 'heinz', text: 'Es tut mir leid, Viktor. Aber die Scheibe bleibt trotzdem bei uns.', face: 'focus', to: 'kron' },
            { who: 'kron', text: 'Alles andere hätte ich euch auch nicht geglaubt.', face: 'smile', to: 'heinz' }
          ]
        }),
        {
          ask: [
            {
              text: 'Komm mit in den Pfeil. Die Scheibe hängt noch.',
              flag: 'versoehnt',
              then: [
                { who: 'kron', text: 'Gibt es dort … Gurkenwasser?', face: 'nervous' },
                { who: 'heinz', text: 'Nein.', face: 'neutral', to: 'kron' },
                { who: 'kron', text: 'Gut.', face: 'smile', to: 'heinz', shot: 'two' }
              ]
            },
            {
              text: 'Der Pfeil gehört uns. Alles Gute, Herr Kron.',
              flag: 'abschied',
              then: [
                { who: 'kron', text: 'Fair.', face: 'neutral' },
                { who: null, text: 'Er nimmt das silberne Siegel vom Revers und legt es dir in die Hand.', shot: 'two', react: { self: 'shocked' } },
                { who: 'kron', text: 'Hängt es an die Wand. Ihr habt es euch verdient.', face: 'smile' }
              ]
            }
          ]
        },
        { who: null, text: 'Zeit, nach Hause zu fahren.', shot: 'wide', react: { [pal]: 'smile', heinz: 'smile', self: 'smile', buchhalter: 'smile', kron: 'smile' } }
      ]
    };
  },

  zuhause: ({ flags }) => {
    const isPeace = flags.has('versoehnt');
    const guest = isPeace ? 'kron' : 'violetta';
    return {
      site: 'kneipe',
      ...PUB,
      isSaved: true,
      cast: [KALLE, HEINZ, MIA, { who: guest, x: 1.95, z: 3.05 }],
      beats: () => [
        { who: null, text: 'Zum Pfeil. Voller als je zuvor. Kalle weint in sein Geschirrtuch.', shot: 'wide', sound: 'applause', react: { kalle: 'relief', mia: 'cheer', heinz: 'smile', [guest]: isPeace ? 'nervous' : 'cheer' } },
        { who: 'kalle', text: 'Zehntausend Taler! Das Haus gehört uns! UNS ALLEN!', face: 'cheer', clip: 'clap', shot: 'two', react: { mia: 'cheer', heinz: 'cheer', self: 'cheer' } },
        { who: 'mia', text: 'Ich besitze eine KNEIPE! Also ein Stück! Ich nehm das Stück mit der Musikbox!', face: 'cheer', clip: 'good' },
        { who: 'kalle', text: 'Die Urkunde hängt schon. Da stehen alle Namen drauf. Deiner ganz oben.', face: 'smile' },
        ...only(
          isPeace,
          { who: 'kron', text: 'Die Scheibe hängt schief.', face: 'squint', to: 'heinz', shot: 'close' },
          { who: 'heinz', text: 'Die hing schon 1994 schief.', face: 'smug', to: 'kron' },
          { who: 'kron', text: 'Ich weiß. Neun Darts. Trotzdem.', face: 'grin', to: 'heinz', shot: 'close' },
          { who: 'heinz', text: 'Setz dich, Viktor. Der Erste geht auf mich. Das sind die Zinsen.', face: 'wink', clip: 'sitToast', to: 'kron', shot: 'two' }
        ),
        ...only(
          !isPeace,
          { who: 'violetta', text: 'Eine Kneipe, gerettet von lauter Amateuren! Das ist besser als jedes Theater.', face: 'cheer', clip: 'clap', shot: 'close' },
          { who: 'heinz', text: 'Und das Siegel vom Kontor hängt gleich daneben. Mit einem Dart mittendrin.', face: 'grin', to: 'violetta', shot: 'two' }
        ),
        { who: 'kalle', text: 'Und das hier ist für dich. Aus dem alten Zapfhahn gedreht. Diese Darts gibt es nur einmal.', face: 'smile', shot: 'close' },
        { who: 'heinz', text: 'Los, sag was! Eine Rede! Aber eine kurze.', face: 'grin', shot: 'two' },
        {
          ask: [
            { text: 'Letzte Runde!', flag: 'rede', then: [{ who: null, text: 'Alle gleichzeitig: „NIEMALS!“', shot: 'wide', react: { kalle: 'cheer', mia: 'cheer', heinz: 'cheer', [guest]: 'cheer', self: 'grin' } }] },
            { text: 'Auf den Pfeil. Und auf euch.', flag: 'toast', then: [{ who: 'mia', text: 'AUF UNS! Und auf das GURKENGLAS!', face: 'cheer', clip: 'good' }] }
          ]
        },
        { who: 'kalle', text: 'So. Und jetzt an die Scheibe mit euch. Der Abend ist noch jung.', face: 'smile', clip: 'toast' },
        { who: null, text: 'Das Neonschild summt. Jemand bestellt aus Spaß ein Gurkenwasser. Alle lachen. Kalle nicht.', shot: 'wide', react: { kalle: 'squint', mia: 'grin', heinz: 'grin', [guest]: 'smile', self: 'smile' } }
      ]
    };
  }
};
