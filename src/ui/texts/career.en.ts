import type { Text } from '../../i18n/lang';
import type { careerDe } from './career.de';
import type { CareerMatch, Unlock } from '../../game/career/career';
import type { Finding } from '../../game/career/grouping';
import type { CupKind } from '../../game/career/cup';
import type { TierId } from '../../game/career/ladder';
import { avatarEn } from './avatar.en';
import { barEn } from './bar.en';
import { hallEn } from './hall.en';
import { rpgEn } from './rpg.en';

const times = (n: number, single: string, many: string): string => (n === 1 ? single : `${n} ${many}`);

const tiers: Record<TierId, { name: string; text: string }> = {
  kneipe: { name: 'Kneipe', text: 'Einfach-Out, ein Leg. Schlag alle drei Stammgäste.' },
  verein: { name: 'Verein', text: 'Ab hier zählt zum Schluss nur ein Doppel.' },
  stadt: { name: 'Stadtmeisterschaft', text: 'Acht Spieler, drei Runden, ein Pokal. Rex gilt als Favorit.' }
};

/** Worte, die in beiden Turnieren verschieden sind. */
const cups: Record<CupKind, { title: string; about: string; start: string; again: string; rounds: readonly string[]; won: string; lost: (champion: string) => string; trophies: (n: number) => string }> = {
  stadt: {
    title: 'Stadtmeisterschaft',
    about: 'Acht Spieler, drei Runden in der Stadthalle',
    start: 'Turnier beginnen',
    again: 'Neues Turnier',
    rounds: ['Viertelfinale', 'Halbfinale', 'Finale'],
    won: 'Du bist Stadtmeister!',
    lost: (champion) => `Ausgeschieden. Den Pokal holt ${champion}.`,
    trophies: (n) => times(n, '1 Pokal', 'Pokale')
  },
  krone: {
    title: 'Kronenmeisterschaft',
    about: '16 Spieler, vier Runden im Kronenpalast',
    start: 'Um die Krone spielen',
    again: 'Neue Kronenmeisterschaft',
    rounds: ['Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'],
    won: 'Du trägst die Krone!',
    lost: (champion) => `Ausgeschieden. Die Krone geht an ${champion}.`,
    trophies: (n) => times(n, '1 Krone', 'Kronen')
  }
};

const rivalNames: Record<string, string> = { heinz: 'Heinz', mia: 'Mia', kalle: 'Kalle', bruno: 'Bruno', selma: 'Dr. Frost', rex: 'Rex' };

const outfitNames: Record<string, string> = Object.fromEntries(avatarEn.outfits.map((name, i) => [String(i), name]));
const gestureNames: Record<string, string> = {
  heinz: 'Mütze lüpfen', mia: 'Luftgitarre', kalle: 'Bauchklopfer', bruno: 'Muskeln zeigen', selma: 'Brille richten', rex: 'Große Verbeugung', lotte: 'Robotertanz'
};

const decorNames: Record<string, string> = Object.fromEntries(Object.entries(barEn.shop.decor).map(([id, [name]]) => [id, name]));

/** Texte zu Karriere, Tagesziel, Erfolgen und Statistik. */
export const careerEn: Text<typeof careerDe> = {
  title: 'Karriere',
  tile: (tier: TierId) => tiers[tier].name,
  /** Kurz genug für eine Zeile auf dem kleinen Schild. */
  poster: { kneipe: 'In der Kneipe', verein: 'Im Verein', stadt: 'Stadtpokal' } as Record<TierId, string>,
  against: (name: string) => `Karriere gegen ${name}`,
  steps: 'Stufen',
  progress: (n: number, all: number) => `${n} von ${all} geschlagen`,
  passed: 'Geschafft',
  ahead: 'Noch nicht erreicht',
  opponent: 'Gegner',
  beaten: (n: number) => (n === 1 ? 'Einmal geschlagen' : `${n}-mal geschlagen`),
  rules: (start: number, out: string, legs: number) => `${start}, ${out}, ${legs === 1 ? 'ein Leg' : `${legs} Legs zum Sieg`}`,
  reward: (win: number, loss: number) => `Sieg ${times(win, '1 Münze', 'Münzen')}, Niederlage ${loss}`,
  worn: 'Oft geschlagen, deshalb gibt es weniger. Neue Gegner und das Turnier zahlen voll.',
  play: (name: string) => `Gegen ${name} antreten`,
  goOn: (name: string) => `Gegen ${name} weiterspielen`,
  spend: 'Deine Darts',
  tiers,
  tierUp: (tier: TierId) => `Aufstieg: ${tiers[tier].name}`,
  /** Was am Aufstieg neu ist und wo man es üben kann. */
  tierHint: { verein: 'Neu: Das Leg endet auf einem Doppel. Heinz und die Übung „Letzter Pfeil“ sind gut zum Üben.', stadt: 'Neu: 501 Punkte. Im Turnier wartet am Ende Rex.' } as Partial<Record<TierId, string>>,
  coins: (n: number) => times(n, '1 Münze', 'Münzen'),
  earned: (n: number) => `+${times(n, '1 Münze', 'Münzen')}`,
  strength: (n: number) => `Schnitt ${n}`,
  growth: (n: number) => `+${n} stärker als beim ersten Mal`,
  matchKind: { ladder: 'Match', cup: 'Turnier', card: 'Revanche', season: 'Liga', feud: 'Duell', tale: 'Geschichte' } as Record<CareerMatch['kind'], string>,
  onTo: (name: string) => `Weiter gegen ${name}`,
  rematch: 'Revanche',
  toCareer: 'Zur Karriere',
  feats: (n: number) => `+${times(n, '1 Münze', 'Münzen')} für besondere Würfe`,
  newSet: (name: string) => `Neues Dart-Set: ${name}`,
  won: 'Gewonnen!',
  lost: 'Diesmal nicht. Du behältst alles, was du hast.',
  cups,
  crownAhead: 'Erst Stadtmeister werden',
  cup: {
    both: 'Turniere',
    next: (round: string) => `Weiter: ${round}`,
    against: (name: string) => `Turnier gegen ${name}`,
    discard: {
      title: 'Turniermatch abwischen?',
      text: 'Das zählt als Niederlage. Du scheidest aus dem Turnier aus.',
      confirm: 'Abwischen',
      cancel: 'Stehen lassen'
    },
    you: 'Du',
    open: 'offen',
    legs: (own: number, other: number) => `${own} zu ${other} Legs`,
    prize: (coins: number) => `Der Pokal bringt dazu ${coins} Münzen.`,
    /** Preisgeld auf dem Startknopf. */
    pot: (coins: number) => times(coins, '1 Münze', 'Münzen')
  },
  /** Vorstellung der Gegner und Turniergäste. */
  opponents: {
    heinz: 'Lässt sich von nichts aus der Ruhe bringen.',
    mia: 'Mal genial, mal daneben. Wirft, ohne lange zu fackeln.',
    kalle: 'Zielt immer auf die Triple 20, komme, was wolle.',
    bruno: 'Laut und kräftig, aber auf Doppel wird er nervös.',
    selma: 'Spielt streng nach Lehrbuch.',
    rex: 'Der Favorit. Unter Druck wird er noch besser.',
    paul: 'Heinz’ kleiner Bruder. Genauso ruhig, etwas treffsicherer.',
    jule: 'Hat Mia das Werfen beigebracht und lässt sie das spüren.',
    uwe: 'Kalles Kegelbruder. Kommt eigentlich nur wegen der Frikadellen.',
    joerg: 'Schleppt tagsüber Klaviere und wirft abends genauso.',
    gerda: 'Führt seit zwanzig Jahren die Vereinskasse und kein Dart fehlt.',
    ronny: 'Hält sich für den nächsten Rex. Die Frisur stimmt schon.',
    willi: 'Hat schon geworfen, als die Scheibe noch ein Fassboden war.',
    pia: 'Überträgt jedes Match live. Du bist also gerade auf Sendung.',
    enno: 'Kommt vom Hafen und hat Zeit. Sehr viel Zeit.',
    violetta: 'Macht aus jeder Aufnahme eine Vorstellung.',
    buchhalter: 'Hat dein Finish schon ausgerechnet, bevor du geworfen hast.',
    kron: 'Fünfmal Kronenmeister. Schlagen konnte ihn hier noch niemand.'
  } as Record<string, string>,
  shop: {
    title: 'Freischalten',
    kinds: { set: 'Dart-Sets', outfit: 'Outfits', geste: 'Jubel' } as Record<string, string>,
    buy: 'Kaufen',
    owned: 'Gehört dir',
    prize: 'Belohnung',
    tooExpensive: (missing: number) => `Dir fehlen noch ${times(missing, '1 Münze', 'Münzen')}`,
    needs: (needs: Unlock['needs']) =>
      needs === 'cup'
        ? 'Gewinne die Stadtmeisterschaft'
        : needs === 'krone'
          ? 'Gewinne die Kronenmeisterschaft'
        : needs === 'liga'
          ? 'Schlag den DART-O-MAT in der Arcade-Liga'
        : needs === 'gast'
        ? 'Hör dir die Geschichte eines Stammgasts bis zum Ende an'
        : needs === 'tale'
          ? 'Rette den Pfeil im Kneipenbuch'
        : needs === 'lose'
          ? hallEn.prizes.only
        : needs in tiers
          ? `Ab Stufe ${tiers[needs as TierId].name}`
          : `Schlag zuerst ${rivalNames[needs]}`
  },
  /** Namen der Dart-Sets stehen bei den Sets selbst, hier ergibt ihre Kennung `null`. */
  unlockName: (id: string): string | null => {
    const [kind, key] = id.split(':');
    return ({ outfit: outfitNames, geste: gestureNames, deko: decorNames, teil: rpgEn.bench.parts, druck: rpgEn.print.motifs, farbe: { neon: hallEn.prizes.list['farbe:neon'][0] } } as Record<string, Record<string, string> | undefined>)[kind]?.[key] ?? null;
  },
  daily: {
    title: 'Tagesziel',
    cheer: 'Tagesziel geschafft!',
    reached: (coins: number) => `Tagesziel geschafft: +${coins} Münzen`,
    done: 'Geschafft! Morgen wartet das nächste.',
    swap: 'Neu würfeln',
    progress: (n: number, target: number) => `${n} von ${target}`,
    goals: {
      triples: 'Triff 8 Triples',
      doppel: 'Triff 6 Doppel',
      bull: 'Triff 4-mal das Bull, innen oder außen',
      zwanziger: 'Triff 20-mal die 20, egal in welchem Ring',
      sechziger: 'Wirf 5 Aufnahmen mit mindestens 60 Punkten',
      hunderter: 'Wirf eine Aufnahme mit mindestens 100 Punkten',
      finish: 'Checke 2-mal aus',
      sieg: 'Gewinne ein Match gegen einen Gegner'
    } as Record<string, string>
  },
  stats: {
    title: 'Statistik',
    tabs: { overview: 'Überblick', throws: 'Würfe', chronicle: 'Chronik' },
    tile: 'Schnitt, Bestwerte und Orden',
    gauges: { average: 'Schnitt mit drei Darts', finish: 'Finish-Quote', legs: 'Legs gewonnen' },
    units: { points: 'Punkte', percent: 'Prozent' },
    ofFinishes: (hit: number, all: number) => `${hit} von ${all} ${all === 1 ? 'Dart' : 'Darts'}`,
    trend: (n: number, start: number) => `Schnitt der letzten ${n} Legs in ${start}. Gefüllt heißt gewonnen.`,
    trendOf: 'Schnitt je Leg in',
    leg: (back: number, average: string, won: boolean) => `${back === 0 ? 'Letztes Leg' : back === 1 ? 'Vorletztes Leg' : `Vor ${back} Legs`}: ${average}, ${won ? 'gewonnen' : 'nicht gewonnen'}`,
    rings: { S: 'Einfach', T: 'Triple', D: 'Doppel', B: 'Bull' },
    ringTitle: 'Wo deine Darts stecken',
    ringText: (n: number) => `${n.toLocaleString('en-GB')} Treffer auf der Scheibe und am Automaten`,
    modesText: 'Dunkel heißt gewonnen',
    trendText: (values: number[]) => `Verlauf des Schnitts, ältestes Leg zuerst: ${values.join(', ')}`,
    ofLegs: (won: number, all: number) => `${won} von ${all}`,
    solved: (n: number) => `${n} von 10 geschafft`,
    played: (n: number, won: number) => `${n}-mal${won > 0 ? `, ${won} gewonnen` : ''}`,
    bests: 'Bestwerte',
    modes: 'Spiele',
    start: 'Gegner wählen',
    average: 'Schnitt',
    darts: 'Darts',
    count180: '180er',
    highestVisit: 'Höchste Aufnahme',
    highestCheckout: 'Höchstes Finish',
    busts: 'Überworfen',
    bounces: 'Abpraller',
    empty: 'Noch keine Würfe. Spiel ein Leg, dann füllt sich die Seite.'
  },

  /** Dein Wurfbild auf der Statistikseite. */
  group: {
    title: 'Dein Wurfbild',
    text: (mm: number, n: number) => `Wurfbild aus ${n} Darts: Zwei von drei landen im Umkreis von ${mm} mm.`,
    size: (mm: number) => `${mm} mm Umkreis`,
    explain: 'Hier landen zwei von drei Darts, wenn du auf die Mitte zielst.',
    month: (name: string, n: number) => `${name}, ${n.toLocaleString('en-GB')} Darts`,
    wait: (n: number) => `Noch ${times(n, 'ein Dart', 'Darts')} im Spiel, dann siehst du hier, wie eng du wirfst.`,
    says: (finding: Finding): string => {
      const mm = 'mm' in finding ? Math.round(finding.mm) : 0;
      switch (finding.key) {
        case 'low':
          return `Deine Darts landen im Schnitt ${mm} mm zu tief. Lass einen Tick früher los, dann passt es.`;
        case 'high':
          return `Im Schnitt liegst du ${mm} mm zu hoch. Warte beim Loslassen einen Tick länger.`;
        case 'left':
          return `Du ziehst ${mm} mm nach links. Ziel etwas weiter rechts.`;
        case 'right':
          return `Du ziehst ${mm} mm nach rechts. Ziel etwas weiter links.`;
        case 'tall':
          return 'Zur Seite wirfst du sauber, nur die Höhe schwankt. Das liegt am Loslassen, nicht am Zielen.';
        case 'tighter':
          return `Letztes Mal waren es noch ${Math.round(finding.was)} mm Umkreis, jetzt nur ${mm}. Das Üben lohnt sich!`;
        case 'wider':
          return `Zuletzt lagst du enger beisammen, da waren es ${Math.round(finding.was)} mm. Lass dir beim Zielen mehr Zeit.`;
      }
    }
  }
};
