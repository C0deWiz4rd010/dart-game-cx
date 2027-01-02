import type { Say, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, only, palOf, says } from './pals';

// Kapitel 4: Heimspiel. Das Kontor bezahlt die Stadthalle, und Rex muss sich entscheiden.

const PALS = ['heinz', 'mia', 'kalle', 'enno', 'violetta'] as const;
const SELF = { x: -0.2, z: 2.05, heading: 0 };
const WIDE = { eye: { x: -1.15, y: 1.75, z: 0.42 }, target: { x: 0.1, y: 1.28, z: 3 } };
const TORN: Say = { who: null, text: 'Rex zerreißt den Vertrag. Es glitzert ein bisschen.', shot: 'wide', react: { rex: 'relief', ronny: 'shocked', self: 'cheer' } };

export const scenes: SceneBook = {
  banner: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'halle',
      self: SELF,
      cast: [{ who: pal, x: -1.05, z: 2.8 }, { who: 'ronny', x: 0.15, z: 3.15 }, { who: 'rex', x: 1, z: 2.65 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'Die Stadthalle. Überall hängen Banner: „Präsentiert vom Kontor Silber“. Rex schaut auf den Boden.', shot: 'wide', react: { rex: 'sad', [pal]: 'neutral', ronny: 'grin' } },
        says(pal, {
          heinz: { text: '1980 gab es hier noch einen Schinken zu gewinnen. Einen ganzen.', face: 'smile' },
          mia: { text: 'Da passt der Pfeil ja ZEHNMAL rein!', face: 'cheer' },
          kalle: { text: 'So viele Stühle. Wer wischt denn hier abends durch?', face: 'nervous' },
          enno: { text: 'Großer Hafen. Kein Wasser.', face: 'squint' },
          violetta: { text: 'Riechst du das? Bühnenstaub. Mein Lieblingsparfum.', face: 'smile' }
        }),
        ...echo(flags, {
          niemals: { who: null, text: 'In Reihe drei hält jemand ein Schild hoch: „GURKENWASSER? NIEMALS!“ Das ging schnell.', shot: 'wide', react: { self: 'grin' } },
          slogan: { who: null, text: 'Am Eingang verkauft Pia Tassen: „Rettet den Pfeil“. Die erste Kiste ist schon leer.', show: 'tasse', react: { self: 'grin' } },
          senf: { who: null, text: 'An der Kasse hängt ein Plakat mit deinem Gesicht. Und mit Senf am Kinn.', shot: 'wide', react: { self: 'shocked' } }
        }),
        { who: 'ronny', text: 'Rex redet heute mit keinem. Nicht mal mit mir. Nicht mal mit dem Spiegel!', face: 'nervous', shot: 'two' },
        { who: 'ronny', text: 'Aber ich gebe Autogramme! Ronny, der nächste Rex. Wo soll ich unterschreiben?', face: 'grin', clip: 'flex' },
        {
          ask: [
            { text: 'Gern hier auf dem Hemd.', flag: 'hemd', then: [{ who: 'ronny', text: 'Echt? Das wollte noch nie jemand. Hat … hat einer einen Stift?', face: 'shocked' }] },
            { text: 'Der nächste was?', flag: 'wer', then: [{ who: 'ronny', text: 'Der nächste Rex! Das steht sogar auf meiner Tasse!', face: 'nervous' }] },
            { text: 'Was ist mit Rex los?', flag: 'sorge', then: [{ who: 'rex', text: 'Nichts. Alles bestens. Glänzend.', face: 'sad', shot: 'close' }] }
          ]
        },
        { who: null, text: 'Du klappst deinen Dartkoffer auf. Er ist leer. Nur eine Quittung liegt darin.', show: 'quittung', shot: 'wide', react: { self: 'shocked', [pal]: 'shocked', ronny: 'shocked', rex: 'nervous' } },
        says(pal, {
          heinz: '„Zur Prüfung einbehalten. Kontor Silber.“ Die schämen sich für gar nichts.',
          mia: '„Zur Prüfung einbehalten“? Die haben deine Darts GEKLAUT! Mit QUITTUNG!',
          kalle: '„Zur Prüfung einbehalten.“ So was hätte ich mich nicht mal beim Finanzamt getraut.',
          enno: '„Zur Prüfung einbehalten.“ Piraten. Aber ohne Stil.',
          violetta: '„Zur Prüfung einbehalten“? Man stiehlt niemandem die Requisiten! Niemals!'
        }, { face: 'angry', shot: 'close' }),
        { who: 'rex', text: 'Nimm meine. Frag nicht. Und sag es keinem.', face: 'nervous', shot: 'two', react: { ronny: 'shocked', [pal]: 'shocked' } },
        { who: 'ronny', text: 'Rex? DEINE Darts? Die darf nicht mal ich anfassen!', face: 'shocked', to: 'rex' },
        { who: 'rex', text: 'Ronny. Du hast nichts gesehen.', face: 'squint', to: 'ronny' },
        { who: 'ronny', text: 'Gut, dann … Vorkampf! Erst ich, dann Rex. So steht es auf dem Plakat!', face: 'focus' }
      ]
    };
  },

  vertrag: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'halle',
      self: SELF,
      cast: [{ who: pal, x: -1.05, z: 2.8 }, { who: 'ronny', x: 1, z: 2.6 }, { who: 'rex', x: 0.15, z: 3.15 }],
      wide: WIDE,
      beats: () => [
        { who: 'rex', text: 'Sauber geworfen. An den Darts liegt es also nicht, wenn ich mal verliere.', face: 'smile', shot: 'two' },
        { who: 'rex', text: 'Das Kontor hat mir den Kronenpalast versprochen. Startplatz, Scheinwerfer, alles.', face: 'sad', shot: 'close' },
        { who: 'rex', text: 'Dafür muss ich dich heute schlagen. Und darf nie wieder in den Pfeil. Steht in Punkt 14.', face: 'sad', react: { [pal]: 'shocked', ronny: 'shocked' } },
        ...echo(flags, {
          gelesen: { who: 'rex', text: 'Du hast das Kleingedruckte gelesen, hab ich gehört. Ich hab nur meinen Namen gelesen.', face: 'nervous' },
          standhaft: { who: 'rex', text: 'Du hast einfach Nein gesagt, hab ich gehört. So was kann ich nur vor dem Spiegel.', face: 'nervous' },
          schwach: { who: 'rex', text: 'Du hättest fast selbst unterschrieben, hab ich gehört. Dann weißt du ja, wie so was geht.', face: 'nervous' }
        }),
        says(pal, {
          heinz: { text: 'Junge, du hast bei uns laufen gelernt. Zwischen den Barhockern.', face: 'sad' },
          mia: { text: 'Aber du hast doch bei uns ANGEFANGEN!', face: 'sad' },
          kalle: { text: 'Dein Foto hängt noch über der Kasse. Das mit der Zahnspange.', face: 'sad' },
          enno: { text: 'Schlechter Kurs, Rex.', face: 'neutral' },
          violetta: { text: 'Punkt 14. Mein Lieber, den kenne ich. Auswendig.', face: 'sad' }
        }, { to: 'rex' }),
        { who: 'rex', text: 'Ich weiß! Glaubst du, ich schlafe noch?', face: 'angry', clip: 'rub', to: pal },
        {
          ask: [
            { text: 'Zerreiß das Ding. Du gehörst zu uns.', flag: 'rexfreund', then: [{ who: 'rex', text: 'Sag das noch mal.', face: 'shocked' }, { who: 'self', text: 'Du gehörst zu uns, Rex.', face: 'smile' }, TORN] },
            { text: 'Nimm den Platz. Den hast du dir verdient.', flag: 'rexfreund', then: [{ who: 'rex', text: 'Du … meinst das ernst?', face: 'shocked' }, { who: 'rex', text: 'Weißt du was? In den Palast komm ich auch ohne Unterschrift.', face: 'grin' }, TORN] },
            { text: 'Du lässt dich kaufen?', flag: 'rexfeind', then: [{ who: 'rex', text: 'Das nimmst du zurück. An der Scheibe.', face: 'angry', clip: 'bust' }, { who: 'ronny', text: 'Oh. Oh nein. Jetzt wirft er RICHTIG gut.', face: 'nervous', to: 'rex' }] }
          ]
        },
        { who: 'rex', text: 'Und geschenkt kriegst du nichts. Die Leute haben Eintritt bezahlt!', face: 'grin', clip: 'flex', shot: 'two' }
      ]
    };
  },

  heimsieg: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    const isFoe = flags.has('rexfeind');
    return {
      site: 'halle',
      self: SELF,
      cast: [{ who: pal, x: -1.05, z: 2.8 }, { who: 'ronny', x: 1, z: 2.6 }, { who: 'rex', x: 0.15, z: 3.15 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'Die Halle tobt. Irgendwo kracht ein Banner von der Decke.', shot: 'wide', sound: 'applause', react: { [pal]: 'cheer', ronny: 'shocked', self: 'cheer' } },
        isFoe
          ? { who: 'rex', text: 'Verdient. Und das vorhin … da war was dran. Den Vertrag hab ich in den Müll geworfen.', face: 'sad', shot: 'two' }
          : { who: 'rex', text: 'Geschlagen! In MEINER Halle! Vor MEINEN Fans! Das war großartig!', face: 'cheer', clip: 'clap', shot: 'two' },
        ...(flags.has('hemd')
          ? [{ who: 'ronny' as const, text: 'Ich hab jetzt einen Stift! Drei sogar! Wo war noch mal dein Hemd?', face: 'cheer' as const, clip: 'wave' as const }]
          : flags.has('wer')
            ? [{ who: 'ronny' as const, text: 'Vergiss den nächsten Rex. Ich bin jetzt der erste Ronny! Die Tasse ist schon bestellt.', face: 'cheer' as const }]
            : [{ who: 'ronny' as const, text: 'Ich bin jetzt Fan von euch beiden. Ich brauch eine größere Tasse.', face: 'relief' as const }]),
        ...echo(flags, { sorge: { who: 'rex', text: 'Außer dir hat heute keiner gefragt, was mit mir los ist. Das vergess ich nicht.', face: 'smile', shot: 'close' } }),
        { who: null, text: 'Eintausendfünfhundert Taler Preisgeld, überreicht auf einem viel zu großen Scheck.', show: 'scheck', shot: 'wide', sound: 'coin', react: { [pal]: 'cheer', ronny: 'grin', rex: 'smile' } },
        says(pal, { heinz: 'Passt der denn ins Gurkenglas? Wir müssen ihn falten.', mia: 'Darf ich den Scheck TRAGEN? Darf ich darauf SURFEN?', kalle: 'Den häng ich ins Fenster. Als Vorhang.', enno: 'Gutes Segel.', violetta: 'Endlich ein Requisit in meiner Größe.' }, { face: 'smile' }),
        { who: 'rex', text: 'Mein Platz im Palast ist jetzt frei. Die Qualifikation ist am Freitag. Du gehst da hin.', face: 'focus', shot: 'close' },
        { who: 'rex', text: 'Und vorher gehst du zu Dr. Frost. Im Palast hat schon mancher seinen eigenen Namen vergessen.', face: 'neutral' },
        ...only(
          !isFoe,
          { who: 'rex', text: 'Und falls du jemanden brauchst, der sich mit großen Bühnen auskennt …', face: 'wink' },
          {
            ask: [
              { text: 'Rex, komm in meine Ecke.', corner: 'rex', then: [{ who: 'rex', text: 'In der Ecke? Ich? Ohne Scheinwerfer? … Gut. Für dich.', face: 'grin' }, says(pal, { heinz: 'Dann nehm ich den Platz mit der Lehne.', mia: 'Dann mach ich die Welle! Ganz allein!', kalle: 'Ich kann eh nicht hinsehen, wenn es knapp wird.', enno: 'Jo. Passt.', violetta: 'Ich überlasse dir die Bühne, mein Lieber. Heute.' }, { face: 'smile' })] },
              { text: `${NAMES[pal]} bleibt in meiner Ecke.`, corner: pal, then: [says(pal, { heinz: 'Ich hab mir schon ein Sitzkissen gekauft.', mia: 'JA! Rex darf neben mir sitzen!', kalle: 'Im Palast. Ich. Ich muss die Jacke bügeln.', enno: 'Jo.', violetta: 'Der Palast! Ich nehme drei Hüte mit.' }, { face: 'cheer' }), { who: 'rex', text: 'Auch gut. Von der Tribüne sieht man mich sowieso besser.', face: 'smug' }] }
            ]
          }
        ),
        { who: null, text: 'Auf dem Weg nach draußen liegt dein Dartkoffer wieder da. Geprüft und für gut befunden.', shot: 'wide', react: { self: 'squint' } }
      ]
    };
  }
};
