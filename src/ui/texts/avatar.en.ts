import type { Text } from '../../i18n/lang';
import type { avatarDe } from './avatar.de';
/** Texte zum Avatar. Die Reihenfolge der Namen folgt den Nummern im Spielstand. */
export const avatarEn: Text<typeof avatarDe> = {
  logos: { pfeil: 'Arrow', scheibe: 'Board', blitz: 'Bolt', krone: 'Crown', stern: 'Star', flamme: 'Flame' } as Record<string, string>,
  title: 'Deine Figur',
  tile: 'Kopf, Frisur, Outfit und Jubel',
  who: 'Wessen Figur?',
  parts: 'Was möchtest du ändern?',
  tabs: { head: 'Kopf', hair: 'Frisur', outfit: 'Outfit', accessory: 'Extra', colors: 'Farben', logo: 'Logo', gesture: 'Haltung' },
  cheer: 'Jubel',
  posture: 'So stehst und gehst du',
  postures: { ohne: 'Normal', laessig: 'Lässig', stolz: 'Stolz', schuechtern: 'Schüchtern', breitbeinig: 'Breitbeinig' },
  heads: ['Rund', 'Kantig', 'Fein', 'Gereift', 'Pausbäckig'],
  hairs: ['Kurz', 'Locken', 'Bob', 'Zopf', 'Tolle', 'Dutt', 'Undercut', 'Dreads', 'Wellen'],
  outfits: ['Trikot', 'Hoodie', 'Collegejacke', 'Karohemd', 'Jeansjacke', 'Latzhose'],
  accessories: ['Brille', 'Kappe', 'Schal', 'Strickmütze', 'Sonnenbrille', 'Kopfhörer'],
  fist: 'Siegerfaust',
  tryGesture: 'Nur zur Ansicht. Im Spiel jubelst du so erst, wenn dir die Geste gehört.',
  none: 'Ohne',
  surprise: 'Überrasch mich',
  looks: {
    rocker: 'Rockröhre', tolle: 'Tolle mit Stil', surf: 'Sonne im Haar', dj: 'Plattendreher', skate: 'Vom Skatepark', college: 'Uni-Auswahl', wald: 'Frisch aus dem Wald',
    buch: 'Kluger Kopf', neon: 'Neonnacht', meister: 'Alte Schule', reise: 'Einmal um die Welt', werk: 'Aus der Werkstatt', sport: 'Vollprofi', winter: 'Dick eingepackt'
  } as Record<string, string>,
  locked: 'Gesperrt',
  tryOn: 'Nur zur Ansicht. Im Spiel trägst du es erst, wenn es dir gehört.',
  colors: { skin: 'Haut', hair: 'Haare', top: 'Oberteil', bottom: 'Hose', accent: 'Akzent' },
  own: 'Eigene Farbe',
  colorOf: (part: string, n: number) => `${part}: Farbe ${n}`,
  ownOf: (part: string) => `${part}: eigene Farbe wählen`,
  stage: 'Vorschau der Figur, zum Drehen ziehen'
} as const;
