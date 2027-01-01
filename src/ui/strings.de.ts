import type { Field } from '../game/rules/board';
import { arcadeModesDe } from './texts/arcadeModes.de';

// Alle sichtbaren Texte. Regeln und Ablauf liefern nur Kennungen.

export const one = (n: number, single: string, many: string): string => `${n} ${n === 1 ? single : many}`;
const decimal = (n: number): string => n.toFixed(1).replace('.', ',');

export const de = {
  /** Eine Nachkommastelle mit Komma. */
  number: decimal,
  percent: (share: number) => `${Math.round(share * 100)}\u00a0%`,
  hud: {
    mode: 'Modus',
    darts: 'Darts',
    visit: (n: number) => `Aufnahme ${n}`,
    history: 'Aufnahmen',
    historyEmpty: 'Jede Aufnahme steht hier, die neueste oben.',
    sum: 'Summe der Aufnahme',
    miss: '–',
    bull: 'Bull',
    finished: '✓',
    progress: (n: number, all: number) => `${n} von ${all}`,
    round: (n: number, all: number) => `Finish ${n} von ${all}`,
    solved: (n: number) => `${n} geschafft`,
    closed: (n: number, all: number) => `${n} von ${all} zu`,
    marks: (name: string, n: number) => `${name} ${n}`,
    bounced: 'ab',
    skip: 'Vorspulen',
    average: (value: number) => `Ø ${decimal(value)}`,
    rating: (n: number) => `Ø ${n}`,
    leg: (won: number[], toWin: number) => `Legs ${won.join(' : ')} · bis ${toWin}`,
    legs: (n: number) => one(n, 'Leg', 'Legs'),
    setup: (field: string) => `Stellen: ${field}`,
    challenge: (field: string, seconds: number, darts: number) => `${field} · ${seconds} s · ${one(darts, 'Dart', 'Darts')}`,
    out: { single: 'Einfach-Out', double: 'Doppel-Out', master: 'Master-Out' },
    in: 'Doppel-In',
    rounds: (n: number, all: number) => `Runde ${n} von ${all}`,
    playoff: 'Stechen',
    playoffInfo: 'Abstand zum Bull in mm',
    fromBull: (mm: number | null) => (mm === null ? 'daneben' : `${Math.round(mm)} mm`),
    board: 'Dartscheibe. Pfeiltasten zielen, Leertaste halten und loslassen wirft, Escape bricht ab.'
  },
  modeNames: {
    x01: 'X01', practice: 'Einwerfen', drill: 'Übung', clock: 'Rund um die Uhr', finish: 'Finish-Training', challenge: 'Challenge', cricket: 'Cricket', countup: 'Count-Up',
    ...Object.fromEntries(Object.entries(arcadeModesDe.list).map(([id, { name }]) => [id, name]))
  } as Record<string, string>,
  nav: { menu: 'Menü', settings: 'Optionen', help: 'Hilfe' },
  home: {
    title: 'Dart Strike',
    resume: 'Weiterspielen',
    discard: 'Abbrechen',
    forfeit: 'Aufgeben',
    wiped: 'Abgebrochen.',
    undo: 'Doch nicht',
    /** Steht klein unter der Medaille mit der Zahl. */
    rank: 'Stufe',
    goOn: (name: string) => `Weiter: ${name}`,
    goOnText: (what: string, coins: number) => `${what} · Sieg bringt ${coins} Münzen`,
    nextCareer: 'Dein nächster Gegner',
    nextCup: 'Dein nächster Turniergegner',
    quick: (name: string) => `Gegen ${name} spielen`,
    previous: 'Vorheriger Gegner',
    next: 'Nächster Gegner',
    level: (points: number) => `Schnitt ${points}`,
    quickText: (start: number, out: string, legs: number) => `${start} · ${out}${legs > 1 ? ` · bis ${legs} Legs` : ''}`,
    change: 'Regeln ändern',
    modes: 'Spielmodi',
    duo: 'Zu zweit',
    duoText: 'Ein Gerät',
    workshop: 'Darts',
    stats: 'Statistik',
    update: 'Neue Fassung bereit',
    updateText: 'Antippen und mit den Neuerungen weiterspielen',
    more: 'Weiteres'
  },
  failed: {
    title: 'Das hat nicht geklappt',
    text: 'Das Spiel ließ sich nicht starten. Dein Spielstand ist sicher. Versuch es noch einmal.',
    close: 'Zurück'
  },
  /** Zwischen zwei Namen, „Mara gegen Kalle“. */
  against: ' gegen ',
  overwrite: {
    title: 'Ein Spiel ist noch offen',
    text: (who: string, what: string) => `${who}, ${what}. Ein neues Spiel ersetzt es.`,
    resume: 'Weiterspielen',
    fresh: 'Neu beginnen',
    cancel: 'Abbrechen'
  },
  app: {
    title: 'Als App installieren',
    text: 'Eigenes Symbol, ohne Browserleiste, auch ohne Netz',
    later: 'Nicht jetzt',
    section: 'App',
    ios: 'Tippe im Browser auf „Teilen“, dann auf „Zum Home-Bildschirm“. Die App hat einen eigenen Speicher und beginnt vermutlich bei null: Kopiere vorher deinen Spielstand und füge ihn dort unter Optionen, „Einlesen“ ein.',
    takeAlong: 'Spielstand kopieren',
    understood: 'Alles klar',
    installed: 'Dart Strike läuft als App.',
    ready: 'Bereit zum Spielen ohne Internet.',
    loading: (share: string) => `Wird für unterwegs geladen: ${share}`
  },
  rivals: {
    heinz: { title: 'Der Rentner mit der ruhigen Hand', text: 'Spielt seit fünfzig Jahren, trifft seit zehn nicht mehr so gut. Lässt sich Zeit und nichts anmerken.' },
    mia: { title: 'Volle Kraft, volles Risiko', text: 'Wirft schnell und hart. Mal fällt alles, mal gar nichts.' },
    kalle: { title: 'Der Wirt persönlich', text: 'Zielt immer auf die Triple 20, auch wenn etwas anderes klüger wäre.' },
    bruno: { title: 'Schmied mit Nervenflattern', text: 'Stark im Punkten. Auf das letzte Doppel zittert ihm die Hand.' },
    selma: { title: 'Rechnet jeden Wurf aus', text: 'Kühl, genau, immer gleich gut. Fehler macht sie selten, Pausen nie.' },
    rex: { title: 'Der Star des Abends', text: 'Wird besser, je enger es wird. Und das weiß er auch.' },
    paul: { title: 'Der kleine Bruder', text: 'Hat vierzig Jahre heimlich geübt. Trifft gut, solange niemand hinsieht.' },
    jule: { title: 'Immer im Sprint', text: 'Wirft schnell und verliert ungern. Wird eher besser, wenn es knapp ist.' },
    uwe: { title: 'Kommt wegen der Frikadellen', text: 'Mal fallen alle Neune, mal keiner. Hält eisern auf die Triple 20.' },
    joerg: { title: 'Trägt Klaviere, wirft Darts', text: 'Viel Kraft und viel Ruhe. Nur beim Absetzen auf dem Doppel wird er vorsichtig.' },
    gerda: { title: 'Hüterin der Vereinskasse', text: 'Rechnet nach, wirft gleichmäßig und regt sich nie auf.' },
    ronny: { title: 'Der nächste Rex, sagt er', text: 'Glänzt, wenn es läuft. Unter Druck denkt er zuerst an die Frisur.' },
    willi: { title: 'Legende aus dem Festzelt', text: 'Zittert beim ersten Pfeil, beim zweiten auch. Wenn es zählt, plötzlich nicht mehr.' },
    pia: { title: 'Immer auf Sendung', text: 'Wirft schnell und mit Gefühl. Mal ein Glanzlicht, mal ein Fall für die Pannenliste.' },
    enno: { title: 'Wind und Wetter gewohnt', text: 'Wirft langsam, ruhig und immer gleich. Druck kennt Enno nur vom Barometer.' },
    violetta: { title: 'Braucht nur einen Scheinwerfer', text: 'Je mehr zusehen, desto besser. Große Abende sind Violettas Zuhause.' },
    buchhalter: { title: 'Kennt jedes Finish auswendig', text: 'Rechnet immer richtig. Nur wenn etwas dazwischenkommt, gerät die Bilanz ins Wackeln.' },
    kron: { title: 'Der Champion', text: 'Fünf Titel, kein Lächeln. Lässt sich nichts anmerken, weil da nichts ist.' },
    lotte: { title: 'Chefin der Strike Zone', text: 'War dreimal Meisterin. Heute führt sie die Spielhalle und trainiert, wer sich traut.' },
    dartomat: { title: 'Der Automat persönlich', text: 'Wirft aus der Klappe, zählt selbst mit und hält sich für unschlagbar.' }
  } as Record<string, { title: string; text: string }>,
  graphics: {
    lost: 'Die Grafik wurde unterbrochen',
    lostText: 'Sie kommt gleich zurück. Dein Spiel ist gesichert.',
    reload: 'Neu laden',
    missing: 'Dein Browser kann hier keine 3D-Grafik anzeigen. Aktualisiere ihn oder schalte die Hardwarebeschleunigung ein.'
  },
  trouble: {
    broken: {
      title: 'Das Bild hängt',
      text: 'Da ist etwas schiefgegangen. Dein Stand ist nach jedem Dart gesichert, auch das laufende Match.',
      again: 'Neu laden',
      stay: 'Weiter versuchen'
    },
    lost: {
      title: 'Speichern klappt nicht mehr',
      text: 'Der Speicher des Browsers ist voll oder gesperrt. Was du ab jetzt spielst, geht beim Schließen verloren. Nimm deinen Spielstand mit, dann ist er sicher.',
      save: 'Mitnehmen',
      stay: 'Weiter spielen'
    }
  },
  msg: {
    ready: 'Zielen, halten, loslassen',
    points: (field: string, points: number) => `${field} · ${one(points, 'Punkt', 'Punkte')}`,
    bounce: 'Abpraller · 0 Punkte',
    off: 'Neben der Scheibe',
    miss: 'Kein Punktefeld',
    bust: 'Überworfen!',
    bustReason: { over: 'Zu viele Punkte', restOne: 'Rest 1 ist nicht zu beenden', noDouble: 'Zum Schluss zählt nur ein Doppel', noMaster: 'Zum Schluss zählt nur Doppel oder Triple' },
    shut: (field: string) => `${field} zählt noch nicht`,
    shutText: 'Erst ein Doppel öffnet dein Spiel',
    opened: (field: string, points: number) => `${field} · du bist drin, ${one(points, 'Punkt', 'Punkte')}`,
    playoff: 'Gleichstand!',
    playoffText: 'Je ein Dart, der nächste am Bull gewinnt',
    playoffAgain: 'Gleich weit weg. Noch einmal!',
    playoffDart: (mm: number | null) => (mm === null ? 'Steckt nicht' : `${Math.round(mm)} mm neben der Mitte`),
    rest: (n: number) => `Rest ${n}`,
    visit: (points: number) => one(points, 'Punkt', 'Punkte'),
    finishChance: (rest: number) => `${rest} zum Sieg`,
    legWon: (name: string) => `Leg für ${name === 'Du' ? 'dich' : name === 'Dein Geist' ? 'deinen Geist' : name}`,
    matchWon: (name: string) => (name === 'Du' ? 'Du gewinnst!' : name === 'Dein Geist' ? 'Dein Geist gewinnt!' : `Sieg für ${name}!`),
    inDarts: (n: number) => `mit ${one(n, 'Dart', 'Darts')}`,
    timeUp: 'Zeit abgelaufen',
    targetHit: 'Ziel getroffen',
    clockHit: (n: string, next: string) => `${n} getroffen, weiter mit ${next}`,
    clockDone: 'Einmal rum!',
    noCount: (field: string) => `${field} zählt hier nicht`,
    cricketMarks: (n: string, marks: number) => `${n}: ${marks} von 3`,
    cricketClosed: (n: string) => `${n} ist zu`,
    cricketPoints: (field: string, points: number) => `${field} · +${points}`,
    finishTask: (rest: number) => `Bring ${rest} auf null`,
    finishSolved: 'Geschafft!',
    finishMissed: 'Nicht geschafft',
    legDone: (start: number) => `${start} geschafft!`,
    early: 'Zu kurz gehalten',
    released: 'Wurf abgebrochen',
    memoryOnly: 'Fortschritt kann hier nicht gespeichert werden',
    more: (n: number) => (n === 1 ? 'und eine weitere Meldung' : `und ${n} weitere`),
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
    pick: 'Modus',
    play: 'Los geht’s',
    board: 'Scheibe',
    boards: { steel: 'Steeldart', soft: 'E-Dart' },
    crew: 'Wer spielt mit?',
    rivals: 'Gegner',
    crewHint: 'Bis zu drei Gegner auf einmal',
    together: ['Zu zweit', 'Zu dritt', 'Zu viert'],
    opening: 'Beginn',
    openings: { straight: 'Sofort', double: 'Doppel-In' },
    list: {
      x01: { name: 'E-501 und Co.', text: 'Von 301, 501 oder 701 genau auf null. Beginn und Schluss bestimmst du.' },
      countup: { name: 'Count-Up', text: 'Acht Runden, jeder Punkt zählt. Die höchste Summe gewinnt.' },
      cricket: { name: 'Cricket', text: 'Drei Treffer schließen eine Zahl. Danach bringt sie Punkte, bis der andere sie auch zuhat.' },
      clock: { name: 'Rund um die Uhr', text: 'Triff 1 bis 20 der Reihe nach, zum Schluss das Bull.' },
      finish: { name: 'Finish-Training', text: 'Zehn Aufgaben, je eine Aufnahme. Der letzte Dart muss ins Doppel.' },
      challenge: { name: 'Challenge', text: 'Triff das angesagte Feld gegen die Uhr.' },
      practice: { name: 'Einwerfen', text: 'Beliebig viele Würfe ohne Druck.' },
      ...arcadeModesDe.list
    }
  },
  settings: {
    title: 'Optionen',
    /** In beiden Sprachen lesbar, damit man auch wieder zurückfindet. */
    language: 'Sprache / Language',
    throwing: (name: string) => (name === 'Du' ? 'Werfen' : `Werfen: ${name}`),
    looking: 'Umsehen in den Räumen',
    lookSpeed: 'Tempo der Kamera',
    flipX: 'Links und rechts umkehren',
    flipY: 'Hoch und runter umkehren',
    senses: 'Ton und Bild',
    assist: 'Wurfhilfe',
    assists: { locker: 'Locker', normal: 'Normal', profi: 'Profi', ruhig: 'Ruhig (ohne Timing)' },
    assistNote: 'Weniger Hilfe, mehr Lohn: Siege bringen mit „Normal“ 15 % und mit „Profi“ 30 % mehr Münzen.',
    advice: {
      normal: 'Das läuft! Mit der Wurfhilfe „Normal“ zählt dein Timing mehr, und jeder Sieg bringt 15 % mehr Münzen.',
      easier: (name: string) => `Gerade läuft es nicht. Die Wurfhilfe „${name}“ verzeiht mehr, du kannst jederzeit zurück.`,
      take: (name: string) => `Mit „${name}“`,
      taken: (name: string) => `Wurfhilfe: ${name}`,
      names: { locker: 'Locker', normal: 'Normal', profi: 'Profi', ruhig: 'Ruhig' }
    },
    sound: 'Ton',
    music: 'Musik',
    vibration: 'Vibration',
    fullscreen: 'Vollbild ohne Handyleisten',
    fullscreenDesk: 'Vollbild',
    aimGain: 'Zielgeschwindigkeit',
    pressToThrow: 'Tippen statt Halten',
    holdZoom: 'Beim Zielen heranzoomen',
    handedness: 'Wurfhand',
    hands: { right: 'Rechts', left: 'Links' },
    stars: 'Meistersterne an der Scheibe',
    finish: 'Checkout auf der Scheibe',
    finishes: { all: 'Ganzer Weg', next: 'Nur das nächste Feld', off: 'Aus' },
    reducedMotion: 'Weniger Bewegung',
    motions: { system: 'Wie das Gerät', on: 'An', off: 'Aus' },
    palette: 'Scheibenfarben',
    palettes: { classic: 'Klassisch', colorblind: 'Gut unterscheidbar' },
    quality: 'Grafik',
    qualities: { auto: 'Automatisch', low: 'Niedrig', medium: 'Mittel', high: 'Hoch' },
    reset: 'Alles zurücksetzen'
  },
  naming: { title: 'Wie heißt du?', text: 'So steht es auf der Anzeige, in den Bestenlisten und in der Geschichte.', label: 'Name', change: 'Namen ändern', done: 'Übernehmen', cancel: 'Abbrechen' },
  credits: {
    title: 'Mitwirkende',
    music: 'Musik',
    sounds: 'Aufnahmen',
    rest: 'Alle übrigen Klänge berechnet das Spiel selbst.',
    by: (author: string) => `von ${author}`,
    changed: 'Gekürzt, zur Schleife geschnitten und verkleinert.',
    trimmed: 'Gekürzt und verkleinert.',
    source: 'Quelle',
    list: {
      kneipe: 'In der Kneipe',
      finale: 'In der Halle',
      stimmen: 'Stimmengewirr',
      jubel: 'Jubel',
      glas: 'Anstoßen'
    }
  },
  reset: {
    title: 'Alles zurücksetzen?',
    text: 'Einstellungen, Darts und Fortschritt gehen verloren. Das lässt sich nicht rückgängig machen.',
    confirm: 'Zurücksetzen',
    cancel: 'Behalten'
  },
  dart: {
    title: 'Deine Darts',
    sets: 'Dart-Set',
    worn: 'Spielst du gerade',
    locked: 'Gesperrt',
    take: 'Damit spielen',
    /** Gesperrt, und noch nicht zu kaufen. */
    later: (price: string | null) => `${price === null ? 'Dann bekommst du es geschenkt.' : `Dann kostet es ${price}.`}`,
    price: (price: string, own: string) => `Kostet ${price}, du hast ${own}.`,
    earn: 'Münzen gibt es für jedes Karriere-Match, jede 180 und jedes Finish ab 100.',
    values: 'Werte',
    versus: (name: string) => `Verglichen mit ${name}, deinem jetzigen Set`,
    grams: (n: number) => `${n} g`,
    weight: 'Gewicht',
    weightText: 'Schwer liegt ruhiger, leicht fliegt schneller',
    stats: {
      precision: ['Präzision', 'Kleinere Streuung'],
      stability: ['Ruhe', 'Der Arm schwankt weniger'],
      speed: ['Tempo', 'Fliegt schneller, Zeitfehler wirken schwächer'],
      forgiveness: ['Nachsicht', 'Verzeiht ungenaues Loslassen']
    } as const,
    build: 'Aufbau',
    grip: 'Griff',
    grips: { ring: 'Ringe', knurl: 'Rändelung', spiral: 'Spirale', shark: 'Haifischzähne', micro: 'Feinrillen', grooves: 'Längsrillen', smooth: 'Glatt' },
    tip: 'Spitze',
    tips: { classic: 'Klassisch', needle: 'Nadel', grip: 'Geriffelt', rings: 'Geringelt', stepped: 'Gestuft' },
    flight: 'Flight',
    flights: { kite: 'Drachen', slim: 'Schmal', delta: 'Delta', standard: 'Standard', pear: 'Birne', shield: 'Schild', swallow: 'Schwalbe', sail: 'Segel', bat: 'Fledermaus', diamond: 'Raute' },
    record: {
      title: 'Deine Würfe mit diesem Set',
      empty: 'Noch kein Wurf. Spiel eine Runde damit.',
      darts: 'Würfe',
      perDart: 'Schnitt pro Dart',
      trebles: 'Triple-Quote',
      doubles: 'Doppel getroffen',
      bull: 'Bull-Quote',
      stuck: 'Stecken geblieben',
      count180: '180er',
      legs: 'Gewonnene Legs',
      best: (format: string) => `Bestes Leg ${format}`,
      bestDarts: (n: number) => one(n, 'Dart', 'Darts')
    }
  },
  tutorial: {
    title: 'So wirfst du',
    steps: [
      ['Zielen', 'Zieh mit dem Finger irgendwo über das Bild, das Fadenkreuz folgt. Kurzes Tippen setzt es direkt. Mit der Maus zielst du mit dem Zeiger.'],
      ['Halten', 'Lass den Finger ruhen oder halte die Maustaste. Du holst aus, das Fadenkreuz schwankt und ein Ring schließt sich.'],
      ['Loslassen', 'Lass los, wenn der Ring das Fadenkreuz berührt. Zu früh fliegt der Dart zu hoch, zu spät zu tief.'],
      ['Abbrechen', 'Zieh den Finger weg, lass sofort wieder los oder drück Escape. Der Dart bleibt in der Hand.'],
      ['Vorspulen', 'Ein kurzer Tipp auf die Scheibe überspringt den Wurf des Gegners. Hältst du schon gedrückt, holst du aus, sobald du dran bist.'],
      ['Wurfhilfe', 'In den Optionen: „Locker“ verzeiht am meisten, „Profi“ am wenigsten. Dafür bringen Siege mit „Normal“ und „Profi“ mehr Münzen. „Ruhig“ kommt ganz ohne Ring aus.'],
      ['Tastatur', 'Pfeiltasten zielen, mit Umschalttaste ganz fein. Leertaste halten und loslassen wirft. Q zündet den Kniff deines Spielstils.'],
      ['Spielstil und Kniff', 'Ab Stufe 5 suchst du dir bei Lotte im Training einen Stil aus. Sein Kniff lädt sich beim Spielen auf. Ist der Knopf neben der Scheibe voll, tipp ihn an, dann gilt er für den nächsten Dart.'],
      ['Karriere, Liga, Erzrivale', 'Nach deinem ersten Turnier öffnet in der Karriere die Kneipenliga: sieben Spieltage, die ersten zwei steigen auf. Wer dir dort oft knapp begegnet, fordert dich zu drei Abenden heraus. Ablehnen kostet nichts.'],
      ['Deine Zahlen', 'Die Statistik zeigt, welche Felder und Doppel dir liegen, und führt Buch über deine Matches. Auf dem Zettel nach dem Match kannst du die Kurve antippen.'],
      ['In den Räumen', 'Mit WASD gehst du, mit Umschalttaste schneller. Maus ziehen dreht den Blick, egal mit welcher Taste. Das Mausrad zoomt bis zur eigenen Sicht, ein Klick darauf oder R stellt die Kamera wieder hinter dich, E benutzt, was vor dir ist. Am Handy läufst du mit dem Knopf unten links, ganz geschoben geht es schneller. Mit dem anderen Daumen drehst du den Blick.']
    ] as const
  },
  card: {
    ready: (name: string) => (name === 'Du' ? 'Du bist dran' : `${name} ist dran`),
    readyText: 'Gib das Gerät weiter.',
    go: 'Bereit',
    next: 'Nächstes Leg',
    rematch: 'Revanche',
    again: 'Noch einmal',
    modes: 'Anderes Spiel',
    over: 'Vorbei',
    streak: (n: number) => `${one(n, 'Ziel', 'Ziele')} in Folge`,
    best: 'Neuer Bestwert',
    more: 'Mehr Zahlen',
    moreNews: (n: number) => `Noch ${n} Neuigkeiten`,
    sources: { match: 'Match', feats: 'Besondere Würfe', other: 'Extra' },
    /** Zahl und was sie bedeutet. */
    highlights: {
      visit: (n: number): [string, string] => [String(n), 'beste Aufnahme'],
      triples: (n: number): [string, string] => [`${n}×`, 'Triple getroffen'],
      doubles: (n: number): [string, string] => [`${n}×`, 'Doppel getroffen'],
      bulls: (n: number): [string, string] => [`${n}×`, 'ins Bull'],
      closest: (n: number): [string, string] => (n < 1 ? ['< 1 mm', 'engster Treffer'] : [`${n} mm`, 'engster Treffer'])
    },
    rows: { legs: 'Legs', average: 'Schnitt', darts: 'Darts', busts: 'Überworfen', numbers: 'Zahlen', points: 'Punkte', closed: 'Geschlossen', solved: 'Geschafft', playoff: 'Stechen, mm' }
  },
  setup: {
    title: 'Gegner wählen',
    opponent: 'Gegner',
    guest: 'Zu zweit',
    guestNote: 'am Gerät',
    solo: 'Allein',
    soloNote: 'ohne Druck',
    guestName: (n: number) => `Name von Spieler ${n}`,
    ownName: 'Dein Name',
    start: 'Punkte',
    out: 'Schluss',
    fair: 'Gleiche Bedingungen',
    fairText: 'Training, Schliff, Teile und Talente wirken dann nicht auf den Wurf. Münzen gibt es wie sonst.',
    legs: 'Legs zum Sieg',
    strength: 'Stärke',
    strengths: { '0': 'Wie im Leben', '15': 'Stärker', '30': 'Viel stärker' } as Record<string, string>,
    play: 'Spiel starten'
  },
  a11y: { back: 'Zurück' }
} as const;

export const fieldName = (field: Field): string => {
  if (field.ring === 'miss') return 'Daneben';
  if (field.ring === 'bull') return 'Bullseye';
  if (field.ring === 'outerBull') return 'Bull';
  return `${{ single: 'Einfach', double: 'Doppel', triple: 'Triple' }[field.ring]} ${field.segment}`;
};
