import type { Text } from '../../i18n/lang';
import type { sidesDe } from './sides.de';
import type { SideId } from '../../game/tale/sides';
import { careerEn } from './career.en';

/** Die kleinen Geschichten der Stammgäste. Was sie sagen, steht in `tale/stammgaeste.ts`. */
export const sidesEn: Text<typeof sidesDe> = {
  title: 'Geschichten der Stammgäste',
  about: 'Wer dich kennt, erzählt dir mehr. Schlag jemanden, hilf mit einem Auftrag und hör zu.',
  kind: (name: string) => `Geschichte von ${name}`,
  list: {
    heinz: ['Endhaltestelle', 'Goldene Hochzeit, und Heinz will nur eins: ordentlich verlieren.'],
    mia: ['Funkstille', 'Mia hat keine Stimme mehr. Die ganze Kneipe hört auf einmal den Kühlschrank.'],
    kalle: ['Omas Geheimnis', 'In den Frikadellen fehlt etwas. Etwas Kleines. Etwas Saures.'],
    bruno: ['Schwielen und Reime', 'Bruno schreibt ein Gedicht und würde lieber ein Tor biegen.'],
    selma: ['Seite 215', 'Dr. Frost beweist, dass es kein Glück gibt. Fast.'],
    rex: ['Ohne Glanz', 'Die Jacke von Rex ist eingelaufen. Das Selbstvertrauen auch.'],
    lotte: ['Das Finale von 1994', 'Damals fiel mitten im letzten Leg der Strom aus. Es steht noch eins zu eins.']
  } as Record<SideId, [string, string]>,
  /** Das Andenken am Ende. */
  keepsakes: {
    heinz: ['Hochzeitsfoto', 'Heinz und Rosi, fünfzig Jahre nach dem ersten Dart. Verwackelt vor Lachen.'],
    mia: ['Leiser Zettel', 'Der einzige Zettel von Mia ohne Ausrufezeichen.'],
    kalle: ['Omas Rezept', 'Zeile vier bleibt unter uns.'],
    bruno: ['Brunos Reinschrift', 'Es reimt sich nicht alles. Anni hat trotzdem geweint.'],
    selma: ['Steriles Glück', 'Ein Kleeblatt im Reagenzglas, Aktenzeichen 215. Ergebnis: „Doch.“'],
    rex: ['Glanzjäckchen', 'Neunzig Grad, zwei Stunden. Passt jetzt einem Teddy.'],
    lotte: ['Silberne Marke', 'Der vierte Titel. Lag zweiunddreißig Jahre im Wechsler.']
  } as Record<SideId, [string, string]>,
  keepsake: 'Andenken',
  hangs: 'Hängt an der Pinnwand im Pfeil.',
  locked: (name: string) => `Schlag ${name} einmal, dann erfährst du mehr.`,
  lockedLotte: 'Im Verein erzählt Lotte dir davon.',
  start: (name: string) => `${name} zuhören`,
  goOn: 'Weiter',
  favour: (name: string) => `Tu ${name} einen Gefallen`,
  favourText: (name: string) => `Erledige einen Auftrag für ${name}. Danach geht es weiter.`,
  done: 'Erzählt',
  end: (title: string) => `„${title}“ ist erzählt`,
  coins: (n: number) => `${careerEn.coins(n)} für dich`,
  cheer: (name: string) => `Neuer Jubel: ${name}`
};
