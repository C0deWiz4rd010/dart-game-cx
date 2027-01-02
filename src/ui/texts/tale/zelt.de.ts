import type { SceneBook } from '../../../game/tale/script';
import { NAMES, palOf, says } from './pals';

// Kapitel 3: Zeltgeflüster. Violetta bringt ein Angebot, der Buchhalter das Kleingedruckte.

const PALS = ['heinz', 'mia', 'kalle', 'enno'] as const;
const SELF = { x: 0, z: 2.15, heading: 0 };
const WIDE = { eye: { x: -0.95, y: 1.72, z: 0.45 }, target: { x: 0.15, y: 1.3, z: 3.4 } };

export const scenes: SceneBook = {
  blasmusik: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'zelt',
      self: SELF,
      cast: [{ who: pal, x: -0.86, z: 3 }, { who: 'willi', x: 0.72, z: 3.2 }, { who: 'pia', x: -0.05, z: 3.55 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'Das Festzelt. Vierhundert Leute, eine Blaskapelle und der Geruch von gebrannten Mandeln.', shot: 'wide', react: { [pal]: 'cheer', self: 'smile' } },
        { who: 'pia', text: 'Und wir sind live! Das ist der Pfeil vom Pfeil! Der Chat will wissen: Gurkenwasser, ja oder nein?', face: 'cheer', clip: 'wave', shot: 'two' },
        {
          ask: [
            { text: 'Niemals.', flag: 'niemals', then: [{ who: 'pia', text: 'Zack, neunhundert Herzchen! Und ein trauriger Gurkenbauer.', face: 'grin' }] },
            { text: 'Rettet den Pfeil!', flag: 'slogan', then: [{ who: 'pia', text: 'Das ist ein Slogan. Das ist ein SLOGAN! Das kommt auf Tassen!', face: 'cheer', clip: 'clap' }] },
            { text: 'Ist das Ding etwa an?', flag: 'senf', then: [{ who: 'pia', text: 'Seit einer Stunde. Du hast da übrigens Senf am Kinn.', face: 'wink', react: { self: 'shocked' } }] }
          ]
        },
        says(pal, {
          heinz: { text: 'Hier hab ich 1971 getanzt. Der Boden klebt immer noch.', face: 'smile' },
          mia: { text: 'Die haben hier Lebkuchenherzen, die sind GRÖSSER ALS ICH!', face: 'cheer' },
          kalle: { text: 'Neun Taler die Maß. Und mir sagen sie, ich sei teuer.', face: 'squint' },
          enno: { text: 'Laut hier. Und nichts schwankt. Unheimlich.', face: 'nervous' }
        }),
        { who: 'willi', text: 'Tisch neun sucht ihr? Da sitzt einer im grauen Anzug. Trinkt WASSER. Im Festzelt!', face: 'shocked', shot: 'close' },
        { who: 'willi', text: 'Aber erst wird gespielt. Mein Tisch, mein Topf. Und ich bin vierundachtzig, ich fang weiter vorn an.', face: 'smile' },
        says(pal, { heinz: 'Weiter vorn? Willi, das hast du schon mit siebzig gesagt.', mia: 'Weiter vorn? Geht das denn?', kalle: 'Weiter vorn? Steht das irgendwo?', enno: 'Weiter vorn.' }, { face: 'squint', to: 'willi' }),
        { who: 'willi', text: 'Hundert Punkte Altersrabatt. Steht so in der Zeltordnung. Die hab ich geschrieben.', face: 'wink', to: pal, react: { pia: 'grin' } }
      ]
    };
  },

  angebot: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'zelt',
      self: SELF,
      cast: [{ who: pal, x: -0.86, z: 3 }, { who: 'violetta', x: 0.1, z: 3.5 }, { who: 'buchhalter', x: 0.85, z: 3.1 }],
      wide: WIDE,
      dark: true,
      beats: () => [
        { who: null, text: 'Das Licht geht aus. Ein Scheinwerfer sucht, zögert und findet Samt.', shot: 'wide' },
        { who: 'violetta', text: 'Mein Schatz! Endlich ein Gesicht, das man auch in Reihe zwanzig noch erkennt.', face: 'smile', clip: 'bow', shot: 'two' },
        { who: 'violetta', text: 'Ich bringe ein Angebot. Achttausend Taler, eine Tournee, dein Name in Lampen.', face: 'cheer', shot: 'close', react: { [pal]: 'shocked', self: 'shocked' }, dark: false },
        says(pal, { heinz: 'Achttausend. Dann wäre der Pfeil fast gerettet.', mia: 'ACHT? TAUSEND? Sag das noch mal!', kalle: 'Das … Das ist fast alles, was uns noch fehlt.', enno: 'Viel Wind auf einmal.' }, { face: 'shocked' }),
        { who: 'violetta', text: 'Eine Kleinigkeit nur: Unterschreiben müsstest du noch heute. Die Herren haben es eilig.', face: 'nervous' },
        { who: 'buchhalter', text: 'Guten Abend. Kontor Silber und Partner, Abteilung für Vermeidung von Überraschungen. Bitte hier, hier und hier.', face: 'neutral', shot: 'close' },
        {
          ask: [
            {
              text: 'Erst lese ich das Kleingedruckte.',
              flag: 'gelesen',
              then: [
                { who: 'buchhalter', text: 'Das hat in elf Jahren noch niemand getan.', face: 'shocked' },
                { who: null, text: 'Punkt 14, sehr klein: „Der Unterzeichner wirft nie wieder für eine Kneipe.“', show: 'vertrag', shot: 'two', react: { [pal]: 'angry', violetta: 'shocked', self: 'angry' } }
              ]
            },
            {
              text: 'Nein. Den Pfeil gibt es nicht zu kaufen.',
              flag: 'standhaft',
              then: [
                { who: 'buchhalter', text: 'Eine Abweichung. Ich notiere: Nein. Obwohl Punkt 14 so schön formuliert war.', face: 'nervous' },
                { who: null, text: 'Punkt 14, sehr klein: „Der Unterzeichner wirft nie wieder für eine Kneipe.“', show: 'vertrag', shot: 'two', react: { [pal]: 'angry', violetta: 'shocked', self: 'angry' } }
              ]
            },
            {
              text: 'Achttausend? Wo unterschreibe ich?',
              flag: 'schwach',
              then: [
                says(pal, { heinz: 'Halt. Erst lesen, dann schreiben. Gib mal meine Brille.', mia: 'STOPP! Da unten steht noch was! Ganz winzig!', kalle: 'Moment! Kleingedrucktes kenn ich inzwischen.', enno: 'Stopp. Riff voraus.' }, { face: 'shocked' }),
                { who: null, text: 'Punkt 14, sehr klein: „Der Unterzeichner wirft nie wieder für eine Kneipe.“', show: 'vertrag', shot: 'two', react: { [pal]: 'angry', violetta: 'shocked', self: 'shocked' } },
                { who: 'self', text: 'Das war knapp.', face: 'relief' }
              ]
            }
          ]
        },
        { who: 'violetta', text: 'Punkt 14? Davon hat mir niemand etwas gesagt.', face: 'sad', to: 'buchhalter', shot: 'two' },
        { who: 'buchhalter', text: 'Sie haben nicht gefragt, Frau Samt. Das steht in Punkt 15.', face: 'neutral', to: 'violetta' },
        { who: 'violetta', text: 'Ich bin Künstlerin und kein Lockvogel!', face: 'angry', clip: 'bust', to: 'buchhalter', react: { buchhalter: 'nervous' } },
        { who: 'violetta', text: 'Hör zu, mein Schatz. Wir machen das auf meine Art: du, ich und ein einziger Scheinwerfer.', face: 'smile' },
        { who: 'violetta', text: 'Und wenn du gewinnst, geht die ganze Abendkasse an den Pfeil.', face: 'wink', react: { [pal]: 'cheer' } },
        { who: 'buchhalter', text: 'Das ist in keiner Tabelle vorgesehen.', face: 'nervous', clip: 'shake', to: 'violetta' }
      ]
    };
  },

  vorhang: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'zelt',
      self: SELF,
      cast: [{ who: pal, x: -0.86, z: 3 }, { who: 'violetta', x: 0.1, z: 3.5 }, { who: 'buchhalter', x: 0.85, z: 3.1 }],
      wide: WIDE,
      beats: () => [
        { who: 'violetta', text: 'Sie stehen auf den Bänken! Und zwar deinetwegen. Das ist mir noch nie passiert. Herrlich!', face: 'cheer', clip: 'clap', shot: 'two', sound: 'applause' },
        { who: null, text: 'Eintausendsiebenhundert Taler Abendkasse. Und drei Brezeln, die niemand bestellt hat.', shot: 'wide', sound: 'coin', react: { [pal]: 'cheer', self: 'cheer', buchhalter: 'squint' } },
        { who: 'buchhalter', text: 'Ich habe das nachgerechnet. Sie dürften gar nicht gewinnen. Und trotzdem tun Sie es.', face: 'squint', shot: 'close' },
        {
          ask: [
            { text: 'Rechnen Sie doch mal für uns.', flag: 'rechner', then: [{ who: 'buchhalter', text: 'Das wäre … ungewöhnlich.', face: 'shocked' }, { who: 'buchhalter', text: 'Ich nehme die Frage mit. In die Mittagspause.', face: 'nervous' }] },
            { text: 'Grüßen Sie das Kontor von uns.', flag: 'gruss', then: [{ who: 'buchhalter', text: 'Das Kontor grüßt nicht zurück. Hausordnung, Paragraf drei.', face: 'neutral' }] }
          ]
        },
        { who: 'buchhalter', text: 'Eine letzte Frage fürs Formular: Hängt bei Ihnen noch die alte Scheibe? Die von vor 1995?', face: 'focus', shot: 'close' },
        { who: 'self', text: 'Ja. Warum?', face: 'squint', to: 'buchhalter', shot: 'two' },
        { who: 'buchhalter', text: 'Das Feld muss ausgefüllt werden. Mehr weiß das Feld auch nicht.', face: 'neutral' },
        { who: 'buchhalter', text: 'Ein Hinweis, völlig unverbindlich: Das Kontor bezahlt neuerdings die Stadthalle. Und einen gewissen Rex.', face: 'smug' },
        says(pal, { heinz: 'Rex? Dem hab ich das Schuhebinden beigebracht.', mia: 'REX? Unser Rex? Mit den HAAREN?', kalle: 'Rex? Der hat bei mir noch einen Deckel offen.', enno: 'Rex. Hm. Glitzert zu viel.' }, { face: 'shocked', to: 'buchhalter' }),
        { who: 'violetta', text: 'Und falls dir in der Halle die Knie zittern: Lampenfieber ist mein Fachgebiet. Soll ich in deine Ecke?', face: 'wink' },
        {
          ask: [
            { text: 'Violetta, das wäre mir eine Ehre.', corner: 'violetta', then: [{ who: 'violetta', text: 'Ich bringe eigenes Licht mit.', face: 'cheer', clip: 'bow' }, says(pal, { heinz: 'Und ich bring das Kissen für die harten Stühle.', mia: 'Und ich bring die Tröte!', kalle: 'Und ich bring Schnittchen.', enno: 'Gut. Ich muss eh aufs Dach.' }, { face: 'smile' })] },
            { text: `Danke, aber ${NAMES[pal]} kennt meine Knie.`, corner: pal, then: [says(pal, { heinz: 'Seit Jahren. Schöne Knie.', mia: 'ICH KENNE DIE KNIE!', kalle: 'Vor allem vom Bodenwischen.', enno: 'Jo.' }, { face: 'smile' }), { who: 'violetta', text: 'Treue! Wie altmodisch. Ich bin gerührt.', face: 'smile' }] }
          ]
        },
        { who: null, text: 'Die Kapelle spielt einen Tusch. Ein bisschen schief, aber nur für euch.', shot: 'wide', sound: 'tusch', react: { [pal]: 'cheer', violetta: 'cheer', self: 'cheer', buchhalter: 'smile' } }
      ]
    };
  }
};
