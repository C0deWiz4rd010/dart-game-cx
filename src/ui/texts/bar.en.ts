import type { Text } from '../../i18n/lang';
import type { barDe } from './bar.de';
import type { DecorId } from '../../game/bar/decor';
import type { PlaceId } from '../../game/bar/places';

const places: Record<PlaceId, string> = {
  scheibe: 'Scheibe',
  pokale: 'Pokale',
  orden: 'Orden',
  tafel: 'Statistik',
  koffer: 'Dartkoffer',
  vitrine: 'Laden',
  fenster: 'Fenster',
  spiegel: 'Spiegel',
  musikbox: 'Musikbox',
  tuer: 'Ausgang',
  turnierplan: 'Turnierplan',
  pokal: 'Pokal',
  publikum: 'Publikum',
  ausgang: 'Ausgang',
  strikeomat: 'Strike-O-Mat',
  gewinne: 'Gewinntheke',
  training: 'Trainingsecke',
  bestenliste: 'Bestenliste',
  laufsteg: 'Laufsteg',
  steuerrad: 'Steuerrad',
  nebelhorn: 'Nebelhorn',
  fernrohr: 'Fernrohr',
  klabauter: 'Klabauter',
  plane: 'Unter der Plane',
  flipper: 'Kometenjagd',
  greifer: 'Greif zu!',
  hockey: 'Luftnummer',
  rennen: 'Turbo 3000',
  ping: 'Ping',
  getraenke: 'Getränkeautomat',
  wechsler: 'Wechsler',
  weltraum: 'Weltraum',
  keksklau: 'Keksklau',
  faust: 'Faustkönig',
  block: 'Blocksturz',
  sicherung: 'Sicherungskasten',
  presse: 'Aus der Presse',
  torte: 'Geburtstagstorte',
  quiztafel: 'Quizabend',
  fernseher: 'Fernseher'
};

/** Name und ein Satz von Kalle, bei den letzten drei von Lotte. */
const decor: Record<DecorId, readonly [string, string]> = {
  teppich: ['Dartteppich', 'Drauftreten erlaubt, draufwerfen nicht.'],
  lichterkette: ['Lichterkette', 'Hängt das ganze Jahr. Weihnachten ist, wenn ich das sage.'],
  hirsch: ['Hirschkopf', 'Den Pfeil im Schild hat noch keiner zugegeben.'],
  hund: ['Hund Bulli', 'Schläft fest. Wacht nur bei 180 auf, angeblich.'],
  automat: ['Spielautomat', 'Turbo 20. Den Rekord halte ich.'],
  aquarium: ['Aquarium', 'Fünf Fische. Triff keinen.'],
  gurkenglas: ['Das Gurkenglas', 'Leer war es nie so schön wie voll.'],
  urkunde: ['Die Urkunde', 'Gehört uns allen. Steht da. Mit Siegel.'],
  pinnwand: ['Pinnwand der Stammgäste', 'Da hängt, was dir die Leute hier gegeben haben.'],
  pluesch: ['Plüsch zieht ein', 'Sitzen herum, trinken nichts. Beste Gäste.'],
  schild: ['Leuchtschild', 'Dein Name in Neon. Ich putze ihn sogar.'],
  leuchtboden: ['Leuchtboden', 'Tanzen erlaubt, solange der Pfeil trifft.'],
  discokugel: ['Discokugel', 'Aus dem Finale von 1994. Mehr sag ich nicht.']
};

export const barEn: Text<typeof barDe> = {
  title: 'Zum Pfeil',
  stage: 'W, A, S und D oder Pfeil hoch und runter gehen, mit Umschalttaste schneller. Pfeil links und rechts drehen den Blick, R stellt ihn zurück, E oder Enter benutzt, was vor dir ist.',
  touch: 'Laufen mit dem Knopf unten links, ganz geschoben geht es schneller. Ziehen dreht den Blick. Oder tippe dorthin, wo du hinwillst.',
  mouse: 'Laufen mit WASD, schneller mit Umschalttaste. Maus ziehen dreht den Blick, das Mausrad zoomt, ein Klick darauf stellt die Kamera zurück. E benutzt.',
  enter: 'Reingehen',
  enterText: 'Durch die Kneipe gehen, Gegner treffen',
  places,
  close: 'Schließen',
  pick: 'Bierdeckel aufheben',
  pet: 'Kater Triple streicheln',
  skip: 'Auf geht’s zur Scheibe. Tippen überspringt den Weg.',
  where: 'Wohin?',
  calls: {
    career: 'Karriere-Match',
    cup: 'Turniermatch',
    league: 'Liga-Match',
    /** Auf der Startseite: wer wartet und wie viele Aufträge es gibt. */
    news: (name: string | null, errands: number): string =>
      [name && `${name} wartet auf dich`, errands > 0 && (errands === 1 ? 'ein Auftrag' : `${errands} Aufträge`)].filter(Boolean).join(', ')
  },
  guests: 'Gäste',
  things: 'Orte',
  slate: (start: number, darts: number) => `${start}: ${darts} Darts`,
  board: {
    against: (name: string) => `Gegen ${name}`,
    warmUp: 'Einwerfen',
    warmUpText: 'Frei werfen, ohne Punkte',
    modes: 'Andere Spiele'
  },
  guest: {
    level: (points: number) => `Schnitt ${points}`,
    challenge: 'Herausfordern',
    career: 'Karriere-Match',
    friendly: 'Freundschaftsspiel'
  },
  host: {
    fresh: 'Neu hier? Komm, ich zeig dir, wie man wirft.',
    learn: 'Einführung',
    round: 'Lokalrunde',
    roundText: (price: string, xp: number, drills: number) => `${price}, ${xp > 0 ? `+${xp} Erfahrung` : `${drills} Übungen mehr zählen voll`}`,
    shop: 'Einrichtung',
    shopText: (n: number, all: number) => (n === all ? 'Alles da' : `${n} von ${all} Stücken`)
  },
  shop: {
    title: 'Einrichtung',
    text: 'Bleibt für immer hier',
    decor,
    buy: (price: string) => `Kaufen: ${price}`,
    look: 'Ansehen',
    short: (missing: string) => `Dir fehlen ${missing}`,
    done: (name: string) => `${name}: steht. Schau es dir an.`
  },
  cups: {
    none: 'Noch leer. Gewinn die Stadtmeisterschaft, dann steht hier dein Pokal.',
    locked: 'Noch leer. Spiel dich in der Karriere bis zur Stadtmeisterschaft hoch und gewinn sie, dann steht hier dein Pokal.',
    won: (n: number) => (n === 1 ? 'Du hast die Stadtmeisterschaft gewonnen.' : `Du hast die Stadtmeisterschaft ${n} Mal gewonnen.`),
    go: 'Zur Karriere'
  },
  stats: {
    none: 'Hier steht bald dein bestes Leg.',
    best: (start: number, darts: number) => `Dein bestes Leg: ${start} mit ${darts} Darts.`,
    go: 'Statistik ansehen'
  },
  darts: { text: 'Deine Pfeile und was es sonst noch gibt.', go: 'Koffer öffnen' },
  mirror: { text: 'Neue Frisur? Anderes Hemd?', go: 'Aussehen ändern', sheet: 'Spielerbogen', sheetText: 'Stufe, Werte und Talente' },
  music: { on: 'Es läuft Musik.', off: 'Die Musik ist aus.', silent: 'Der Ton ist in den Optionen ausgeschaltet.', start: 'Musik an', stop: 'Musik aus' },
  door: { text: 'Wohin soll es gehen?', locked: 'Nebenan blinkt die Spielhalle. Ab der Stadtmeisterschaft geht es hier auch zur Stadthalle.', go: 'Rausgehen', hall: 'Zur Stadthalle', hallText: 'Auf die Bühne der Stadtmeisterschaft', pub: 'Zurück in die Kneipe', palace: 'Zum Kronenpalast', palaceText: 'Bühneneingang für geladene Gäste', arcade: 'Zur Spielhalle', arcadeText: 'E-Dart bei Lotte in der Strike Zone' },
  sites: { kneipe: 'Zum Pfeil', halle: 'Stadthalle', spielhalle: 'Strike Zone', palast: 'Kronenpalast', hafen: 'Zum Klabauter' },
  palace: {
    title: 'Kronenmeisterschaft',
    noCup: 'Sechzehn Namen passen hier drauf. Deiner auch.',
    ready: 'Vier Runden bis zur Krone. Bist du so weit?',
    home: 'aus dem „Zum Pfeil“',
    cup: 'Der große Kronenpokal. Anfassen verboten, Staunen erlaubt.',
    won: (n: number) => (n === 1 ? 'Dein Name steht drauf. Jetzt darfst du ihn anfassen.' : `Dein Name steht ${n}-mal drauf. Langsam wird der Platz knapp.`),
    stage: 'Die größte Bühne von allen. Heute darfst du sie ausprobieren.',
    walk: 'Rotes Licht, roter Teppich, alle Köpfe drehen sich um.',
    walkGo: 'Einmarsch üben',
    walkText: 'Durch die Fans bis zur Scheibe'
  },
  hall: {
    noCup: 'Das nächste Turnier wartet auf dich.',
    ready: 'Die Bühne gehört dir. Fordere die Stadt heraus.',
    out: 'Turnier ist gerade keins. Aber die Scheibe hängt.',
    crowd: 'Volles Haus. Sie warten nur auf ein Zeichen von dir.',
    wave: 'Winken',
    cup: 'Den bekommt, wer drei Runden übersteht.'
  }
} as const;
