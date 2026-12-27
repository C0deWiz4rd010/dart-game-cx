import type { CareerMatch, Unlock } from '../../game/career/career';
import type { TierId } from '../../game/career/ladder';
import { avatarDe } from './avatar.de';
import { barDe } from './bar.de';
import { rpgDe } from './rpg.de';

const times = (n: number, single: string, many: string): string => (n === 1 ? single : `${n} ${many}`);

const tiers: Record<TierId, { name: string; text: string }> = {
  kneipe: { name: 'Kneipe', text: 'Einfach-Out, ein Leg. Schlag alle drei Stammgäste.' },
  verein: { name: 'Verein', text: 'Ab hier zählt zum Schluss nur ein Doppel.' },
  stadt: { name: 'Stadtmeisterschaft', text: 'Acht Spieler, drei Runden, ein Pokal. Rex gilt als Favorit.' }
};

const rounds: readonly string[] = ['Viertelfinale', 'Halbfinale', 'Finale'];

const rivalNames: Record<string, string> = { heinz: 'Heinz', mia: 'Mia', kalle: 'Kalle', bruno: 'Bruno', selma: 'Dr. Frost', rex: 'Rex' };

const outfitNames: Record<string, string> = Object.fromEntries(avatarDe.outfits.map((name, i) => [String(i), name]));
const gestureNames: Record<string, string> = {
  heinz: 'Mütze lüpfen', mia: 'Luftgitarre', kalle: 'Bauchklopfer', bruno: 'Muskeln zeigen', selma: 'Brille richten', rex: 'Große Verbeugung'
};

const decorNames: Record<string, string> = Object.fromEntries(Object.entries(barDe.shop.decor).map(([id, [name]]) => [id, name]));

/** Texte zu Karriere, Tagesziel, Erfolgen und Statistik. */
export const careerDe = {
  title: 'Karriere',
  tile: (tier: TierId) => tiers[tier].name,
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
  matchKind: { ladder: 'Match', cup: 'Turnier' } as Record<CareerMatch['kind'], string>,
  onTo: (name: string) => `Weiter gegen ${name}`,
  rematch: 'Revanche',
  toCareer: 'Zur Karriere',
  feats: (n: number) => `+${times(n, '1 Münze', 'Münzen')} für besondere Würfe`,
  newSet: (name: string) => `Neues Dart-Set: ${name}`,
  won: 'Gewonnen!',
  lost: 'Diesmal nicht. Du behältst alles, was du hast.',
  cup: {
    title: 'Stadtmeisterschaft',
    start: 'Turnier beginnen',
    again: 'Neues Turnier',
    rounds,
    next: (round: number) => `Weiter: ${rounds[round]}`,
    against: (name: string) => `Turnier gegen ${name}`,
    discard: {
      title: 'Turniermatch verwerfen?',
      text: 'Das zählt als Niederlage. Du scheidest aus dem Turnier aus.',
      confirm: 'Verwerfen',
      cancel: 'Behalten'
    },
    you: 'Du',
    open: 'offen',
    legs: (own: number, other: number) => `${own} zu ${other} Legs`,
    prize: (coins: number) => `Der Pokal bringt dazu ${coins} Münzen.`,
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
    kinds: { set: 'Dart-Sets', outfit: 'Outfits', geste: 'Jubel' } as Record<string, string>,
    buy: 'Kaufen',
    owned: 'Gehört dir',
    prize: 'Belohnung',
    tooExpensive: (missing: number) => `Dir fehlen noch ${times(missing, '1 Münze', 'Münzen')}`,
    needs: (needs: Unlock['needs']) =>
      needs === 'cup'
        ? 'Gewinne die Stadtmeisterschaft'
        : needs === 'liga'
          ? 'Schlag den DART-O-MAT in der Arcade-Liga'
        : needs in tiers
          ? `Ab Stufe ${tiers[needs as TierId].name}`
          : `Schlag zuerst ${rivalNames[needs]}`
  },
  /** Namen der Dart-Sets stehen bei den Sets selbst, hier ergibt ihre Kennung `null`. */
  unlockName: (id: string): string | null => {
    const [kind, key] = id.split(':');
    return ({ outfit: outfitNames, geste: gestureNames, deko: decorNames, teil: rpgDe.bench.parts } as Record<string, Record<string, string> | undefined>)[kind]?.[key] ?? null;
  },
  daily: {
    title: 'Tagesziel',
    reached: (coins: number) => `Tagesziel geschafft: +${coins} Münzen`,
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
  stats: {
    title: 'Statistik',
    tile: 'Schnitt, Bestwerte und Orden',
    averageText: 'Punkte im Schnitt mit drei Darts',
    trend: (n: number) => `Schnitt ${n === 1 ? 'des letzten Legs' : `der letzten ${n} Legs`}. Gefüllt heißt gewonnen.`,
    trendText: (values: number[]) => `Verlauf des Schnitts, ältestes Leg zuerst: ${values.join(', ')}`,
    won: 'gewonnen',
    lost: 'nicht gewonnen',
    ofLegs: (won: number, all: number) => `${won} von ${all}`,
    solved: (n: number) => `${n} von 10 geschafft`,
    played: (n: number, won: number) => `${n}-mal gespielt${won > 0 ? `, ${won}-mal gewonnen` : ''}`,
    bests: 'Bestwerte',
    modes: 'Spiele',
    start: 'Gegner wählen',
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
