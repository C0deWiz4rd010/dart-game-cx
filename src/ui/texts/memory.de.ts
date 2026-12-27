import { albumOf, recordOf } from '../../game/album/rivals';
import { memoryOf, type Memory } from '../../game/bar/memory';
import type { SaveV2 } from '../../game/save/schema';
import { quips } from './quips.de';

/** Was die Leute über das letzte Match sagen. `{n}` ist die eigene stärkste Aufnahme, `{v}` die Zahl der Niederlagen in Folge, ab drei. */
export const memories: Record<string, Record<Memory, readonly string[]>> = {
  heinz: {
    first: ['Neues Gesicht. Heinz. Ich sitz hier immer.', 'Tag auch. Der Hocker neben mir ist frei.'],
    beaten: ['Vorhin hast du mich drangekriegt. War sauber.', 'Ich hab den Block noch mal nachgerechnet. Stimmt leider.'],
    won: ['Mach dir nichts draus. Ich hab fünfzig Jahre Vorsprung.', 'Das Bier danach schmeckt trotzdem, oder?'],
    slump: ['Das sind {v} Siege am Stück für mich. Wirf mal langsamer, das hilft.', 'Soll ich dir was verraten? Ich ziele gar nicht auf die 20.'],
    big: ['Die {n} vorhin. Da hab ich die Brille abgesetzt.', '{n} in einer Aufnahme. Das schreib ich meinem Bruder.'],
    cup: ['Der Pokal steht gut da oben. Hat lang gedauert, bis da wieder einer stand.', 'Stadtmeister. Und ich kenn dich persönlich.'],
    crown: ['Fünfzig Jahre sitz ich hier. Eine Krone war nie dabei.', 'Ich hab das Finale im Radio gehört. Ganz leise mitgezittert.']
  },
  mia: {
    first: ['Hey, dich kenn ich noch nicht! Kannst du werfen?', 'Oh, jemand Neues! Ich bin Mia!'],
    beaten: ['Okay, okay, du hast gewonnen. Aber knapp! Oder?', 'Ich hab die ganze Zeit an deinen letzten Pfeil gedacht!'],
    won: ['Ich hab gewonnen, ich hab gewonnen! Sorry. Musste raus.', 'Komm, noch mal! Ich bin gerade so gut drauf!'],
    slump: ['Schon {v} Mal hintereinander! Soll ich mit links werfen?', 'Kopf hoch! Lotte trainiert dich bestimmt, wenn du fragst.'],
    big: ['Eine {n}! Ich hab geschrien! Hast du das gehört?', 'Zeig noch mal, wie das mit der {n} ging!'],
    cup: ['STADTMEISTER! Ich hab allen erzählt, dass ich dich kenne!', 'Darf ich den Pokal mal halten? Nur kurz!'],
    crown: ['DIE KRONE! Ich hab das ganze Viertel wach geschrien!', 'Trägst du die jetzt immer? Also ich würd das!']
  },
  kalle: {
    first: ['Willkommen im „Zum Pfeil“. Was darf’s sein?', 'Setz dich, wirf was. In der Reihenfolge.'],
    beaten: ['Im eigenen Laden geschlagen. Das kommt nicht an die Tafel.', 'Na, wer kommt denn da? Der Schrecken des Wirts!'],
    won: ['Hausrecht, sag ich doch. Kopf hoch, Glas voll.', 'Der Zapfhahn hat dich abgelenkt, stimmt’s?'],
    slump: ['Schon {v} Mal verloren? Dann spendier ich dir wenigstens die Erdnüsse.', 'Wechsel mal die Pfeile. Im Koffer liegen noch andere.'],
    big: ['Deine {n} hängt mir noch im Ohr. So klingt Holz, das staunt.', '{n} auf einen Schlag! Da ist mir fast das Glas gefallen.'],
    cup: ['Der Stadtmeister trinkt bei mir! Das hänge ich ins Fenster.', 'Ich hab extra das Regal abgestaubt. Für deinen Pokal.'],
    crown: ['Die Krone. In meinem Laden. Moment, ich hab was im Auge.', 'Dein Pokal ist größer als mein Zapfhahn. Ich gönn’s dir.']
  },
  bruno: {
    first: ['HA! Frische Kundschaft! Bruno, Schmied!', 'Zeig mal den Arm. Ja, das wird was!'],
    beaten: ['Du hast mich GEPLÄTTET! Wie ein Hufeisen!', 'Gut gekämpft! Mein Doppel schmollt noch.'],
    won: ['Heute hat der Amboss gehalten! Beim nächsten Mal du!', 'HA! Das war ein Feuerwerk! Noch eins?'],
    slump: ['Schon {v} Mal auf den Amboss! Aber du stehst wieder auf. So muss das!', 'Eisen wird auch erst nach vielen Schlägen gut!'],
    big: ['Deine {n}! Die Wand hat GEWACKELT!', '{n}! So hat hier lange keiner zugeschlagen!'],
    cup: ['STADTMEISTER! Lass dich drücken! Vorsicht, Rippen!', 'Den Pokal hätt ich nicht besser schmieden können!'],
    crown: ['DEN KRON GESCHLAGEN! Ich hab den Hammer fallen lassen!', 'So eine Krone schmiedet man nur einmal! KOMM HER!']
  },
  selma: {
    first: ['Guten Abend. Frost. Ich führe Buch.', 'Zu Ihnen liegen mir noch keine Daten vor.'],
    beaten: ['Ich habe Ihre Partie ausgewertet. Sie waren besser. Vorläufig.', 'Meine Prognose lag daneben. Das kommt selten vor.'],
    won: ['Ihr Schnitt gibt Anlass zur Hoffnung. Mehr noch nicht.', 'Das Ergebnis war absehbar. Ihre Fortschritte sind es auch.'],
    slump: ['Ihre letzten {v} Partien gegen mich: verloren. Die Stichprobe ist noch klein.', 'Empfehlung: das Training bei Lotte. Die Zahlen sprechen dafür.'],
    big: ['Ihre {n} habe ich rot markiert. Das tue ich sonst nie.', 'Eine {n}. Wahrscheinlichkeit gering, Eindruck erheblich.'],
    cup: ['Stadtmeister. Ich habe den Aktenordner umbenannt.', 'Meinen Glückwunsch. Statistisch gesehen: verdient.'],
    crown: ['Kronenmeister. Dafür habe ich keine Spalte vorgesehen.', 'Ich gebe zu: Das lag außerhalb meines Modells.']
  },
  rex: {
    first: ['Ja, ich bin es wirklich. Rex.', 'Du erkennst mich nicht? Interessant.'],
    beaten: ['Reden wir nicht darüber. Oder doch. Nein.', 'Mein Berater nennt es einen „kreativen Abend“.'],
    won: ['Ich war gut, oder? Du durftest dabei sein.', 'Nimm’s sportlich. Gegen mich verliert man mit Stil.'],
    slump: ['Meine letzten {v} Siege gingen alle gegen dich. Langsam wird es ein Programm.', 'Du verlierst inzwischen richtig elegant.'],
    big: ['Die {n} war hübsch. Wer hat dir das Licht gemacht?', '{n}? Das ist eigentlich meine Zahl.'],
    cup: ['Der Pokal steht dir. Fast so gut wie mir.', 'Stadtmeister, hm? Ich gebe dir ein Autogramm.'],
    crown: ['Die Krone. Ich hätte sie ja auch gewollt. Glückwunsch.', 'Im Palast hast du mir gefallen. Fast wie ich früher.']
  },
  lotte: {
    first: ['Neu in der Halle? Lotte. Mir gehören die Lichter hier.', 'Erstes Mal am Automaten? Der beißt nicht.'],
    beaten: ['Du hast mich geschlagen. Endlich mal wieder jemand.', 'Sauber gespielt vorhin. Das hast du geübt, das seh ich.'],
    won: ['Die alte Dame kann’s noch. Beim nächsten Mal zeig ich dir, wie.', 'Du warst nah dran. Deine Schulter war zu fest.'],
    slump: ['Schon {v} Mal verloren? Ab in die Trainingsecke. Komm, ich zeig dir was.', 'Das kriegen wir hin. Übung für Übung.'],
    big: ['Deine {n} hab ich am Lampenrattern erkannt.', '{n}! Genau dafür hab ich den Laden aufgemacht.'],
    cup: ['Stadtmeister! 1994 stand ich da oben. Schön, oder?', 'Ich wusste es. Seit deinem ersten Wurf hier.'],
    crown: ['Die Krone hab ich nie geholt. Du schon. Ich bin so stolz.', 'Der ganze Laden hat geblinkt, als dein letzter Pfeil saß!']
  }
};

const lines = (memory: Memory, id: string): readonly string[] => memories[id]?.[memory] ?? (memory === 'beaten' ? quips[id]?.lose : memory === 'won' ? quips[id]?.win : undefined) ?? [];

const pick = (list: readonly string[], random: () => number): string | null => list[Math.floor(random() * list.length)] ?? null;

type Known = Pick<SaveV2, 'album' | 'career' | 'errands'>;

const COUNTS = ['drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const inWords = (n: number): string => COUNTS[n - 3] ?? String(n);

/** Ein Satz zum letzten Match oder zur ersten Begegnung, `null`, wenn es dazu nichts zu sagen gibt. */
export const remember = (save: Known, id: string, random: () => number = Math.random): string | null => {
  const memory = memoryOf(save, id);
  return memory && (pick(lines(memory, id), random)?.replace('{n}', String(albumOf(save).last?.big ?? 0)).replace('{v}', inWords(recordOf(save, id).slump ?? 0)) ?? null);
};

let told = '';
let heard = new Set<string>();
let greeted = new Set<string>();
/** Mit einem anderen Spielstand kennt einen niemand mehr. */
export const forgetTalks = (): void => {
  [told, heard, greeted] = ['', new Set(), new Set()];
};

/** Jeder sagt seinen Satz nur einmal, ob auf der Karte oder im Vorbeigehen. */
export const news = (save: Known, id: string, random: () => number = Math.random): string | null => {
  const { album } = save;
  const now = JSON.stringify([album?.last, album?.last && album.rivals[album.last.id]?.met]);
  if (now !== told) [told, heard] = [now, new Set()];
  const said = memoryOf(save, id) === 'first' ? greeted : heard;
  if (said.has(id)) return null;
  said.add(id);
  return remember(save, id, random);
};

/** Dasselbe, sonst der übliche Gruß. */
export const remark = (save: Known, id: string, random: () => number = Math.random): string | null => news(save, id, random) ?? pick(quips[id]?.greet ?? [], random);

/** Kleine Bilanz unter dem Namen, leer vor dem ersten Ergebnis. */
export const tally = (save: Known, id: string): string => {
  const { won, lost } = recordOf(save, id);
  if (won + lost === 0) return '';
  return won === lost ? `${won} zu ${lost}, ausgeglichen` : won > lost ? `${won} zu ${lost} für dich` : `${won} zu ${lost}, du liegst hinten`;
};
