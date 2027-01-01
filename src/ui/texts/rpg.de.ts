import type { LevelProgress } from '../../game/rpg/setLevel';
import type { PieceId } from '../../game/darts/assembly';
import type { InkId, PrintId } from '../../game/darts/print';
import type { PartKind } from '../../game/rpg/parts';
import type { BranchId, TalentId } from '../../game/rpg/talents';
import type { FinishId, SkillId, StatId, TraitId } from '../../game/rpg/state';

/** „3,4 statt 4,0“, ohne Unterschied nur die eine Zahl. */
const versus = (now: number, before: number, digits: number): string => {
  const [a, b] = [now, before].map((n) => n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits }));
  return a === b ? a : `${a} statt ${b}`;
};

const number = (n: number, digits: number): string => n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Texte für Stufen, Werkbank, Training und Talente. */
export const rpgDe = {
  level: (n: number) => `Stufe ${n}`,
  levelUp: (n: number) => `Du bist jetzt Stufe ${n}!`,
  setUp: (name: string, n: number) => `${name} steigt auf Stufe ${n}`,
  xp: (n: number) => `${n.toLocaleString('de')} Erfahrung`,
  toNext: (n: number, level: number) => `Noch ${n.toLocaleString('de')} bis Stufe ${level}`,
  top: 'Höchste Stufe erreicht',
  gain: (n: number, { level, xp, to }: LevelProgress) => `+${n} Erfahrung, ${to === null ? 'höchste Stufe erreicht' : `noch ${(to - xp).toLocaleString('de')} bis Stufe ${level + 1}`}`,
  stats: { precision: 'Präzision', stability: 'Ruhe', speed: 'Tempo', forgiveness: 'Nachsicht' } as Record<StatId, string>,

  /** Reihe zum Ordnen der Pfeile, dazu kommen die vier Werte von oben. */
  sift: { title: 'Pfeile ordnen nach', mine: 'Nur meine', light: 'Leicht', heavy: 'Schwer' },

  /** Ein Pfeil aus allem, was man besitzt. */
  roll: { go: 'Zufallspfeil', more: 'Nochmal würfeln', text: 'Aus allem, was dir gehört', back: 'Doch nicht' },

  /** Punkte, die noch zu vergeben sind. */
  points: {
    talent: (n: number) => (n === 1 ? '1 Talentpunkt frei' : `${n} Talentpunkte frei`),
    polish: (n: number) => (n === 1 ? '1 Schliffpunkt frei' : `${n} Schliffpunkte frei`)
  },

  tabs: { set: 'Set', parts: 'Teile', polish: 'Schliff', record: 'Statistik' },
  bench: {
    title: 'Werkbank',
    now: 'Jetzt',
    before: 'Vorher',
    limit: 'Höchstens 90',
    radar: 'Werte als Netz',
    sources: { set: 'Set', polish: 'Schliff', parts: 'Teile', training: 'Training' },
    original: 'Original',
    originalText: 'Das Teil, mit dem das Set kam',
    stock: 'So kam das Set',
    pickPiece: 'Welches Teil möchtest du wechseln?',
    pieces: { tip: 'Spitze', barrel: 'Barrel', shaft: 'Schaft', flight: 'Flight' } as Record<PieceId, string>,
    fitting: (kind: string) => `Passend für: ${kind}`,
    isFitted: 'Angebaut',
    own: 'Gehört dir',
    versus: (name: string) => `Verglichen mit: ${name}`,
    barrelText: (grip: string, weight: string) => `Das Barrel gehört zum Set. Griff: ${grip}, ${weight}`,
    details: 'Werte im Einzelnen',
    kinds: { tip: 'Spitze', shaft: 'Schaft', flight: 'Flight' } as Record<PartKind, string>,
    parts: {
      nadelspitze: 'Nadelspitze', griffspitze: 'Griffspitze', kegelspitze: 'Kegelspitze',
      ringspitze: 'Ringspitze', stufenspitze: 'Stufenspitze',
      kurzschaft: 'Kurzer Schaft', langschaft: 'Langer Schaft', rillenschaft: 'Rillenschaft', perlenschaft: 'Perlenschaft', kelchschaft: 'Kelchschaft',
      breitfluegel: 'Breite Flügel', schmalfluegel: 'Schmale Flügel', tropfenfluegel: 'Tropfenflügel',
      fledermausfluegel: 'Fledermausflügel', rautenfluegel: 'Rautenflügel'
    } as Record<string, string>,
    shift: (up: string, down: string, n: number) => `+${n} ${up}, −${n} ${down}`,
    softTip: 'Am Automaten steckt immer eine Kunststoffspitze. Der Wert der Spitze gilt trotzdem.',
    buy: (price: string) => `Kaufen: ${price}`,
    missing: (price: string) => `${price}, dafür fehlen Münzen`,
    saved: 'Zusammenstellungen',
    slot: (n: number) => `Platz ${n}`,
    save: 'Merken',
    load: 'Anbauen',
    empty: 'leer',
    points: (free: number, all: number) => (all === 0 ? 'Ab Stufe 2 gibt es Schliffpunkte.' : `${free} von ${all} Schliffpunkten frei. Höchstens zwei je Wert, umlegen geht jederzeit.`),
    more: (name: string) => `${name} schleifen`,
    less: (name: string) => `Schliff von ${name} zurücknehmen`,
    finish: 'Veredelung',
    noFinish: 'So, wie es gebaut wurde',
    finishText: { gold: 'Warm glänzend wie ein Pokal', schwarzchrom: 'Dunkel und kühl', anlauf: 'Regenbogen wie heißer Stahl', kupfer: 'Rötlich, mit einem Hauch Grünspan', perlmutt: 'Schimmert wie eine Muschel', holz: 'Dunkle Eiche mit Maserung', lack: 'In der Farbe deines Flights' } as Record<FinishId, string>,
    noTrait: 'Dieses Set bleibt, wie es ist',
    strip: 'Alles zurück auf Original',
    tryOn: (name: string) => `${name} ist nur zur Ansicht angebaut.`,
    hits: (n: number) => (n === 1 ? 'Trefferbild mit einem Pfeil' : `Trefferbild mit ${n} Pfeilen`),
    off: (mm: number) => `Im Schnitt ${mm} mm am Ziel vorbei`,
    back: 'Zur Werkbank',
    finishes: { gold: 'Gold', schwarzchrom: 'Schwarzchrom', anlauf: 'Anlauffarben', kupfer: 'Kupfer', perlmutt: 'Perlmutt', holz: 'Holz', lack: 'Lack' } as Record<FinishId, string>,
    none: 'Keine',
    trait: 'Eigenart',
    traits: {
      zweiterAtem: ['Zweiter Atem', 'Nach einem Fehlwurf ist die Hand ruhiger'],
      magnetisch: ['Magnetisch', 'Prallt seltener ab'],
      fruehstarter: ['Frühstarter', 'Mehr Zeit beim ersten Dart einer Aufnahme'],
      schlussakt: ['Schlussakt', 'Ruhiger beim dritten Dart'],
      bullenauge: ['Bullenauge', 'Genauer und ruhiger beim Zielen aufs Bull'],
      doppelnase: ['Doppelnase', 'Genauer aufs Doppel, und ruhiger beim zweiten Versuch auf dasselbe Feld'],
      dauerlaeufer: ['Dauerläufer', 'Der Arm wird später müde, und in langen Legs bleibt die Hand ruhig'],
      gluecksbringer: ['Glücksbringer', 'Münzen für jedes Leg, das du gegen eine Figur gewinnst']
    } as Record<TraitId, readonly [string, string]>,
    traitWhen: {
      zweiterAtem: 'Nach einem Fehlwurf',
      magnetisch: 'Am Draht',
      fruehstarter: 'Beim ersten Dart',
      schlussakt: 'Beim dritten Dart',
      bullenauge: 'Beim Zielen aufs Bull',
      doppelnase: 'Beim Zielen aufs Doppel',
      dauerlaeufer: 'Ab der sechsten Aufnahme',
      gluecksbringer: 'Nach jedem gewonnenen Leg'
    } as Record<TraitId, string>,
    traitSpread: (now: number, before: number) => `Streuung ${versus(now, before, 1)} mm`,
    traitSway: (now: number, before: number) => `Schwanken ${versus(now, before, 1)} mm`,
    traitAgain: (now: number, before: number) => `Nach einem verfehlten Doppel: Schwanken ${versus(now, before, 1)} mm`,
    traitWindow: (now: number, before: number) => `${versus(now, before, 0)} ms Zeit zum Loslassen`,
    traitBounce: (percent: number) => `${percent} % weniger Abpraller`,
    traitTired: (seconds: number) => `Der Arm wird ${seconds.toLocaleString('de')} s später müde`,
    traitCoins: (coins: number) => `${coins} Münzen für jedes Leg gegen eine Figur`,
    traitIdle: { magnetisch: 'Bei deiner Wurfhilfe prallt nichts ab. Hier bringt sie dir gerade nichts.', fruehstarter: 'Bei deiner Wurfhilfe zählt das Timing nicht. Hier bringt sie dir gerade nichts.' } as Partial<Record<TraitId, string>>,
    traitLater: (text: string) => `Ab Set-Stufe 9: ${text}`,
    traitBetter: 'Verstärkt seit Set-Stufe 9',
    from: (level: number) => `Ab Stufe ${level}`,
    master: 'Meisterschliff',
    masterText: 'Dein Name auf dem Barrel, eine Leuchtspur im Flug und ein goldener Glanz beim Einstecken.',
    test: 'Probewurf',
    testText: 'Fünf Pfeile mit Trefferbild'
  },

  print: {
    form: 'Form',
    print: 'Druck',
    choose: 'Form oder Druck?',
    pick: 'Welches Muster?',
    stock: 'Original',
    colours: 'Farben',
    ground: 'Grund',
    main: 'Muster',
    letters: 'Deine Buchstaben',
    lettersHint: 'Bis zu drei',
    text: 'Der Druck ist nur fürs Auge, die Werte bleiben gleich.',
    tryOn: (name: string) => `${name} ist nur zur Ansicht aufgedruckt.`,
    onShop: 'Farben und Buchstaben wählst du an der Werkbank.',
    motifs: {
      streifen: 'Streifen', karo: 'Karo', sterne: 'Sterne', wellen: 'Wellen', herzen: 'Herzen', kleeblatt: 'Kleeblatt',
      flammen: 'Flammen', blitz: 'Blitz', anker: 'Anker', zielscheibe: 'Zielscheibe', krone: 'Krone', totenkopf: 'Totenkopf', pixel: '8-Bit'
    } as Record<PrintId, string>,
    inks: {
      schwarz: 'Schwarz', weiss: 'Weiß', rot: 'Rot', orange: 'Orange', gelb: 'Gelb', gruen: 'Grün',
      tuerkis: 'Türkis', blau: 'Blau', nacht: 'Nachtblau', violett: 'Violett', rosa: 'Rosa', gold: 'Gold', neonpink: 'Neonpink', neongruen: 'Neongrün', neonblau: 'Neonblau'
    } as Record<InkId, string>
  },

  knack: {
    count: (name: string, n: number) => `${name} wirkte bei ${n === 1 ? 'einem Dart' : `${n} Darts`}`
  },

  /** Was die Werte in Millimetern und Millisekunden bedeuten. */
  /** Vergleich nach einer gestiegenen Fertigkeit. */
  lift: {
    what: {
      auge: 'Zwei von drei Darts landen in diesem Kreis.', ruhe: 'So weit wandert dein Zielpunkt beim Halten.', arm: 'So viel tiefer landet ein Dart, der 20 ms zu spät kommt.',
      timing: 'So weit darfst du neben dem richtigen Moment liegen.', nerven: 'So weit schwankst du, wenn der Dart das Leg beenden kann.', ausdauer: 'So lange bleibt dein Arm frisch.'
    } as Record<SkillId, string>,
    unit: {
      auge: (n: number) => `${number(n, 1)}\u00a0mm`, ruhe: (n: number) => `${number(n, 1)}\u00a0mm`, arm: (n: number) => `${number(n, 1)}\u00a0mm`,
      timing: (n: number) => `${number(n, 1)}\u00a0ms`, nerven: (n: number) => `${number(n, 1)}\u00a0mm`, ausdauer: (n: number) => `${number(n, 1)}\u00a0s`
    } as Record<SkillId, (n: number) => string>,
    whole: (all: string) => `Ein Schritt ist klein. Alle sechs zusammen machen ${all} aus.`
  },
  patches: {
    title: 'Aufnäher',
    name: (skill: string, rank: number) => `${skill} in ${['Bronze', 'Silber', 'Gold'][rank - 1]}`,
    fresh: 'Neuer Aufnäher!',
    where: 'Hängt im Spielerbogen. Auf dem Shirt gibt es dafür einen Stern.',
    hint: 'Aufnäher gibt es ab Stufe 2, 4 und 6. Für jede Fertigkeit mit Aufnäher bekommt das Zeichen auf deinem Shirt einen Stern.'
  },
  lens: {
    spread: (now: number, before: number) => `Zwei von drei Darts landen im Umkreis von ${versus(now, before, 1)}\u00a0mm`,
    explain: 'wenn die Hand ruhig ist und du im richtigen Moment loslässt.',
    sway: (now: number, before: number) => `Deine Hand schwankt ${versus(now, before, 1)} mm`,
    window: (now: number, before: number) => `${versus(now, before, 0)} ms daneben sind egal`,
    slip: (now: number, before: number) => `20 ms zu spät: ${versus(now, before, 1)} mm tiefer`,
    idle: 'Zählt bei deiner Wurfhilfe „Ruhig“ nicht',
    stock: 'Gestrichelt: ohne deinen Ausbau',
    fitted: 'Gestrichelt: so, wie es jetzt gebaut ist',
    other: (name: string) => `Gestrichelt: ${name} in deiner Hand`
  },

  skills: {
    auge: ['Auge', 'Weniger Streuung'],
    ruhe: ['Ruhe', 'Weniger Schwanken'],
    arm: ['Arm', 'Schnellerer Pfeil'],
    timing: ['Timing', 'Mehr Zeit zum Loslassen'],
    nerven: ['Nerven', 'Ruhiger beim Schlusswurf'],
    ausdauer: ['Ausdauer', 'Der Arm wird später müde']
  } as Record<SkillId, readonly [string, string]>,

  sheet: {
    title: 'Spielerbogen',
    look: 'Aussehen ändern',
    favourite: 'Lieblingspfeil',
    noFavourite: 'Noch keiner',
    throws: (n: number) => (n === 1 ? '1 Wurf' : `${n.toLocaleString('de')} Würfe`),
    values: 'Werte mit diesem Pfeil',
    skills: 'Fertigkeiten',
    skillOf: (n: number) => `${n} von 6`,
    parts: 'Was möchtest du sehen?',
    tabs: { koennen: 'Können', talente: 'Talente', weg: 'Weg', pfeil: 'Pfeil' },
    web: 'Gefüllt sind deine Stufen. Die gestrichelte Linie zeigt, wie viel du für die nächste schon geübt hast.',
    how: 'So wirst du besser',
    howText: 'Bei Lotte trainiert jede Übung genau eine Fertigkeit. Sterne bringen Übungspunkte, genug Punkte heben die Stufe. Danach streust, schwankst oder verkrampfst du in jedem Match wirklich weniger.'
  },

  talents: {
    title: 'Talente',
    points: (n: number) => (n === 0 ? 'Alle drei Stufen gibt es einen Talentpunkt. Tipp einen Deckel an, um ihn umzudrehen.' : `${n === 1 ? 'Du hast einen Talentpunkt' : `Du hast ${n} Talentpunkte`} frei. Von jedem Deckel gilt immer nur eine Seite.`),
    learn: 'Nehmen',
    learned: 'Gelernt',
    locked: 'Kostet einen Talentpunkt',
    relearn: (price: number) => `Umlernen: ${price}`,
    relearnText: 'Kalle dreht den Deckel um, du gibst dafür eine Lokalrunde aus.',
    flip: (name: string, text: string, back: string) => `${name}: ${text}. Umdrehen zeigt ${back}`,
    atKalle: 'Talente umlernen',
    branches: { kneipe: 'Kneipe', buehne: 'Bühne', automat: 'Automat' } as Record<BranchId, string>,
    list: {
      auftragsbuch: ['Auftragsbuch', 'Vier Aufträge zugleich statt drei'],
      umtausch: ['Umtausch', 'Einmal am Tag einen Auftrag tauschen'],
      rabatt: ['Stammgast-Rabatt', 'Alles kostet 10 % weniger'],
      spendierhosen: ['Spendierhosen', 'Die erste Lokalrunde am Tag kostet die Hälfte'],
      tagwerk: ['Tagwerk', '10 Münzen mehr fürs Tagesziel'],
      nachschlag: ['Neu gewürfelt', 'Einmal am Tag ein anderes Tagesziel'],
      anschreiben: ['Anschreiben lassen', 'Alles kostet 10 % weniger'],
      lauf: ['Einen Lauf haben', 'Ab dem dritten Sieg in Folge je 15 Münzen extra'],
      heimspiel: ['Heimspiel', 'Überall Jubel, schon ab 80 Punkten'],
      auswaertsspiel: ['Auswärtsspiel', 'Alle jubeln dem Gegner zu, Siege zahlen 10 % mehr'],
      konfetti: ['Konfetti in der Tasche', 'Es regnet überall, wenn du gewinnst'],
      zeitlupe: ['Zeitlupe', 'Eine Wiederholung mehr, schon ab 140 Punkten'],
      rampensau: ['Rampensau', 'Lichtshow ab 140, 180 und hohe Finishes zahlen anderthalbfach'],
      turnierkasse: ['Turnierkasse', '100 Münzen mehr für den Pokal'],
      trinkgeld: ['Trinkgeld', '10 % mehr Münzen für Siege'],
      revanche: ['Revanche', 'Nach einer Niederlage zahlt der nächste Sieg gegen dieselbe Figur anderthalbfach'],
      langeLeitung: ['Lange Leitung', 'Mehr Zeit bei Bombe und Zeitdruck'],
      nachgluehen: ['Nachglühen', 'Lampen zum Merken leuchten länger'],
      zweiteChance: ['Zweite Chance', 'Im Jackpot bleibt einmal der halbe Topf'],
      bonusrunde: ['Bonusrunde', '25 % mehr Münzen in der Arcade-Liga']
    } as Record<TalentId, readonly [string, string]>
  }
};
