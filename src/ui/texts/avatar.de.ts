/** Texte zum Avatar. Die Reihenfolge der Namen folgt den Nummern im Spielstand. */
export const avatarDe = {
  title: 'Deine Figur',
  tile: 'Kopf, Frisur, Outfit und Jubel',
  who: 'Wessen Figur?',
  parts: 'Was möchtest du ändern?',
  tabs: { head: 'Kopf', hair: 'Frisur', outfit: 'Outfit', accessory: 'Extra', colors: 'Farben', logo: 'Logo', gesture: 'Jubel' },
  heads: ['Rund', 'Kantig', 'Fein'],
  hairs: ['Kurz', 'Locken', 'Bob', 'Zopf', 'Tolle'],
  outfits: ['Trikot', 'Hoodie', 'Collegejacke'],
  accessories: ['Brille', 'Kappe', 'Schal'],
  fist: 'Siegerfaust',
  tryGesture: 'Nur zur Ansicht. Im Spiel jubelst du so erst, wenn dir die Geste gehört.',
  none: 'Ohne',
  surprise: 'Überrasch mich',
  locked: 'Gesperrt',
  tryOn: 'Nur zur Ansicht. Im Spiel trägst du es erst, wenn es dir gehört.',
  colors: { skin: 'Haut', hair: 'Haare', top: 'Oberteil', bottom: 'Hose', accent: 'Akzent' },
  own: 'Eigene Farbe',
  colorOf: (part: string, n: number) => `${part}: Farbe ${n}`,
  ownOf: (part: string) => `${part}: eigene Farbe wählen`,
  stage: 'Vorschau der Figur, zum Drehen ziehen'
} as const;
