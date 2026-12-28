import type { ChapterId } from '../../game/tale/chapters';
import type { TierId } from '../../game/career/ladder';

import { careerDe } from './career.de';

const taler = (n: number): string => `${n.toLocaleString('de-DE')} Taler`;

/** Alles rund um die Geschichte. Die Gespräche selbst stehen in `tale/`. */
export const taleDe = {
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
    aufbruch: 'Kassensturz'
  } as Record<string, string>,
  jar: {
    title: 'Gurkenglas',
    of: (n: number, all: number) => `${n.toLocaleString('de-DE')} von ${taler(all)}n`,
    give: (n: number) => `${careerDe.coins(n)} ins Glas werfen`,
    text: 'Bringt Glück, sagt Brunos Mutter. Das Geld ist dann wirklich weg.',
    short: (n: number) => `Dir fehlen noch ${careerDe.coins(n)}. Ein Match in der Kneipe hilft.`,
    thanks: 'Klimper!'
  },
  start: 'Geschichte beginnen',
  goOn: 'Weiter in der Geschichte',
  retry: 'Noch einmal versuchen',
  scene: 'Weiter',
  play: (name: string) => `Match gegen ${name}`,
  later: 'Später',
  look: 'Noch in der Kneipe bleiben',
  toBook: 'Zum Kneipenbuch',
  skip: 'Überspringen',
  tap: 'Tippen für weiter',
  you: 'Du',
  choose: 'Was sagst du?',
  again: 'Noch einmal ansehen',
  done: (n: number) => `Kapitel ${n + 1} geschafft`,
  reward: (n: number) => `${careerDe.coins(n)} für dich`,
  raised: (n: number) => `${taler(n)} fürs Gurkenglas`,
  corner: (name: string) => `In deiner Ecke: ${name}`,
  needs: { kneipe: '', verein: 'Geht weiter, sobald du in der Karriere im Verein bist', stadt: 'Geht weiter, sobald du in der Karriere in der Stadthalle bist' } as Record<TierId, string>,
  toCareer: 'Zur Karriere',
  end: 'Fortsetzung folgt',
  endText: 'Bis hierher ist die Geschichte erzählt. Das nächste Kapitel kommt.',
  failed: 'Die Szene lässt sich gerade nicht laden',
  /** Besonderheiten eines Matches: kurz für die Tafel, lang für die Karte. */
  rules: {
    only: 'Heute zählen nur Doppel',
    onlyText: 'Nur Doppel zählen. Alles andere bringt nichts, macht aber auch nichts kaputt.',
    borrowedText: (name: string) => `Du wirfst mit geliehenen Darts: ${name}.`,
    dimText: 'Es brennen nur Kerzen. Die Scheibe ist dunkler als sonst.',
    aheadText: (name: string, n: number) => `${name} startet mit ${n} Punkten Vorsprung.`,
    behindText: (n: number) => `Du startest mit ${n} Punkten Vorsprung.`
  }
};
