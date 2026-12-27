import type { LevelProgress } from '../../game/rpg/setLevel';
import type { PartKind } from '../../game/rpg/parts';
import type { BranchId, TalentId } from '../../game/rpg/player';
import type { FinishId, SkillId, StatId, TraitId } from '../../game/rpg/state';

/** „3,4 statt 4,0“, ohne Unterschied nur die eine Zahl. */
const versus = (now: number, before: number, digits: number): string => {
  const [a, b] = [now, before].map((n) => n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits }));
  return a === b ? a : `${a} statt ${b}`;
};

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
    kinds: { tip: 'Spitze', shaft: 'Schaft', flight: 'Flight' } as Record<PartKind, string>,
    parts: {
      nadelspitze: 'Nadelspitze', griffspitze: 'Griffspitze', kegelspitze: 'Kegelspitze',
      kurzschaft: 'Kurzer Schaft', langschaft: 'Langer Schaft', rillenschaft: 'Rillenschaft',
      breitfluegel: 'Breite Flügel', schmalfluegel: 'Schmale Flügel', tropfenfluegel: 'Tropfenflügel'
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
    finishText: { gold: 'Warm glänzend wie ein Pokal', schwarzchrom: 'Dunkel und kühl', anlauf: 'Regenbogen wie heißer Stahl' } as Record<FinishId, string>,
    noTrait: 'Dieses Set bleibt, wie es ist',
    strip: 'Alles zurück auf Original',
    tryOn: (name: string) => `${name} ist nur zur Ansicht angebaut.`,
    hits: (n: number) => (n === 1 ? 'Trefferbild mit einem Pfeil' : `Trefferbild mit ${n} Pfeilen`),
    off: (mm: number) => `Im Schnitt ${mm} mm am Ziel vorbei`,
    back: 'Zur Werkbank',
    finishes: { gold: 'Gold', schwarzchrom: 'Schwarzchrom', anlauf: 'Anlauffarben' } as Record<FinishId, string>,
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
    masterText: 'Dein Name auf dem Barrel, eine Leuchtspur im Flug und ein eigener Klang.',
    test: 'Probewurf',
    testText: 'Fünf Pfeile mit Trefferbild'
  },

  knack: {
    count: (name: string, n: number) => `${name} wirkte bei ${n === 1 ? 'einem Dart' : `${n} Darts`}`
  },

  /** Was die Werte in Millimetern und Millisekunden bedeuten. */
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
    skillOf: (n: number) => `${n} von 6`
  },

  talents: {
    title: 'Talente',
    points: (n: number) => (n === 0 ? 'Alle drei Stufen gibt es einen Talentpunkt.' : n === 1 ? 'Du hast einen Talentpunkt frei.' : `Du hast ${n} Talentpunkte frei.`),
    learn: 'Lernen',
    learned: 'Gelernt',
    branches: { kneipe: 'Kneipe', buehne: 'Bühne', automat: 'Automat' } as Record<BranchId, string>,
    list: {
      rabatt: ['Stammgast-Rabatt', 'Alles kostet 10 % weniger'],
      trinkgeld: ['Trinkgeld', '10 % mehr Münzen für Siege'],
      tagwerk: ['Tagwerk', '15 Münzen mehr fürs Tagesziel'],
      anschreiben: ['Anschreiben lassen', 'Noch einmal 10 % weniger'],
      rampensau: ['Rampensau', '180 und hohe Finishes zahlen anderthalbfach'],
      konfetti: ['Konfetti in der Tasche', 'Es regnet überall, wenn du gewinnst'],
      turnierkasse: ['Turnierkasse', '100 Münzen mehr für den Pokal'],
      heimspiel: ['Heimspiel', 'Das Publikum jubelt schon ab 80 Punkten'],
      bonusrunde: ['Bonusrunde', '25 % mehr Münzen in der Arcade-Liga'],
      langeLeitung: ['Lange Leitung', 'Mehr Zeit bei Bombe und Zeitdruck'],
      nachgluehen: ['Nachglühen', 'Lampen zum Merken leuchten länger'],
      zweiteChance: ['Zweite Chance', 'Im Jackpot bleibt einmal der halbe Topf']
    } as Record<TalentId, readonly [string, string]>
  }
};
