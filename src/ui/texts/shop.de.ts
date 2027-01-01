import type { ShelfId } from '../../game/career/shop';

export const shopDe = {
  title: 'Laden',
  shelves: { set: 'Darts', teil: 'Teile', flight: 'Flights', outfit: 'Kleidung', geste: 'Gesten', deko: 'Deko' } as Record<ShelfId, string>,
  pick: 'Welches Regal?',
  goods: 'Was es hier gibt',
  isNew: 'Neu',
  news: (n: number) => (n === 1 ? 'Eine neue Sache im Laden' : `${n} neue Sachen im Laden`),
  owned: 'Gehört dir',
  prize: 'Belohnung',
  prizeText: 'Das gibt es nicht zu kaufen, du bekommst es geschenkt.',
  missing: (coins: string) => `Es fehlen ${coins}`,
  buy: (price: string) => `Kaufen: ${price}`,
  bought: (name: string) => `${name} gehört jetzt dir`,
  earn: 'Münzen verdienen',
  toHall: 'In die Spielhalle',
  toPub: 'In die Kneipe',
  toTale: 'Zum Kneipenbuch',
  toLeague: 'Zur Arcade-Liga',
  test: 'Probewurf',
  back: 'Zum Laden',
  /** Vergleich mit den eigenen Darts. */
  versus: (name: string) => `Verglichen mit ${name}`,
  onSet: (name: string) => `Angebaut an ${name}`,
  use: { set: 'Damit spielen', teil: 'Anbauen', flight: 'Anbauen', outfit: 'Anziehen', geste: 'So jubeln', deko: 'In der Bar ansehen' } as Record<ShelfId, string>,
  /** Haken neben dem Kaufknopf. */
  atOnce: { set: 'Gleich damit spielen', teil: 'Gleich anbauen', flight: 'Gleich anbauen', outfit: 'Gleich anziehen', geste: 'Gleich so jubeln', deko: '' } as Record<ShelfId, string>,
  boughtAndUsed: (name: string) => `${name} gekauft und angelegt`,
  inUse: { set: 'Damit spielst du gerade', teil: 'Steckt an deinem Dart', flight: 'Steckt an deinem Dart', outfit: 'Trägst du gerade', geste: 'So jubelst du', deko: 'Steht in der Bar' } as Record<ShelfId, string>,
  bench: 'Zur Werkbank',
  outfit: 'Farben und Logo wählst du bei deiner Figur.',
  gesture: 'So feierst du deine Siege.',
  arcade: 'Für die Strike Zone bei Lotte',
  pub: 'Für „Zum Pfeil“',
  open: 'Laden öffnen',
  look: 'Darts, Teile, Kleidung und Deko. Anschauen und ausprobieren kostet nichts.'
} as const;
