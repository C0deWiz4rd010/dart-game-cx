import type { Text } from '../../i18n/lang';
import type { hallDe } from './hall.de';
import type { PlushId } from '../../game/arcade/plush';
import type { PrizeId } from '../../game/arcade/prizes';
import type { CanId } from '../../game/arcade/vending';
import { greiferEn } from './greifer.en';

const lots = (n: number): string => (n === 1 ? '1 Los' : `${n} Lose`);

/** Gewinntheke, Getränkeautomat und Wechsler der Spielhalle, dazu die Fundstücke im Album. */
export const hallEn: Text<typeof hallDe> = {
  lots,
  prizes: {
    text: 'Lose gibt es an jedem Gerät. Hier werden sie etwas wert.',
    pick: 'Was darf es sein?',
    list: {
      'farbe:neon': ['Neonfarben', 'Drei Farben für deine Flights: Pink, Grün und Blau. Sie brennen in den Augen, sagt Kalle.'],
      'druck:pixel': ['8-Bit-Muster', 'Ein Flight voller Pixel, mit Fledermaus. Farben suchst du selbst aus.'],
      'geste:lotte': ['Robotertanz', 'Lottes eigener Jubel. Zack, zack, zack.'],
      'deko:pluesch': ['Plüsch zieht ein', 'Alle Tiere aus deinem Regal wohnen ab dann im „Zum Pfeil“. Neue ziehen von allein nach.']
    } satisfies Record<PrizeId, readonly [string, string]>,
    wish: 'Wunschtier',
    wishText: 'Such dir ein Plüschtier aus, das dir noch fehlt.',
    wishDone: 'Alle zwölf Tiere sind bei dir. Respekt.',
    roll: (n: number) => `${n} Spielmarken`,
    rollText: 'Für alle, die nicht aufhören können.',
    swap: (n: number) => `Eintauschen: ${lots(n)}`,
    missing: (n: number) => `Dir ${n === 1 ? 'fehlt' : 'fehlen'} noch ${lots(n)}`,
    got: 'Gehört dir',
    from: (n: number) => `ab ${lots(n)}`,
    where: { 'farbe:neon': 'Zu finden an der Werkbank unter Flight und Druck.', 'druck:pixel': 'Zu finden an der Werkbank unter Flight und Druck.', 'geste:lotte': 'Zu finden bei deiner Figur unter Haltung.', 'deko:pluesch': 'Schau mal in der Kneipe vorbei.' } satisfies Record<PrizeId, string>,
    done: (name: string) => `${name}: gehört jetzt dir!`,
    /** Hängt im Laden an dem, was es nur hier gibt. */
    only: 'Gibt es für Lose an Lottes Gewinntheke'
  },
  toy: (id: PlushId): string => greiferEn.toys[id][0],
  vending: {
    text: 'Acht Sorten, alle eiskalt. Welche kommt, entscheidet der Automat.',
    draw: (coins: number) => `Dose ziehen: ${coins === 1 ? '1 Münze' : `${coins} Münzen`}`,
    poor: 'Dafür reichen deine Münzen nicht.',
    stuck: ['Klemmt! Gib ihm einen Klaps.', 'Sie wackelt schon. Noch einer!', 'Fast! Jetzt mit Gefühl.'],
    slap: 'Klaps geben',
    out: (name: string) => `Klonk! ${name}${name.endsWith('!') ? '' : '.'}`,
    twice: (one: string, two: string) => `Klonk, klonk! ${one.replace(/!$/, '')} und ${two.replace(/!$/, '')}.`,
    fresh: 'Neue Sorte!',
    kinds: (n: number, all: number) => `${n} von ${all} Sorten`,
    tray: 'Ausgabefach'
  },
  changer: {
    text: 'Aus Münzen werden Spielmarken. Zurück geht es nicht, sagt Lotte.',
    swap: (n: number, coins: number) => `${n === 1 ? '1 Marke' : `${n} Marken`} für ${coins === 1 ? '1 Münze' : `${coins} Münzen`}`
  },
  cans: {
    zitrone: ['Zitronenzisch', 'Zieht einem die Schuhe aus. Beide.'],
    kirsche: ['Kirschknall', 'Schmeckt rot.'],
    bullwasser: ['Bullwasser', 'Genau in der Mitte zwischen süß und nass.'],
    minze: ['Minzfrisch', 'Danach ist selbst Kalles Witz frisch.'],
    kola: ['Kellerkola', 'Lagert seit Jahren unten. Wird besser.'],
    apfel: ['Apfel aus!', 'Der Pfeil steckt schon drin.'],
    donner: ['Donnerbrause', 'Rumpelt im Bauch, harmlos.'],
    nachtflug: ['Nachtflug', 'Gibt es selten. Leuchtet im Dunkeln, angeblich.']
  } satisfies Record<CanId, readonly [name: string, line: string]>,
  album: {
    groups: { plush: 'Plüschtiere', cans: 'Dosen' },
    count: (n: number) => (n === 1 ? 'Einmal gefunden' : `${n}-mal gefunden`),
    plushFrom: 'Wartet im Greifautomaten. Lotte tauscht es dir auch gegen Lose.',
    canFrom: 'Kommt aus dem Getränkeautomaten der Spielhalle, wenn man Glück hat.'
  }
};
