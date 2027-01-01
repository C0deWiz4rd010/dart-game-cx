import type { Text } from '../../i18n/lang';
import type { rpgDe } from './rpg.de';
import type { LevelProgress } from '../../game/rpg/setLevel';
import type { PieceId } from '../../game/darts/assembly';
import type { InkId, PrintId } from '../../game/darts/print';
import type { PartKind } from '../../game/rpg/parts';
import type { BranchId, TalentId } from '../../game/rpg/talents';
import type { FinishId, SkillId, StatId, TraitId } from '../../game/rpg/state';

/** „3,4 statt 4,0“, ohne Unterschied nur die eine Zahl. */
const versus = (now: number, before: number, digits: number): string => {
  const [a, b] = [now, before].map((n) => n.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits }));
  return a === b ? a : `${a} instead of ${b}`;
};

const number = (n: number, digits: number): string => n.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Texte für Stufen, Werkbank, Training und Talente. */
export const rpgEn: Text<typeof rpgDe> = {
  level: (n: number) => `Level ${n}`,
  levelUp: (n: number) => `You’re level ${n} now!`,
  setUp: (name: string, n: number) => `${name} goes up to level ${n}`,
  xp: (n: number) => `${n.toLocaleString('en-GB')} XP`,
  toNext: (n: number, level: number) => `${n.toLocaleString('en-GB')} to go until level ${level}`,
  top: 'Top level reached',
  gain: (n: number, { level, xp, to }: LevelProgress) => `+${n} XP, ${to === null ? 'top level reached' : `${(to - xp).toLocaleString('en-GB')} to go until level ${level + 1}`}`,
  stats: { precision: 'Accuracy', stability: 'Steadiness', speed: 'Speed', forgiveness: 'Forgiveness' } as Record<StatId, string>,

  /** Reihe zum Ordnen der Pfeile, dazu kommen die vier Werte von oben. */
  sift: { title: 'Sort darts by', mine: 'Only mine', light: 'Light', heavy: 'Heavy' },

  /** Ein Pfeil aus allem, was man besitzt. */
  roll: { go: 'Random dart', more: 'Roll again', text: 'From everything you own', back: 'Undo' },

  /** Punkte, die noch zu vergeben sind. */
  points: {
    talent: (n: number) => (n === 1 ? '1 talent point to spend' : `${n} talent points to spend`),
    polish: (n: number) => (n === 1 ? '1 polish point to spend' : `${n} polish points to spend`)
  },

  tabs: { set: 'Set', parts: 'Parts', polish: 'Polish', record: 'Stats' },
  bench: {
    title: 'Workbench',
    now: 'Now',
    before: 'Before',
    limit: '90 at most',
    radar: 'Stats as a web',
    sources: { set: 'Set', polish: 'Polish', parts: 'Parts', training: 'Training' },
    original: 'Original',
    originalText: 'The part the set came with',
    stock: 'As it came',
    pickPiece: 'Which part would you like to swap?',
    pieces: { tip: 'Tip', barrel: 'Barrel', shaft: 'Stem', flight: 'Flight' } as Record<PieceId, string>,
    fitting: (kind: string) => `Fits: ${kind}`,
    isFitted: 'Fitted',
    own: 'Yours',
    versus: (name: string) => `Compared with: ${name}`,
    barrelText: (grip: string, weight: string) => `The barrel comes with the set. Grip: ${grip}, ${weight}`,
    details: 'Stat by stat',
    kinds: { tip: 'Tip', shaft: 'Stem', flight: 'Flight' } as Record<PartKind, string>,
    parts: {
      nadelspitze: 'Needle tip', griffspitze: 'Grip tip', kegelspitze: 'Cone tip',
      ringspitze: 'Ringed tip', stufenspitze: 'Stepped tip',
      kurzschaft: 'Short stem', langschaft: 'Long stem', rillenschaft: 'Grooved stem', perlenschaft: 'Beaded stem', kelchschaft: 'Goblet stem',
      breitfluegel: 'Wide flights', schmalfluegel: 'Slim flights', tropfenfluegel: 'Teardrop flights',
      fledermausfluegel: 'Bat-wing flights', rautenfluegel: 'Diamond flights'
    } as Record<string, string>,
    shift: (up: string, down: string, n: number) => `+${n} ${up}, −${n} ${down}`,
    softTip: 'The machine always takes a plastic tip. Your tip’s stats still count.',
    buy: (price: string) => `Buy: ${price}`,
    missing: (price: string) => `${price}, you’re short of coins`,
    saved: 'Saved set-ups',
    slot: (n: number) => `Slot ${n}`,
    save: 'Save',
    load: 'Fit',
    empty: 'empty',
    points: (free: number, all: number) => (all === 0 ? 'Polish points start at level 2.' : `${free} of ${all} polish points free. Two per stat at most, and you can move them any time.`),
    more: (name: string) => `Polish up ${name}`,
    less: (name: string) => `Take polish off ${name}`,
    finish: 'Finish',
    noFinish: 'Just as it was made',
    finishText: { gold: 'Glows warm like a trophy', schwarzchrom: 'Dark and cool', anlauf: 'Rainbow colours, like hot steel', kupfer: 'Reddish, with a touch of green', perlmutt: 'Shimmers like a seashell', holz: 'Dark oak with a fine grain', lack: 'In the colour of your flight' } as Record<FinishId, string>,
    noTrait: 'This set stays just as it is',
    strip: 'Back to all original',
    tryOn: (name: string) => `${name} is only fitted so you can look.`,
    hits: (n: number) => (n === 1 ? 'Grouping with one dart' : `Grouping with ${n} darts`),
    off: (mm: number) => `${mm} mm off target on average`,
    back: 'To the bench',
    finishes: { gold: 'Gold', schwarzchrom: 'Black chrome', anlauf: 'Heat colours', kupfer: 'Copper', perlmutt: 'Pearl', holz: 'Wood', lack: 'Lacquer' } as Record<FinishId, string>,
    none: 'None',
    trait: 'Quirk',
    traits: {
      zweiterAtem: ['Second wind', 'Your hand is steadier after a miss'],
      magnetisch: ['Magnetic', 'Bounces out less'],
      fruehstarter: ['Early bird', 'More time on the first dart of a visit'],
      schlussakt: ['Final act', 'Steadier on the third dart'],
      bullenauge: ['Bull’s-eye', 'Truer and steadier when you’re aiming at the bull'],
      doppelnase: ['Dab hand', 'Truer on doubles, and steadier on a second go at the same one'],
      dauerlaeufer: ['Stayer', 'Your arm tires later, and your hand stays steady in long legs'],
      gluecksbringer: ['Lucky charm', 'Coins for every leg you win against a rival']
    } as Record<TraitId, readonly [string, string]>,
    traitWhen: {
      zweiterAtem: 'After a miss',
      magnetisch: 'On the wire',
      fruehstarter: 'On the first dart',
      schlussakt: 'On the third dart',
      bullenauge: 'Aiming at the bull',
      doppelnase: 'Aiming at a double',
      dauerlaeufer: 'From the sixth visit',
      gluecksbringer: 'After each leg won'
    } as Record<TraitId, string>,
    traitSpread: (now: number, before: number) => `Spread ${versus(now, before, 1)} mm`,
    traitSway: (now: number, before: number) => `Sway ${versus(now, before, 1)} mm`,
    traitAgain: (now: number, before: number) => `After a missed double: sway ${versus(now, before, 1)} mm`,
    traitWindow: (now: number, before: number) => `${versus(now, before, 0)} ms to let go`,
    traitBounce: (percent: number) => `${percent}% fewer bounce-outs`,
    traitTired: (seconds: number) => `Your arm tires ${seconds.toLocaleString('en-GB')} s later`,
    traitCoins: (coins: number) => `${coins === 1 ? '1 coin' : `${coins} coins`} for every leg you win against a rival`,
    traitIdle: { magnetisch: 'With your throw assist, nothing bounces out. It’s no use to you here.', fruehstarter: 'With your throw assist, timing doesn’t count. It’s no use to you here.' } as Partial<Record<TraitId, string>>,
    traitLater: (text: string) => `From set level 9: ${text}`,
    traitBetter: 'Boosted since set level 9',
    from: (level: number) => `From level ${level}`,
    master: 'Master polish',
    masterText: 'Your name on the barrel, a glowing trail in flight and a golden gleam as it lands.',
    test: 'Test throw',
    testText: 'Five darts, grouping shown'
  },

  print: {
    form: 'Shape',
    print: 'Print',
    choose: 'Shape or print?',
    pick: 'Which pattern?',
    stock: 'Original',
    colours: 'Colours',
    ground: 'Base',
    main: 'Pattern',
    letters: 'Your letters',
    lettersHint: 'Up to three',
    text: 'The print is just for show. Your stats stay the same.',
    tryOn: (name: string) => `${name} is only printed on so you can look.`,
    onShop: 'Pick your colours and letters at the workbench.',
    motifs: {
      streifen: 'Stripes', karo: 'Checks', sterne: 'Stars', wellen: 'Waves', herzen: 'Hearts', kleeblatt: 'Clover',
      flammen: 'Flames', blitz: 'Bolt', anker: 'Anchor', zielscheibe: 'Target', krone: 'Crown', totenkopf: 'Skull', pixel: '8-bit'
    } as Record<PrintId, string>,
    inks: {
      schwarz: 'Black', weiss: 'White', rot: 'Red', orange: 'Orange', gelb: 'Yellow', gruen: 'Green',
      tuerkis: 'Turquoise', blau: 'Blue', nacht: 'Navy', violett: 'Violet', rosa: 'Pink', gold: 'Gold', neonpink: 'Neon pink', neongruen: 'Neon green', neonblau: 'Neon blue'
    } as Record<InkId, string>
  },

  knack: {
    count: (name: string, n: number) => `${name} kicked in on ${n === 1 ? 'one dart' : `${n} darts`}`
  },

  /** Was die Werte in Millimetern und Millisekunden bedeuten. */
  /** Vergleich nach einer gestiegenen Fertigkeit. */
  lift: {
    what: {
      auge: 'Two darts in three land inside this circle.', ruhe: 'How far your aim wanders while you hold.', arm: 'How much lower a dart lands if it’s 20 ms late.',
      timing: 'How far off the perfect moment you can be.', nerven: 'How much you sway when the dart can win the leg.', ausdauer: 'How long your arm stays fresh.'
    } as Record<SkillId, string>,
    unit: {
      auge: (n: number) => `${number(n, 1)}\u00a0mm`, ruhe: (n: number) => `${number(n, 1)}\u00a0mm`, arm: (n: number) => `${number(n, 1)}\u00a0mm`,
      timing: (n: number) => `${number(n, 1)}\u00a0ms`, nerven: (n: number) => `${number(n, 1)}\u00a0mm`, ausdauer: (n: number) => `${number(n, 1)}\u00a0s`
    } as Record<SkillId, (n: number) => string>,
    whole: (all: string) => `One step is small. All six together add up to ${all}.`
  },
  patches: {
    title: 'Patches',
    name: (skill: string, rank: number) => `${['Bronze', 'Silver', 'Gold'][rank - 1]} ${skill}`,
    fresh: 'New patch!',
    where: 'It’s on your player card, and it earns you a star on your shirt.',
    hint: 'Patches come at levels 2, 4 and 6. Every skill with a patch adds a star to the badge on your shirt.'
  },
  lens: {
    spread: (now: number, before: number) => `Two darts in three land within ${versus(now, before, 1)}\u00a0mm`,
    explain: 'as long as your hand is steady and you let go at the right moment.',
    sway: (now: number, before: number) => `Your hand sways ${versus(now, before, 1)} mm`,
    window: (now: number, before: number) => `${versus(now, before, 0)} ms out makes no difference`,
    slip: (now: number, before: number) => `20 ms late: ${versus(now, before, 1)} mm lower`,
    idle: 'Not used with ‘Calm’ throw assist',
    stock: 'Dashed: without your upgrades',
    fitted: 'Dashed: the way it’s built right now',
    other: (name: string) => `Dashed: ${name} in your hand`
  },

  skills: {
    auge: ['Eye', 'Less spread'],
    ruhe: ['Calm', 'Less sway'],
    arm: ['Arm', 'A quicker dart'],
    timing: ['Timing', 'More time to let go'],
    nerven: ['Nerve', 'Steadier at the finish'],
    ausdauer: ['Stamina', 'Your arm tires later']
  } as Record<SkillId, readonly [string, string]>,

  sheet: {
    title: 'Player card',
    look: 'Change your look',
    favourite: 'Favourite dart',
    noFavourite: 'None yet',
    throws: (n: number) => (n === 1 ? '1 throw' : `${n.toLocaleString('en-GB')} throws`),
    values: 'Stats with this dart',
    skills: 'Skills',
    skillOf: (n: number) => `${n} of 6`,
    parts: 'What do you want to see?',
    tabs: { koennen: 'Skills', talente: 'Talents', weg: 'Road', pfeil: 'Dart' },
    web: 'The filled part is your levels. The dashed line shows how far you’ve practised towards the next.',
    how: 'How to get better',
    howText: 'At Lottie’s, each drill trains just one skill. Stars earn practice points, and enough points raise the level. From then on you really do scatter, sway or tense up less in every match.'
  },

  talents: {
    title: 'Talents',
    points: (n: number) => (n === 0 ? 'You get a talent point every three levels. Tap a beer mat to flip it over.' : `You’ve got ${n === 1 ? 'a talent point' : `${n} talent points`} to spend. Only one side of each mat counts at a time.`),
    learn: 'Take it',
    learned: 'Learned',
    locked: 'Costs a talent point',
    relearn: (price: number) => `Relearn: ${price}`,
    relearnText: 'Charlie flips the mat, and you stand a round for the pub.',
    flip: (name: string, text: string, back: string) => `${name}: ${text}. Flip it for ${back}`,
    atKalle: 'Relearn talents',
    branches: { kneipe: 'Pub', buehne: 'Stage', automat: 'Arcade' } as Record<BranchId, string>,
    list: {
      auftragsbuch: ['Busy bee', 'Four errands on the go instead of three'],
      umtausch: ['Swap shop', 'Swap one errand a day'],
      rabatt: ['Mate’s rates', 'Everything costs 10% less'],
      spendierhosen: ['Deep pockets', 'Your first round of the day is half price'],
      tagwerk: ['Day’s work', '10 extra coins for the daily goal'],
      nachschlag: ['Fresh roll', 'A different daily goal once a day'],
      anschreiben: ['On the slate', 'Everything costs 10% less'],
      lauf: ['On a roll', '15 extra coins a win from your third in a row'],
      heimspiel: ['Home crowd', 'Cheers everywhere, from 80 points up'],
      auswaertsspiel: ['Away day', 'Everyone cheers your rival, wins pay 10% more'],
      konfetti: ['Pocket confetti', 'It rains confetti wherever you win'],
      zeitlupe: ['Slow-mo', 'One more replay, from 140 points up'],
      rampensau: ['Show-off', 'Light show from 140. 180s and big finishes pay time and a half'],
      turnierkasse: ['Cup runs over', '100 extra coins for the cup'],
      trinkgeld: ['Tip jar', '10% more coins for wins'],
      revanche: ['Payback', 'After a loss, your next win against the same rival pays time and a half'],
      langeLeitung: ['Long fuse', 'More time on Bomb and against the clock'],
      nachgluehen: ['Afterglow', 'Memory lamps stay lit for longer'],
      zweiteChance: ['Safety net', 'Once in Jackpot, you keep half the pot'],
      bonusrunde: ['Bonus round', '25% more coins in the Arcade League']
    } as Record<TalentId, readonly [string, string]>
  }
};
