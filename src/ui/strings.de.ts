import type { Field } from '../game/rules/board';

// Alle sichtbaren Texte. Regeln und Ablauf liefern nur Kennungen.

export const de = {
  hud: {
    mode: 'Modus',
    darts: 'Darts',
    visit: (n: number) => `Aufnahme ${n}`,
    history: 'Letzte Würfe',
    board: 'Dartscheibe. Pfeiltasten zielen, Leertaste halten und loslassen wirft, Escape bricht ab.'
  },
  nav: { modes: 'Modi', customizer: 'Dart', settings: 'Optionen', tutorial: 'Hilfe' },
  msg: {
    ready: 'Zielen, halten, loslassen',
    points: (field: string, points: number) => `${field} · ${points} Punkte`,
    bounce: 'Abpraller · 0 Punkte',
    off: 'Neben der Scheibe',
    bust: 'Überworfen!',
    legDone: (start: number) => `${start} geschafft!`,
    early: 'Zu kurz gehalten',
    released: 'Wurf abgebrochen',
    challengeHit: (field: string) => `Ziel getroffen: ${field}`,
    challengeOver: (streak: number) => `Challenge vorbei · Serie ${streak}`,
    memoryOnly: 'Fortschritt kann hier nicht gespeichert werden',
    restoredBackup: 'Spielstand aus der Sicherung geladen',
    newerVersion: 'Der Spielstand stammt aus einer neueren Version und bleibt unverändert'
  },
  throwNote: {
    perfect: 'Sauber geworfen',
    early: (ms: number) => `${ms} ms zu früh, hoch`,
    late: (ms: number) => `${ms} ms zu spät, tief`,
    sway: 'Arm war unruhig',
    spread: 'Leichte Streuung'
  },
  modes: {
    title: 'Spielmodi',
    training: { name: 'Training', text: 'Beliebig viele Würfe ohne Druck' },
    score301: { name: '301', text: 'Kurzes Spiel mit drei Darts je Aufnahme' },
    score501: { name: '501', text: 'Das klassische Turnierformat' },
    challenge: { name: 'Challenge', text: 'Triff das angesagte Feld gegen die Uhr' }
  },
  settings: {
    title: 'Optionen',
    assist: 'Wurfhilfe',
    assists: { locker: 'Locker', normal: 'Normal', profi: 'Profi', ruhig: 'Ruhig (ohne Timing)' },
    sound: 'Ton',
    vibration: 'Vibration',
    aimGain: 'Zielgeschwindigkeit',
    pressToThrow: 'Tippen statt Halten',
    handedness: 'Wurfhand',
    hands: { right: 'Rechts', left: 'Links' },
    reducedMotion: 'Weniger Bewegung',
    motions: { system: 'Wie das Gerät', on: 'An', off: 'Aus' },
    palette: 'Scheibenfarben',
    palettes: { classic: 'Klassisch', colorblind: 'Gut unterscheidbar' },
    quality: 'Grafik',
    qualities: { auto: 'Automatisch', low: 'Niedrig', medium: 'Mittel', high: 'Hoch' },
    reset: 'Alles zurücksetzen'
  },
  reset: {
    title: 'Alles zurücksetzen?',
    text: 'Einstellungen, Darts und Fortschritt gehen verloren. Das lässt sich nicht rückgängig machen.',
    confirm: 'Zurücksetzen',
    cancel: 'Behalten'
  },
  dart: {
    title: 'Dart',
    name: 'Name',
    barrel: 'Barrel',
    barrels: {
      allround: 'Allround',
      praezision: 'Präzision',
      ruhe: 'Ruhige Hand',
      tempo: 'Tempo',
      gutmuetig: 'Gutmütig',
      kontrolle: 'Kontrolle'
    } as Record<string, string>,
    tip: 'Spitze',
    tips: { classic: 'Klassisch', needle: 'Nadel', grip: 'Geriffelt' },
    flight: 'Flight',
    flights: { kite: 'Drachen', slim: 'Schmal', delta: 'Delta' },
    grip: 'Griff',
    grips: { ring: 'Ringe', spiral: 'Spirale', knurl: 'Rändelung' },
    colors: { tip: 'Farbe Spitze', barrel: 'Farbe Barrel', shaft: 'Farbe Schaft', flight: 'Farbe Flight' }
  },
  tutorial: {
    title: 'So wirfst du',
    steps: [
      ['Zielen', 'Zieh mit dem Finger irgendwo über das Bild, das Fadenkreuz folgt. Kurzes Tippen setzt es direkt. Mit der Maus zielst du mit dem Zeiger.'],
      ['Halten', 'Lass den Finger ruhen oder halte die Maustaste. Du holst aus, das Fadenkreuz schwankt und ein Ring schließt sich.'],
      ['Loslassen', 'Lass los, wenn der Ring das Fadenkreuz berührt. Zu früh fliegt der Dart zu hoch, zu spät zu tief.'],
      ['Abbrechen', 'Zieh den Finger weg, lass sofort wieder los oder drück Escape. Der Dart bleibt in der Hand.'],
      ['Tastatur', 'Pfeiltasten zielen, mit Umschalttaste ganz fein. Leertaste halten und loslassen wirft.']
    ] as const,
    done: 'Los geht’s'
  },
  a11y: { close: 'Schließen' }
} as const;

export const fieldName = (field: Field): string => {
  if (field.ring === 'miss') return 'Daneben';
  if (field.ring === 'bull') return 'Bullseye';
  if (field.ring === 'outerBull') return 'Bull';
  return `${{ single: 'Einfach', double: 'Doppel', triple: 'Triple' }[field.ring]} ${field.segment}`;
};
