import type { Text } from '../../i18n/lang';
import type { barDe } from './bar.de';
import type { DecorId } from '../../game/bar/decor';
import type { PlaceId } from '../../game/bar/places';

const places: Record<PlaceId, string> = {
  scheibe: 'Board',
  pokale: 'Trophies',
  orden: 'Medals',
  tafel: 'Stats',
  koffer: 'Dart case',
  vitrine: 'Shop',
  fenster: 'Window',
  spiegel: 'Mirror',
  musikbox: 'Jukebox',
  tuer: 'Way out',
  turnierplan: 'The draw',
  pokal: 'The cup',
  publikum: 'Crowd',
  ausgang: 'Way out',
  strikeomat: 'Strike-O-Matic',
  gewinne: 'Prize counter',
  training: 'Practice corner',
  bestenliste: 'Leaderboard',
  laufsteg: 'Walkway',
  steuerrad: 'Ship’s wheel',
  nebelhorn: 'Foghorn',
  fernrohr: 'Spyglass',
  klabauter: 'The ghost',
  plane: 'Under the tarp',
  flipper: 'Comet Chase',
  greifer: 'Grab It!',
  hockey: 'Air Hockey',
  rennen: 'Turbo 3000',
  ping: 'Ping',
  getraenke: 'Drinks machine',
  wechsler: 'Change machine',
  weltraum: 'Space',
  keksklau: 'Cookie Heist',
  faust: 'Fist King',
  block: 'Block Drop',
  sicherung: 'Fuse box',
  presse: 'In the papers',
  torte: 'Birthday cake',
  quiztafel: 'Quiz night',
  fernseher: 'Telly'
};

/** Name und ein Satz von Kalle, bei den letzten drei von Lotte. */
const decor: Record<DecorId, readonly [string, string]> = {
  teppich: ['Darts carpet', 'Stand on it, yes. Throw at it, no.'],
  lichterkette: ['Fairy lights', 'Up all year. It’s Christmas when I say it is.'],
  hirsch: ['Stag’s head', 'Nobody’s owned up to the dart in its plaque.'],
  hund: ['Bully the dog', 'Fast asleep. Only wakes for a 180, allegedly.'],
  automat: ['Fruit machine', 'Turbo 20. I hold the record.'],
  aquarium: ['Fish tank', 'Five fish. Don’t hit any.'],
  gurkenglas: ['The egg jar', 'Never looked so good empty as when full.'],
  urkunde: ['The deed', 'It belongs to all of us. Says so. With a seal.'],
  pinnwand: ['Regulars’ pinboard', 'That’s where everything folk here gave you hangs.'],
  pluesch: ['Plush moves in', 'They sit about and don’t drink. Best customers.'],
  schild: ['Neon sign', 'Your name in neon. I’ll even dust it.'],
  leuchtboden: ['Light-up floor', 'Dancing’s fine, so long as the dart lands.'],
  discokugel: ['Glitter ball', 'From the 1994 final. That’s all I’m saying.']
};

export const barEn: Text<typeof barDe> = {
  title: 'The Lucky Arrow',
  stage: 'Walk with W, A, S and D or the up and down arrows, faster with Shift. Left and right arrows turn the view, R resets it, E or Enter uses what’s in front of you.',
  touch: 'Walk with the button bottom left, push it right over to go faster. Drag to look round. Or tap where you want to go.',
  mouse: 'Walk with WASD, faster with Shift. Drag the mouse to look round, scroll to zoom, click the wheel to reset the camera. E uses.',
  enter: 'Pop in',
  enterText: 'Stroll round the pub, meet your rivals',
  places,
  close: 'Close',
  pick: 'Pick up beer mat',
  pet: 'Stroke Triple the cat',
  skip: 'Off to the board. Tap to skip the walk.',
  where: 'Where to?',
  calls: {
    career: 'Career match',
    cup: 'Cup match',
    league: 'League match',
    /** Auf der Startseite: wer wartet und wie viele Aufträge es gibt. */
    news: (name: string | null, errands: number): string =>
      [name && `${name} is waiting for you`, errands > 0 && (errands === 1 ? 'one errand' : `${errands} errands`)].filter(Boolean).join(', ')
  },
  guests: 'Punters',
  things: 'Places',
  slate: (start: number, darts: number) => `${start}: ${darts} darts`,
  board: {
    against: (name: string) => `Play ${name}`,
    warmUp: 'Warm-up',
    warmUpText: 'Free throwing, no score',
    modes: 'Other games'
  },
  guest: {
    level: (points: number) => `Average ${points}`,
    challenge: 'Challenge',
    career: 'Career match',
    friendly: 'Friendly match'
  },
  host: {
    fresh: 'New here? Come on, I’ll show you how to throw.',
    learn: 'Show me',
    round: 'Round for all',
    roundText: (price: string, xp: number, drills: number) => `${price}, ${xp > 0 ? `+${xp} experience` : `${drills} more ${drills === 1 ? 'drill counts' : 'drills count'} in full`}`,
    shop: 'Furnishings',
    shopText: (n: number, all: number) => (n === all ? 'Got the lot' : `${n} of ${all} pieces`)
  },
  shop: {
    title: 'Furnishings',
    text: 'Stays here for good',
    decor,
    buy: (price: string) => `Buy: ${price}`,
    look: 'View it',
    short: (missing: string) => `You’re ${missing} short`,
    done: (name: string) => `${name}: all set up. Go and have a look.`
  },
  cups: {
    none: 'Still empty. Win the Town Championship and your cup goes right here.',
    locked: 'Still empty. Work your way up to the Town Championship in Career and win it, and your cup goes right here.',
    won: (n: number) => (n === 1 ? 'You’ve won the Town Championship.' : `You’ve won the Town Championship ${n} times.`),
    go: 'To Career'
  },
  stats: {
    none: 'Your best leg will be chalked up here.',
    best: (start: number, darts: number) => `Your best leg: ${start} in ${darts === 1 ? '1 dart' : `${darts} darts`}.`,
    go: 'View stats'
  },
  darts: { text: 'Your darts, and whatever else is going.', go: 'Open the case' },
  mirror: { text: 'New haircut? Different shirt?', go: 'Change your look', sheet: 'Player card', sheetText: 'Level, stats and talents' },
  music: { on: 'There’s music on.', off: 'The music’s off.', silent: 'Sound is switched off in Settings.', start: 'Music on', stop: 'Music off' },
  door: { text: 'Where are we off to?', locked: 'The arcade next door is flashing away. Win your way to the Town Championship and the Town Hall opens too.', go: 'Head out', hall: 'To the Town Hall', hallText: 'On stage at the Town Championship', pub: 'Back to the pub', palace: 'To Crown Palace', palaceText: 'Stage door for invited guests', arcade: 'To the arcade', arcadeText: 'Soft tip with Lottie at the Strike Zone' },
  sites: { kneipe: 'The Lucky Arrow', halle: 'Town Hall', spielhalle: 'Strike Zone', palast: 'Crown Palace', hafen: 'The Salty Ghost' },
  palace: {
    title: 'Crown Championship',
    noCup: 'Room for sixteen names on here. Yours and all.',
    ready: 'Four rounds to the crown. Are you ready?',
    home: 'from the Lucky Arrow',
    cup: 'The great Crown Cup. No touching, plenty of gawping.',
    won: (n: number) => (n === 1 ? 'Your name’s on it. Now you’re allowed to touch.' : `Your name’s on it ${n} times. Space is getting tight.`),
    stage: 'The biggest stage of the lot. Today you can try it out.',
    walk: 'Red lights, red carpet, every head turns.',
    walkGo: 'Practise walk-on',
    walkText: 'Through the fans to the board'
  },
  hall: {
    noCup: 'The next tournament is waiting for you.',
    ready: 'The stage is yours. Take on the town.',
    out: 'No tournament just now. But the board’s up.',
    crowd: 'Full house. They’re only waiting for a sign from you.',
    wave: 'Wave',
    cup: 'Goes to whoever survives three rounds.'
  }
} as const;
