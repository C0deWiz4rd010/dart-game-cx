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
  kneipe: { name: 'Pub', text: 'Single out, one leg. Beat all three regulars.' },
  verein: { name: 'Club', text: 'From here on, only a double will finish it.' },
  stadt: { name: 'Town Championship', text: 'Eight players, three rounds, one cup. Rex is the favourite.' }
};

/** Worte, die in beiden Turnieren verschieden sind. */
const cups: Record<CupKind, { title: string; about: string; start: string; again: string; rounds: readonly string[]; won: string; lost: (champion: string) => string; trophies: (n: number) => string }> = {
  stadt: {
    title: 'Town Championship',
    about: 'Eight players, three rounds at the Town Hall',
    start: 'Start tournament',
    again: 'New tournament',
    rounds: ['Quarter-final', 'Semi-final', 'Final'],
    won: 'You’re town champion!',
    lost: (champion) => `Knocked out. The cup goes to ${champion}.`,
    trophies: (n) => times(n, '1 cup', 'cups')
  },
  krone: {
    title: 'Crown Championship',
    about: '16 players, four rounds at Crown Palace',
    start: 'Play for the crown',
    again: 'New Crown Championship',
    rounds: ['Last 16', 'Quarter-final', 'Semi-final', 'Final'],
    won: 'The crown is yours!',
    lost: (champion) => `Knocked out. The crown goes to ${champion}.`,
    trophies: (n) => times(n, '1 crown', 'crowns')
  }
};

const rivalNames: Record<string, string> = { heinz: 'Harry', mia: 'Mia', kalle: 'Charlie', bruno: 'Barney', selma: 'Dr Frost', rex: 'Rex' };

const outfitNames: Record<string, string> = Object.fromEntries(avatarEn.outfits.map((name, i) => [String(i), name]));
const gestureNames: Record<string, string> = {
  heinz: 'Tip of the cap', mia: 'Air guitar', kalle: 'Belly pat', bruno: 'Big muscles', selma: 'Specs adjust', rex: 'Grand bow', lotte: 'Robot dance'
};

const decorNames: Record<string, string> = Object.fromEntries(Object.entries(barEn.shop.decor).map(([id, [name]]) => [id, name]));

/** Texte zu Karriere, Tagesziel, Erfolgen und Statistik. */
export const careerEn: Text<typeof careerDe> = {
  title: 'Career',
  tile: (tier: TierId) => tiers[tier].name,
  /** Kurz genug für eine Zeile auf dem kleinen Schild. */
  poster: { kneipe: 'Down the pub', verein: 'At the club', stadt: 'Town Cup' } as Record<TierId, string>,
  against: (name: string) => `Career match against ${name}`,
  steps: 'Levels',
  progress: (n: number, all: number) => `${n} of ${all} beaten`,
  passed: 'Done',
  ahead: 'Not there yet',
  opponent: 'Opponent',
  beaten: (n: number) => (n === 1 ? 'Beaten once' : n === 2 ? 'Beaten twice' : `Beaten ${n} times`),
  rules: (start: number, out: string, legs: number) => `${start}, ${out}, ${legs === 1 ? 'one leg' : `first to ${legs} legs`}`,
  reward: (win: number, loss: number) => `Win ${times(win, '1 coin', 'coins')}, lose ${loss}`,
  worn: 'You’ve beaten this one a lot, so it pays less. New faces and the cup pay in full.',
  play: (name: string) => `Take on ${name}`,
  goOn: (name: string) => `Carry on against ${name}`,
  spend: 'Your darts',
  tiers,
  tierUp: (tier: TierId) => `Step up: ${tiers[tier].name}`,
  /** Was am Aufstieg neu ist und wo man es üben kann. */
  tierHint: { verein: 'New: a leg now ends on a double. Harry and the ‘Last Dart’ drill are good practice.', stadt: 'New: 501 points. Rex is waiting at the end of the cup.' } as Partial<Record<TierId, string>>,
  coins: (n: number) => times(n, '1 coin', 'coins'),
  earned: (n: number) => `+${times(n, '1 coin', 'coins')}`,
  strength: (n: number) => `Average ${n}`,
  growth: (n: number) => `+${n} stronger than first time`,
  matchKind: { ladder: 'Match', cup: 'Cup', card: 'Rematch', season: 'League', feud: 'Grudge', tale: 'Story' } as Record<CareerMatch['kind'], string>,
  onTo: (name: string) => `On to ${name}`,
  rematch: 'Rematch',
  toCareer: 'To Career',
  feats: (n: number) => `+${times(n, '1 coin', 'coins')} for fancy throwing`,
  newSet: (name: string) => `New dart set: ${name}`,
  won: 'You won!',
  lost: 'Not this time. You keep everything you’ve got.',
  cups,
  crownAhead: 'Win the Town Cup first',
  cup: {
    both: 'Tournaments',
    next: (round: string) => `Next: ${round}`,
    against: (name: string) => `Cup match against ${name}`,
    discard: {
      title: 'Forfeit the cup match?',
      text: 'That counts as a loss and you’re out. Otherwise just leave it, you can carry on any time.',
      confirm: 'Forfeit',
      cancel: 'Finish later'
    },
    you: 'You',
    open: 'to play',
    legs: (own: number, other: number) => `${own} legs to ${other}`,
    prize: (coins: number) => `The cup also brings you ${times(coins, '1 coin', 'coins')}.`,
    /** Preisgeld auf dem Startknopf. */
    pot: (coins: number) => times(coins, '1 coin', 'coins')
  },
  /** Vorstellung der Gegner und Turniergäste. */
  opponents: {
    heinz: 'Nothing on earth can rattle him.',
    mia: 'Brilliant one minute, miles off the next. Never hangs about.',
    kalle: 'Always goes for treble 20, come what may.',
    bruno: 'Loud and strong, but goes all wobbly on a double.',
    selma: 'Plays strictly by the book.',
    rex: 'The favourite. Gets even better under pressure.',
    paul: 'Harry’s little brother. Just as calm, a bit more accurate.',
    jule: 'Taught Mia to throw and never lets her forget it.',
    uwe: 'Charlie’s skittles mate. Really only here for the pork pies.',
    joerg: 'Shifts pianos all day and throws much the same at night.',
    gerda: 'Club treasurer for twenty years. Not one dart unaccounted for.',
    ronny: 'Reckons he’s the next Rex. He’s got the hair, at least.',
    willi: 'Was throwing back when the board was the end of a barrel.',
    pia: 'Streams every match live. So yes, you’re on air right now.',
    enno: 'Up from the harbour, with time on his hands. Lots of time.',
    violetta: 'Turns every visit into a performance.',
    buchhalter: 'Has worked out your finish before you’ve even thrown.',
    kron: 'Five times Crown champion. Nobody here has ever beaten him.'
  } as Record<string, string>,
  shop: {
    title: 'Unlock',
    kinds: { set: 'Dart sets', outfit: 'Outfits', geste: 'Cheers' } as Record<string, string>,
    buy: 'Buy',
    owned: 'Yours',
    prize: 'Reward',
    tooExpensive: (missing: number) => `You need ${times(missing, '1 more coin', 'more coins')}`,
    needs: (needs: Unlock['needs']) =>
      needs === 'cup'
        ? 'Win the Town Championship'
        : needs === 'krone'
          ? 'Win the Crown Championship'
        : needs === 'liga'
          ? 'Beat the DART-O-MATIC in the Arcade League'
        : needs === 'gast'
        ? 'Hear one of the regulars’ stories right to the end'
        : needs === 'tale'
          ? 'Save the Arrow in the pub book'
        : needs === 'lose'
          ? hallEn.prizes.only
        : needs in tiers
          ? `Unlocks at ${tiers[needs as TierId].name} level`
          : `Beat ${rivalNames[needs]} first`
  },
  /** Namen der Dart-Sets stehen bei den Sets selbst, hier ergibt ihre Kennung `null`. */
  unlockName: (id: string): string | null => {
    const [kind, key] = id.split(':');
    return ({ outfit: outfitNames, geste: gestureNames, deko: decorNames, teil: rpgEn.bench.parts, druck: rpgEn.print.motifs, farbe: { neon: hallEn.prizes.list['farbe:neon'][0] } } as Record<string, Record<string, string> | undefined>)[kind]?.[key] ?? null;
  },
  daily: {
    title: 'Daily goal',
    cheer: 'Daily goal done!',
    reached: (coins: number) => `Daily goal done: +${times(coins, '1 coin', 'coins')}`,
    done: 'Done! A new one’s waiting tomorrow.',
    swap: 'Roll again',
    progress: (n: number, target: number) => `${n} of ${target}`,
    goals: {
      triples: 'Hit 8 trebles',
      doppel: 'Hit 6 doubles',
      bull: 'Hit the bull 4 times, inner or outer',
      zwanziger: 'Hit the 20 twenty times, any ring',
      sechziger: 'Throw 5 visits of 60 or more',
      hunderter: 'Throw one visit of 100 or more',
      finish: 'Check out twice',
      sieg: 'Win a match against an opponent'
    } as Record<string, string>
  },
  stats: {
    title: 'Stats',
    tabs: { overview: 'Overview', throws: 'Throws', chronicle: 'History' },
    tile: 'Average, bests and medals',
    gauges: { average: 'Three-dart average', finish: 'Checkout rate', legs: 'Legs won' },
    units: { points: 'points', percent: 'per cent' },
    ofFinishes: (hit: number, all: number) => `${hit} of ${all} ${all === 1 ? 'dart' : 'darts'}`,
    trend: (n: number, start: number) => `Average over your last ${n === 1 ? 'leg' : `${n} legs`} of ${start}. Filled means won.`,
    trendOf: 'Average per leg in',
    leg: (back: number, average: string, won: boolean) => `${back === 0 ? 'Last leg' : back === 1 ? 'The leg before' : `${back} legs before the last`}: ${average}, ${won ? 'won' : 'not won'}`,
    rings: { S: 'Single', T: 'Treble', D: 'Double', B: 'Bull' },
    ringTitle: 'Where your darts land',
    ringText: (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'hit' : 'hits'} on the board and the machines`,
    modesText: 'Dark means won',
    trendText: (values: number[]) => `Your average over time, oldest leg first: ${values.join(', ')}`,
    ofLegs: (won: number, all: number) => `${won} of ${all}`,
    solved: (n: number) => `${n} of 10 done`,
    played: (n: number, won: number) => `Played ${n}${won > 0 ? `, won ${won}` : ''}`,
    bests: 'Best scores',
    modes: 'Games',
    start: 'Pick an opponent',
    average: 'Average',
    darts: 'Darts',
    count180: '180s',
    highestVisit: 'Highest visit',
    highestCheckout: 'Highest finish',
    busts: 'Busts',
    bounces: 'Bounce-outs',
    empty: 'No throws yet. Play a leg and this page will fill up.'
  },

  /** Dein Wurfbild auf der Statistikseite. */
  group: {
    title: 'Your grouping',
    text: (mm: number, n: number) => `Grouping from ${n} ${n === 1 ? 'dart' : 'darts'}: two in three land within ${mm} mm.`,
    size: (mm: number) => `${mm} mm spread`,
    explain: 'Two in three of your darts land in here when you aim at the middle.',
    month: (name: string, n: number) => `${name}, ${n.toLocaleString('en-GB')} ${n === 1 ? 'dart' : 'darts'}`,
    wait: (n: number) => `${times(n, 'One more dart', 'more darts')} and you’ll see how tightly you throw.`,
    says: (finding: Finding): string => {
      const mm = 'mm' in finding ? Math.round(finding.mm) : 0;
      switch (finding.key) {
        case 'low':
          return `Your darts land ${mm} mm low on average. Let go a touch earlier and you’re there.`;
        case 'high':
          return `You’re ${mm} mm high on average. Hang on a fraction longer before you let go.`;
        case 'left':
          return `You’re pulling ${mm} mm to the left. Aim a bit further right.`;
        case 'right':
          return `You’re pulling ${mm} mm to the right. Aim a bit further left.`;
        case 'tall':
          return 'Side to side you’re spot on, it’s only the height that wanders. That’s your release, not your aim.';
        case 'tighter':
          return `Last time your spread was ${Math.round(finding.was)} mm, now it’s just ${mm}. All that practice is paying off!`;
        case 'wider':
          return `You were grouping tighter before, at ${Math.round(finding.was)} mm. Take a bit more time over your aim.`;
      }
    }
  }
};
