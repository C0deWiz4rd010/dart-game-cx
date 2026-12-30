import type { Text } from '../../i18n/lang';
import type { taleDe } from './tale.de';
import type { ChapterId } from '../../game/tale/chapters';
import type { VenueId } from '../../game/bar/sites';
import type { FigureId } from '../../game/characters/figures';
import type { TierId } from '../../game/career/ladder';

import { careerEn } from './career.en';

const taler = (n: number): string => `${n.toLocaleString('en-GB')} Taler`;

/** Alles rund um die Geschichte. Die Gespräche selbst stehen in `tale/`. */
export const taleEn: Text<typeof taleDe> = {
  title: 'Rettet den Pfeil',
  kind: 'Geschichte',
  no: (n: number) => `Kapitel ${n + 1}`,
  chapters: {
    runde: ['Letzte Runde', 'Kalle soll den Pfeil räumen. Die Stammgäste legen zusammen.'],
    wasser: ['Fremdes Wasser', 'Im Hafen geht es um Geld und um die Ehre.'],
    zelt: ['Zeltgeflüster', 'Blasmusik, Lebkuchen und ein verdächtig gutes Angebot.'],
    heim: ['Heimspiel', 'Stadthalle. Rex steht vor einer Entscheidung.'],
    palast: ['Der Palast ruft', 'Dr. Frost trainiert dich für den ersten echten Druck.'],
    krone: ['Krone', 'Ein letztes Match gegen Viktor Kron.']
  } as Record<ChapterId, [string, string]>,
  /** Was gerade zu tun ist, je Schritt. */
  goals: {
    brief: 'Kalle hat Post bekommen',
    auswahl: 'Schlag Heinz mit den Hausdarts',
    glas: 'Ein Gurkenglas auf dem Tresen',
    spende: 'Wirf etwas ins Gurkenglas',
    dunkel: 'Mia hat eine Idee',
    kerzen: 'Schlag Mia bei Kerzenlicht',
    aufbruch: 'Kassensturz',
    moin: 'Auf in den Klabauter',
    boden: 'Schlag Jörg, nur mit Doppeln',
    post: 'Enno hat Post bekommen',
    flut: 'Spiel mit Enno um den Topf',
    kante: 'Spiel mit Enno um den Topf',
    topf: 'Was im Topf ist',
    blasmusik: 'Samstag im Festzelt',
    rabatt: 'Schlag Opa Willi trotz Altersrabatt',
    angebot: 'Tisch neun',
    samt: 'Schlag Violetta im Scheinwerferlicht',
    vorhang: 'Der Vorhang fällt',
    banner: 'Auf in die Stadthalle',
    vorkampf: 'Schlag Ronny mit den Darts von Rex',
    vertrag: 'Rex und der Vertrag',
    hauptkampf: 'Schlag Rex in seiner Halle',
    glanz: 'Schlag Rex, der jetzt richtig sauer ist',
    heimsieg: 'Ein viel zu großer Scheck',
    nerven: 'Sprechstunde bei Dr. Frost',
    puls: 'Behalt die Nerven gegen Dr. Frost',
    drahtseil: 'Der Befund',
    quali: 'Qualifikation: Schlag den Buchhalter',
    partner: 'Silber und Partner',
    beichte: 'Heinz muss etwas erzählen',
    finale: 'Finale gegen Viktor Kron',
    neundarter: 'Neun Darts',
    zuhause: 'Nach Hause in den Pfeil',
    // Stammgäste
    heinz1: 'Ein alter Fahrschein', heinz2: 'Die Generalprobe', heinzMatch: 'Spiel für Rosi gegen Heinz', heinz3: 'Konfetti am Sonntag',
    mia1: 'Es ist so still', mia2: 'Tag fünf ohne Stimme', miaMatch: 'Schlag Mia trotz Lachstrafe', mia3: 'Mia räuspert sich',
    kalle1: 'Die halbe Frikadelle', kalle2: 'Zwölf Teller', kalleMatch: 'Schlag Kalle, sonst musst du probieren', kalle3: 'Das fehlende Etwas',
    bruno1: 'Ein Blatt unter dem Hocker', bruno2: 'Reimt sich das?', brunoMatch: 'Übe mit Bruno, nur Doppel', bruno3: 'Annis Geburtstag',
    selma1: 'Glück im Reagenzglas', selma2: 'Neun genormte Kerzen', selmaMatch: 'Der Versuch: Schlag Dr. Frost', selma3: 'Das Ergebnis',
    rex1: 'Rex im Mantel', rex2: 'Freitag ohne Glitzer', rexMatch: 'Schlag Reinhold in der Stadthalle', rex3: 'Die dritte Reihe',
    lotte1: 'Fund im Münzwechsler', lotte2: 'Es stand eins zu eins', lotteMatch: 'Wirf für Lotte gegen Heinz', lotte3: 'Der vierte Titel'
  } as Record<string, string>,
  jar: {
    title: 'Gurkenglas',
    of: (n: number, all: number) => `${n.toLocaleString('en-GB')} von ${taler(all)}n`,
    give: (n: number) => `${careerEn.coins(n)} ins Glas werfen`,
    text: 'Bringt Glück, sagt Brunos Mutter. Das Geld ist dann wirklich weg.',
    short: (n: number) => `Dir fehlen noch ${careerEn.coins(n)}. Ein Match in der Kneipe hilft.`,
    thanks: 'Klimper!'
  },
  start: 'Geschichte beginnen',
  goOn: 'Weiter in der Geschichte',
  retry: 'Noch einmal versuchen',
  scene: 'Weiter',
  play: (name: string) => `Match gegen ${name}`,
  later: 'Später',
  look: { kneipe: 'Noch in der Kneipe bleiben', hafen: 'Noch im Hafen bleiben', zelt: 'Erst mal zurück in die Kneipe' } as Partial<Record<VenueId, string>>,
  lookAny: 'Noch ein bisschen bleiben',
  toBook: 'Zum Kneipenbuch',
  skip: 'Überspringen',
  tap: 'Tippen für weiter',
  you: 'Du',
  choose: 'Was sagst du?',
  again: 'Noch einmal ansehen',
  done: (n: number) => `Kapitel ${n + 1} geschafft`,
  reward: (n: number) => `${careerEn.coins(n)} für dich`,
  newSet: 'im Koffer',
  newDecor: 'im Pfeil',
  raised: (n: number) => `${taler(n)} fürs Gurkenglas`,
  corner: (name: string) => `In deiner Ecke: ${name}`,
  needs: { kneipe: '', verein: 'Geht weiter, sobald du in der Karriere im Verein bist', stadt: 'Geht weiter, sobald du in der Karriere in der Stadthalle bist' } as Record<TierId, string>,
  toCareer: 'Zur Karriere',
  end: 'Der Pfeil ist gerettet',
  endText: 'Die Geschichte ist erzählt. Schau dir deine Lieblingsszenen noch einmal an, wann du willst.',
  /** Einmal im Match darf die Ecke helfen. */
  help: {
    call: 'Ecke',
    label: (name: string) => `${name} in deiner Ecke um Ruhe bitten, einmal im Match`,
    text: (name: string) => `${name} kann dich einmal im Match beruhigen. Tipp auf das Gesicht neben der Scheibe, wenn dein Puls steigt.`,
    says: {
      heinz: ['Atme. Die Scheibe läuft dir nicht weg.', 'Schultern runter. Ein Dart nach dem anderen.'],
      mia: ['DU SCHAFFST DAS! Und jetzt ganz leise: Du schaffst das.', 'Denk an was Lustiges! An Kalles Frisur!'],
      kalle: ['Stell dir vor, es ist nur Dienstag bei uns.', 'Danach gibt es was Kaltes. Ganz in Ruhe.'],
      enno: ['Ruhige See.', 'Lass die Welle durch. Dann wirf.'],
      rex: ['Kinn hoch, Schultern breit. Die gucken alle nur zu.', 'Lächeln. Dann denkt der andere, du weißt was.'],
      selma: ['Vier Sekunden ein, sechs Sekunden aus.', 'Die Scheibe ist gleich weit weg wie immer. 2,37 Meter.'],
      violetta: ['Augen zu. Vorhang auf. Alle lieben dich.', 'Das Kribbeln ist Applaus, der noch wartet.']
    } as Partial<Record<FigureId, readonly string[]>>,
    anyone: ['Ganz ruhig. Du kannst das.', 'Tief durchatmen, dann werfen.']
  },
  failed: 'Die Szene lässt sich gerade nicht laden',
  /** Besonderheiten eines Matches: kurz für die Tafel, lang für die Karte. */
  rules: {
    only: 'Heute zählen nur Doppel',
    onlyText: 'Nur Doppel zählen. Alles andere bringt nichts, macht aber auch nichts kaputt.',
    borrowedText: (name: string) => `Du wirfst mit geliehenen Darts: ${name}.`,
    softText: 'Gespielt wird am Automaten.',
    dimText: 'Es brennen nur Kerzen. Die Scheibe ist dunkler als sonst.',
    spotText: 'Nur ein Scheinwerfer brennt. Die Scheibe ist dunkler als sonst.',
    roundText: 'Es geht um viel. Dein Puls schlägt schneller als sonst.',
    aheadText: (name: string, n: number) => `${name} startet mit ${n} Punkten Vorsprung.`,
    behindText: (n: number) => `Du startest mit ${n} Punkten Vorsprung.`
  }
};
