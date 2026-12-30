import type { Text } from '../../i18n/lang';
import type { planDe } from './plan.de';
import type { PlaceId } from '../../game/bar/places';
import type { TownId } from '../../game/bar/roomPlan';
import { tentEn } from './tent.en';

const places: Record<PlaceId, string> = {
  scheibe: 'Hier wird geworfen: einwerfen, frei spielen oder zum Match.',
  pokale: 'Kalles Regal für das, was du gewinnst.',
  orden: 'Deine Orden, ordentlich an die Wand genagelt.',
  tafel: 'Deine Zahlen, mit Kreide geschrieben.',
  koffer: 'Pfeile auswählen, umbauen und bemalen.',
  vitrine: 'Darts, Teile, Kleidung und Krimskrams für Münzen.',
  fenster: 'Mal schauen, was draußen los ist.',
  spiegel: 'Frisur, Kleidung und dein Spielerbogen.',
  musikbox: 'Musik an, Musik aus.',
  tuer: 'Raus auf die Straße, rüber in die Stadt.',
  turnierplan: 'Wer gegen wen, und wer schon draußen ist.',
  pokal: 'Glänzt. Wer das Finale gewinnt, nimmt ihn mit.',
  publikum: 'Die warten nur darauf, dass du winkst.',
  ausgang: 'Raus auf die Straße, rüber in die Stadt.',
  strikeomat: 'Lottes E-Dart, mit Lämpchen und Lärm.',
  gewinne: 'Plüsch, Pokale und Lottes strenger Blick.',
  training: 'Übungen für Auge, Ruhe und Arm.',
  laufsteg: 'Der Weg, den alle Großen gegangen sind.',
  bestenliste: 'Wer hier oben steht, hat zu viel Kleingeld.',
  steuerrad: 'Von einem echten Kutter. Dreht sich noch.',
  nebelhorn: 'Laut. Sehr laut.',
  fernrohr: 'Zeigt den ganzen Hafen, wenn es nicht regnet. Also selten.',
  klabauter: 'Der gute Geist des Hauses, mit roter Nase.',
  plane: 'Brummt, glimmt und geht dich nichts an. Sagt Lotte.',
  getraenke: 'Acht Sorten, eiskalt. Klemmt manchmal.',
  wechsler: 'Macht aus Münzen Spielmarken.',
  ping: 'Der runde Tisch: gegen fünf Geister oder zu zweit.',
  rennen: 'Rennsitz: durch Stadt, Hafen und Berge gegen die Uhr.',
  hockey: 'Lufthockey gegen alle aus der Runde oder zu zweit an einem Gerät.',
  greifer: 'Zwölf Plüschtiere warten auf eine ruhige Hand.',
  flipper: 'Flipper mit Rampe, Mondbasis und einem frechen Kometen.',
  weltraum: 'Gelandete Raumkapsel. Drinnen warten Aliens.',
  keksklau: 'Eine Maus, ein Sack und sehr viele Kekse.',
  faust: 'Sechs Gegner, ein Gürtel, keine Ausreden.',
  block: 'Steine stapeln, Reihen räumen, Dart werfen.',
  presse: 'Was die Zeitung über dich schreibt.',
  sicherung: 'Heute Abend ist es verdächtig dunkel hier.',
  torte: 'Heute wird gefeiert. Finger weg von der Glasur.',
  quiztafel: 'Eine Frage, drei Antworten, ein paar Münzen.',
  fernseher: 'Heute live aus dem Kronenpalast.'
};

/** Name und ein Satz zu jedem Haus. */
const town: Record<TownId, readonly [string, string]> = {
  kneipe: ['Zum Pfeil', 'Deine Stammkneipe. Kalle hat schon eingeschenkt.'],
  spielhalle: ['Strike Zone', 'Neon, Münzen und Lotte. E-Dart bis die Lampen glühen.'],
  halle: ['Stadthalle', 'Hier wird um die Stadtmeisterschaft gespielt.'],
  palast: ['Kronenpalast', 'Die größte Bühne von allen, unter einer Kuppel aus Glas.'],
  hafen: ['Zum Klabauter', 'Eine schiefe Hütte am Steg. Es riecht bis hierher nach Teer.'],
  zelt: ['Festzelt', 'Blasmusik, Lebkuchen und ein Publikum, das nie die Klappe hält.']
};

export const planEn: Text<typeof planDe> = {
  text: 'Tipp an, wohin du willst',
  pages: { raum: 'Hier', stadt: 'Stadt' },
  pick: 'Tipp auf eine Nadel oder ein Gesicht.',
  waiting: 'Hier wartet etwas auf dich',
  go: 'Hingehen',
  jump: 'Gleich dort sein',
  you: 'Du',
  here: 'Du bist hier',
  back: 'Raum zeigen',
  pickTown: 'Tipp auf ein Haus.',
  places,
  night: 'Lottes Eigenbau. Vier Spiele fürs Dunkle, Flix passt auf.',
  town,
  /** Warum es dort noch nicht hingeht. */
  locked: { halle: 'Offen, sobald du in der Karriere die Stadtmeisterschaft erreichst.', palast: 'Hier kommt nur rein, wer eingeladen ist. Gewinn erst die Stadtmeisterschaft.', hafen: 'Den Weg über die Stege zeigen dir erst die Leute aus dem Verein. Gewinn dich dorthin.', zelt: tentEn.locked },
  map: (name: string) => `Lageplan: ${name}`,
  townMap: 'Stadtplan'
} as const;
