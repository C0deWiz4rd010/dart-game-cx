import type { CareerMatch, Unlock } from '../../game/career/career';
import type { TierId } from '../../game/career/ladder';
import type { MotifId } from '../../game/darts/catalogue';

const times = (n: number, single: string, many: string): string => (n === 1 ? single : `${n} ${many}`);

const tiers: Record<TierId, { name: string; text: string }> = {
  kneipe: { name: 'Kneipe', text: 'Einfach-Out, ein Leg. Schlag alle drei Stammgäste.' },
  verein: { name: 'Verein', text: 'Ab hier zählt zum Schluss nur ein Doppel. Zwei Legs zum Sieg.' },
  stadt: { name: 'Stadtmeisterschaft', text: 'Acht Spieler, drei Runden, ein Pokal. Rex gilt als Favorit.' }
};

const rivalNames: Record<string, string> = { heinz: 'Heinz', mia: 'Mia', kalle: 'Kalle', bruno: 'Bruno', selma: 'Dr. Frost', rex: 'Rex' };

const flightNames: Record<MotifId, string> = {
  stripes: 'Streifen', rays: 'Strahlen', waves: 'Wellen', lightning: 'Blitz', honeycomb: 'Waben', gears: 'Zahnräder',
  leaves: 'Blätter', stars: 'Sterne', scales: 'Schuppen', flames: 'Flammen', circuit: 'Schaltkreis', feather: 'Feder', crown: 'Krone'
};
const outfitNames: Record<string, string> = { '0': 'Erstes Outfit', '1': 'Zweites Outfit', '2': 'Drittes Outfit' };
const gestureNames: Record<string, string> = {
  heinz: 'Mütze lüpfen', mia: 'Luftgitarre', kalle: 'Bauchklopfer', bruno: 'Muskeln zeigen', selma: 'Brille richten', rex: 'Große Verbeugung'
};

/** Texte zu Karriere, Tagesziel, Erfolgen und Statistik. */
export const careerDe = {
  title: 'Karriere',
  tiers,
  tierUp: (tier: TierId) => `Aufstieg: ${tiers[tier].name}`,
  coins: (n: number) => times(n, '1 Münze', 'Münzen'),
  earned: (n: number) => `+${times(n, '1 Münze', 'Münzen')}`,
  strength: (n: number) => `Schnitt ${n}`,
  growth: (n: number) => `+${n} stärker als beim ersten Mal`,
  matchKind: { ladder: 'Match', cup: 'Turnier' } as Record<CareerMatch['kind'], string>,
  rematch: 'Revanche',
  won: 'Gewonnen!',
  lost: 'Diesmal nicht. Du behältst alles, was du hast.',
  cup: {
    title: 'Stadtmeisterschaft',
    start: 'Turnier beginnen',
    again: 'Neues Turnier',
    rounds: ['Viertelfinale', 'Halbfinale', 'Finale'] as readonly string[],
    you: 'Du',
    won: 'Du bist Stadtmeister!',
    lost: (champion: string) => `Ausgeschieden. Den Pokal holt ${champion}.`,
    trophies: (n: number) => times(n, '1 Pokal', 'Pokale')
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
    ronny: 'Hält sich für den nächsten Rex. Die Frisur stimmt schon.'
  } as Record<string, string>,
  shop: {
    title: 'Freischalten',
    kinds: { set: 'Dart-Sets', flight: 'Flights', outfit: 'Outfits', geste: 'Jubel' } as Record<string, string>,
    buy: 'Kaufen',
    owned: 'Gehört dir',
    prize: 'Belohnung',
    tooExpensive: (missing: number) => `Dir fehlen noch ${times(missing, '1 Münze', 'Münzen')}`,
    needs: (needs: Unlock['needs']) =>
      needs === 'cup'
        ? 'Gewinne die Stadtmeisterschaft'
        : needs in tiers
          ? `Ab Stufe ${tiers[needs as TierId].name}`
          : `Schlag zuerst ${rivalNames[needs]}`
  },
  /** Namen der Dart-Sets stehen bei den Sets selbst, hier ergibt ihre Kennung `null`. */
  unlockName: (id: string): string | null => {
    const [kind, key] = id.split(':');
    return ({ flight: flightNames, outfit: outfitNames, geste: gestureNames } as Record<string, Record<string, string> | undefined>)[kind]?.[key] ?? null;
  },
  daily: {
    title: 'Tagesziel',
    done: 'Geschafft! Morgen wartet das nächste.',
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
  achievements: {
    title: 'Erfolge',
    count: (n: number, all: number) => `${n} von ${all}`,
    list: {
      erstesLeg: ['Erstes Leg', 'Gewinne ein Leg gegen einen Gegner'],
      hunderter: ['Dreistellig', 'Wirf 100 Punkte oder mehr in einer Aufnahme'],
      erste180: ['Einhundertachtzig!', 'Wirf dreimal Triple 20 in einer Aufnahme'],
      hohesFinish: ['Hohes Finish', 'Checke 100 oder mehr aus'],
      tausendDarts: ['Warmer Arm', 'Wirf 1.000 Darts in X01-Spielen'],
      fuenfzigLegs: ['Dauerbrenner', 'Gewinne 50 Legs'],
      stammgast: ['Stammgast', 'Schlag alle Gegner in der Kneipe'],
      vereinsmeister: ['Vereinsmeister', 'Schlag Bruno und Dr. Frost'],
      stadtmeister: ['Stadtmeister', 'Gewinne die Stadtmeisterschaft'],
      revanche: ['Doppelt hält besser', 'Schlag denselben Gegner zweimal']
    } as Record<string, readonly [name: string, text: string]>
  },
  stats: {
    title: 'Statistik',
    average: 'Schnitt',
    darts: 'Darts',
    legs: 'Legs gewonnen',
    finishRate: 'Finish-Quote',
    count180: '180er',
    highestVisit: 'Höchste Aufnahme',
    highestCheckout: 'Höchstes Finish',
    busts: 'Überworfen',
    bounces: 'Abpraller',
    empty: 'Noch keine Würfe. Spiel ein Leg, dann füllt sich die Seite.'
  }
};
