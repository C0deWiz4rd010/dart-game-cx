import type { PlaceId } from '../../game/bar/places';

const places: Record<PlaceId, string> = {
  scheibe: 'Scheibe',
  pokale: 'Pokale',
  tafel: 'Statistik',
  koffer: 'Dartkoffer',
  spiegel: 'Spiegel',
  musikbox: 'Musikbox',
  tuer: 'Ausgang'
};

export const barDe = {
  title: 'Zum Pfeil',
  stage: 'Die Kneipe. Pfeil hoch und runter gehen, Pfeil links und rechts drehen den Blick, Enter benutzt, was vor dir ist.',
  touch: 'Tippe dorthin, wo du hinwillst. Ziehen dreht den Blick.',
  mouse: 'Klicken geht hin, Ziehen dreht den Blick. Auch mit WASD und Pfeiltasten.',
  enter: 'Reingehen',
  enterText: 'Durch die Kneipe gehen, Gegner treffen',
  places,
  close: 'Schließen',
  skip: 'Auf geht’s zur Scheibe. Tippen überspringt den Weg.',
  where: 'Wohin?',
  whereText: 'Du stehst sofort dort.',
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
    learn: 'Einführung'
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
  mirror: { text: 'Neue Frisur? Anderes Hemd?', go: 'Aussehen ändern' },
  music: { on: 'Es läuft Musik.', off: 'Die Musik ist aus.', silent: 'Der Ton ist in den Optionen ausgeschaltet.', start: 'Musik an', stop: 'Musik aus' },
  door: { text: 'Drinnen ist es wärmer.', go: 'Rausgehen' }
} as const;
