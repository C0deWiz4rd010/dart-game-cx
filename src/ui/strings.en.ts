import type { Text } from '../i18n/lang';
import type { de } from './strings.de';
import type { Field } from '../game/rules/board';
import { arcadeModesEn } from './texts/arcadeModes.en';

// Alle sichtbaren Texte. Regeln und Ablauf liefern nur Kennungen.

export const one = (n: number, single: string, many: string): string => `${n} ${n === 1 ? single : many}`;
const decimal = (n: number): string => n.toFixed(1);

export const en: Text<typeof de> = {
  /** Eine Nachkommastelle mit Punkt. */
  number: decimal,
  percent: (share: number) => `${Math.round(share * 100)}%`,
  hud: {
    mode: 'Mode',
    darts: 'Darts',
    visit: (n: number) => `Visit ${n}`,
    history: 'Visits',
    historyEmpty: 'Every visit is listed here, newest at the top.',
    sum: 'Visit total',
    miss: '–',
    bull: 'Bull',
    finished: '✓',
    progress: (n: number, all: number) => `${n} of ${all}`,
    round: (n: number, all: number) => `Finish ${n} of ${all}`,
    solved: (n: number) => `${n} done`,
    closed: (n: number, all: number) => `${n} of ${all} closed`,
    marks: (name: string, n: number) => `${name} ${n}`,
    bounced: 'b/o',
    skip: 'Skip',
    average: (value: number) => `Avg ${decimal(value)}`,
    rating: (n: number) => `Avg ${n}`,
    leg: (won: number[], toWin: number) => `Legs ${won.join(' : ')} · first to ${toWin}`,
    legs: (n: number) => one(n, 'leg', 'legs'),
    setup: (field: string) => `Set up: ${field}`,
    challenge: (field: string, seconds: number, darts: number) => `${field} · ${seconds} s · ${one(darts, 'dart', 'darts')}`,
    out: { single: 'Single out', double: 'Double out', master: 'Master out' },
    in: 'Double in',
    rounds: (n: number, all: number) => `Round ${n} of ${all}`,
    playoff: 'Bull-off',
    playoffInfo: 'Distance to the bull, mm',
    fromBull: (mm: number | null) => (mm === null ? 'missed' : `${Math.round(mm)} mm`),
    board: 'Dartboard. Arrow keys aim, hold and release the space bar to throw, Escape cancels.'
  },
  modeNames: {
    x01: 'X01', practice: 'Warm-up', drill: 'Drill', clock: 'Round the Clock', finish: 'Checkout practice', challenge: 'Challenge', cricket: 'Cricket', countup: 'Count-Up',
    ...Object.fromEntries(Object.entries(arcadeModesEn.list).map(([id, { name }]) => [id, name]))
  } as Record<string, string>,
  nav: { menu: 'Menu', settings: 'Settings', help: 'Help' },
  home: {
    title: 'Dart Strike',
    resume: 'Resume',
    discard: 'Call it off',
    forfeit: 'Forfeit',
    wiped: 'Called off.',
    undo: 'Undo',
    /** Steht klein unter der Medaille mit der Zahl. */
    rank: 'Level',
    goOn: (name: string) => `Next up: ${name}`,
    goOnText: (what: string, coins: number) => `${what} · win to earn ${one(coins, 'coin', 'coins')}`,
    nextCareer: 'Your next opponent',
    nextCup: 'Your next cup opponent',
    quick: (name: string) => `Play ${name}`,
    previous: 'Previous opponent',
    next: 'Next opponent',
    level: (points: number) => `Average ${points}`,
    quickText: (start: number, out: string, legs: number) => `${start} · ${out}${legs > 1 ? ` · first to ${legs} legs` : ''}`,
    change: 'Change rules',
    modes: 'Modes',
    duo: 'Two players',
    duoText: 'One device',
    workshop: 'Darts',
    stats: 'Stats',
    update: 'New version ready',
    updateText: 'Tap to carry on with all the new bits',
    more: 'More'
  },
  failed: {
    title: 'That didn’t work',
    text: 'The game wouldn’t start. Your save is safe and sound. Give it another go.',
    close: 'Back'
  },
  /** Zwischen zwei Namen, „Mara gegen Kalle“. */
  against: ' v ',
  overwrite: {
    title: 'You’ve a game on the go',
    text: (who: string, what: string) => `${who}, ${what}. A new game will replace it.`,
    resume: 'Resume',
    fresh: 'Start afresh',
    cancel: 'Cancel'
  },
  app: {
    title: 'Install as an app',
    text: 'Its own icon, no browser bar, works offline',
    later: 'Not now',
    section: 'App',
    ios: 'In your browser, tap ‘Share’, then ‘Add to Home Screen’. The app has its own storage and will probably start from scratch, so copy your save first and paste it in over there under Settings, ‘Load’.',
    takeAlong: 'Copy your save',
    understood: 'Right you are',
    installed: 'Dart Strike is now an app.',
    ready: 'Ready to play without internet.',
    loading: (share: string) => `Downloading for offline play: ${share}`
  },
  rivals: {
    heinz: { title: 'The pensioner with the steady hand', text: 'Fifty years at the oche, a bit less accurate for the last ten. Takes his time and gives nothing away.' },
    mia: { title: 'Full power, full risk', text: 'Throws fast and hard. Sometimes it all goes in, sometimes none.' },
    kalle: { title: 'The landlord himself', text: 'Always goes for treble 20, even when something else would be cleverer.' },
    bruno: { title: 'Blacksmith with the jitters', text: 'A mighty scorer. On the last double, though, his hand goes to jelly.' },
    selma: { title: 'Calculates every throw', text: 'Cool, precise, always the same standard. Rarely makes mistakes, never takes breaks.' },
    rex: { title: 'Star of the evening', text: 'Gets better the closer it gets. And doesn’t he know it.' },
    paul: { title: 'The little brother', text: 'Has been practising in secret for forty years. Throws well as long as nobody’s looking.' },
    jule: { title: 'Always in a sprint', text: 'Throws quickly and hates losing. If anything, better when it’s tight.' },
    uwe: { title: 'Here for the pork pies', text: 'Some nights everything drops, some nights nothing. Sticks to treble 20 like glue.' },
    joerg: { title: 'Carries pianos, throws darts', text: 'Plenty of muscle and plenty of calm. Only goes careful when setting down on a double.' },
    gerda: { title: 'Keeper of the club kitty', text: 'Checks the sums, throws at an even pace and never gets in a flap.' },
    ronny: { title: 'The next Rex, he says', text: 'Sparkles when it’s going well. Under pressure, his first thought is his hair.' },
    willi: { title: 'Legend of the beer tent', text: 'Shakes on the first dart, and on the second. When it counts, suddenly not at all.' },
    pia: { title: 'Always on air', text: 'Throws fast and with feeling. It’s either a highlight or one for the blooper reel.' },
    enno: { title: 'Used to wind and weather', text: 'Throws slowly, calmly, the same every time. Only knows pressure from the barometer.' },
    violetta: { title: 'All she needs is a spotlight', text: 'The more people watching, the better. A big night is where Violet feels at home.' },
    buchhalter: { title: 'Knows every checkout by heart', text: 'Always gets the sums right. Only a surprise can make the books wobble.' },
    kron: { title: 'The champion', text: 'Five titles, not one smile. Gives nothing away, because there’s nothing in there.' },
    lotte: { title: 'Boss of the Strike Zone', text: 'Three times a champion. These days she runs the arcade and coaches anyone who dares.' },
    dartomat: { title: 'The machine in person', text: 'Throws from its own hatch, does its own scoring and thinks it’s unbeatable.' }
  } as Record<string, { title: string; text: string }>,
  graphics: {
    lost: 'The picture cut out',
    lostText: 'It’ll be back in a tick. Your game is saved.',
    reload: 'Reload',
    missing: 'Your browser can’t show 3D graphics here. Update it or switch on hardware acceleration.'
  },
  trouble: {
    broken: {
      title: 'Picture’s stuck',
      text: 'Something’s gone wrong. Your progress is saved after every dart, the current match included.',
      again: 'Reload',
      stay: 'Keep trying'
    },
    lost: {
      title: 'Saving has stopped working',
      text: 'The browser’s storage is full or blocked. Anything you play from now on is lost when you close. Take your save with you and it’s safe.',
      save: 'Save to file',
      stay: 'Play on'
    }
  },
  msg: {
    ready: 'Aim, hold, let go',
    points: (field: string, points: number) => `${field} · ${one(points, 'point', 'points')}`,
    bounce: 'Bounce-out · 0 points',
    off: 'Missed the board',
    miss: 'No score',
    bust: 'Bust!',
    bustReason: { over: 'Too many points', restOne: 'You can’t finish on 1', noDouble: 'Only a double will finish it', noMaster: 'Only a double or treble will finish it' },
    shut: (field: string) => `${field} doesn’t count yet`,
    shutText: 'You need a double to get going',
    opened: (field: string, points: number) => `${field} · you’re in, ${one(points, 'point', 'points')}`,
    playoff: 'All square!',
    playoffText: 'One dart each, nearest the bull wins',
    playoffAgain: 'Dead level. Again!',
    playoffDart: (mm: number | null) => (mm === null ? 'Didn’t stick' : `${Math.round(mm)} mm off centre`),
    rest: (n: number) => `${n} left`,
    visit: (points: number) => one(points, 'point', 'points'),
    finishChance: (rest: number) => `${rest} to win`,
    legWon: (name: string) => `Leg to ${name === 'You' ? 'you' : name === 'Your ghost' ? 'your ghost' : name}`,
    matchWon: (name: string) => (name === 'You' ? 'You win!' : name === 'Your ghost' ? 'Your ghost wins!' : `Victory for ${name}!`),
    inDarts: (n: number) => `in ${one(n, 'dart', 'darts')}`,
    timeUp: 'Time’s up',
    targetHit: 'Target hit',
    clockHit: (n: string, next: string) => `Got ${n}, on to ${next}`,
    clockDone: 'Full circle!',
    noCount: (field: string) => `${field} doesn’t count here`,
    cricketMarks: (n: string, marks: number) => `${n}: ${marks} of 3`,
    cricketClosed: (n: string) => `${n} is closed`,
    cricketPoints: (field: string, points: number) => `${field} · +${points}`,
    finishTask: (rest: number) => `Take ${rest} to zero`,
    finishSolved: 'Done it!',
    finishMissed: 'Not this time',
    legDone: (start: number) => `${start} done!`,
    early: 'Let go too soon',
    released: 'Throw cancelled',
    memoryOnly: 'Your progress can’t be saved here',
    more: (n: number) => (n === 1 ? 'and one more message' : `and ${n} more`),
    restoredBackup: 'Save restored from the backup',
    newerVersion: 'This save is from a newer version, so it’s been left as it is'
  },
  throwNote: {
    perfect: 'Nicely thrown',
    early: (ms: number) => `${ms} ms early, high`,
    late: (ms: number) => `${ms} ms late, low`,
    sway: 'Arm was shaky',
    spread: 'A bit of scatter'
  },
  modes: {
    title: 'Game modes',
    pick: 'Mode',
    play: 'Game on',
    board: 'Board',
    boards: { steel: 'Steel tip', soft: 'Soft tip' },
    crew: 'Who’s playing?',
    rivals: 'Opponents',
    crewHint: 'Up to three opponents at once',
    together: ['2 players', '3 players', '4 players'],
    opening: 'Start',
    openings: { straight: 'Straight', double: 'Double in' },
    list: {
      x01: { name: '501 and co.', text: 'From 301, 501 or 701 to exactly zero. You choose how to start and finish.' },
      countup: { name: 'Count-Up', text: 'Eight rounds and every point counts. Highest total wins.' },
      cricket: { name: 'Cricket', text: 'Three hits close a number. Then it scores for you until the other side closes it too.' },
      clock: { name: 'Round the Clock', text: 'Hit 1 to 20 in order, then finish on the bull.' },
      finish: { name: 'Checkout practice', text: 'Ten puzzles, one visit each. The last dart has to be a double.' },
      challenge: { name: 'Challenge', text: 'Hit the called target against the clock.' },
      practice: { name: 'Warm-up', text: 'Throw all you like, no pressure.' },
      ...arcadeModesEn.list
    }
  },
  settings: {
    title: 'Settings',
    /** In beiden Sprachen lesbar, damit man auch wieder zurückfindet. */
    language: 'Language / Sprache',
    throwing: (name: string) => (name === 'You' ? 'Throwing' : `Throwing: ${name}`),
    looking: 'Looking round the rooms',
    lookSpeed: 'Camera speed',
    flipX: 'Swap left and right',
    flipY: 'Swap up and down',
    senses: 'Sound & picture',
    assist: 'Throw assist',
    assists: { locker: 'Easy', normal: 'Normal', profi: 'Pro', ruhig: 'Calm (no timing)' },
    assistNote: 'Less help, more reward: wins pay 15% more coins on ‘Normal’ and 30% more on ‘Pro’.',
    advice: {
      normal: 'You’re flying! With throw assist on ‘Normal’ your timing counts for more, and every win pays 15% more coins.',
      easier: (name: string) => `Not your day? Throw assist ‘${name}’ is more forgiving, and you can switch back any time.`,
      take: (name: string) => `Try ‘${name}’`,
      taken: (name: string) => `Throw assist: ${name}`,
      names: { locker: 'Easy', normal: 'Normal', profi: 'Pro', ruhig: 'Calm' }
    },
    sound: 'Sound',
    music: 'Music',
    vibration: 'Vibration',
    fullscreen: 'Full screen, no phone bars',
    fullscreenDesk: 'Full screen',
    aimGain: 'Aiming speed',
    pressToThrow: 'Tap, don’t hold',
    holdZoom: 'Zoom in while aiming',
    handedness: 'Throw hand',
    hands: { right: 'Right', left: 'Left' },
    stars: 'Master stars on the board',
    finish: 'Checkout on the board',
    finishes: { all: 'Whole route', next: 'Next target only', off: 'Off' },
    reducedMotion: 'Less movement',
    motions: { system: 'Same as device', on: 'On', off: 'Off' },
    palette: 'Board colours',
    palettes: { classic: 'Classic', colorblind: 'Easy to tell apart' },
    quality: 'Graphics',
    qualities: { auto: 'Automatic', low: 'Low', medium: 'Medium', high: 'High' },
    reset: 'Reset everything'
  },
  naming: { title: 'Who are you?', text: 'It goes on the scoreboard, in the high scores and in the story.', label: 'Name', change: 'Change name', done: 'Save', cancel: 'Cancel' },
  credits: {
    title: 'Credits',
    music: 'Music',
    sounds: 'Recordings',
    rest: 'The game makes all the other sounds itself.',
    by: (author: string) => `by ${author}`,
    changed: 'Shortened, cut into a loop and made smaller.',
    trimmed: 'Shortened and made smaller.',
    source: 'Source',
    list: {
      kneipe: 'In the pub',
      finale: 'In the hall',
      stimmen: 'Pub chatter',
      jubel: 'Cheering',
      glas: 'Cheers!'
    }
  },
  reset: {
    title: 'Reset everything?',
    text: 'Your settings, darts and progress will all be gone. There’s no getting them back.',
    confirm: 'Reset',
    cancel: 'Keep it all'
  },
  dart: {
    title: 'Your darts',
    sets: 'Dart set',
    worn: 'You’re using these',
    locked: 'Locked',
    take: 'Use these',
    /** Gesperrt, und noch nicht zu kaufen. */
    later: (price: string | null) => `${price === null ? 'Then it’s yours for free.' : `Then it costs ${price}.`}`,
    price: (price: string, own: string) => `Costs ${price}, you’ve got ${own}.`,
    earn: 'You earn coins for every Career match, every 180 and every finish of 100 or more.',
    values: 'Ratings',
    versus: (name: string) => `Compared with ${name}, your current set`,
    grams: (n: number) => `${n} g`,
    weight: 'Weight',
    weightText: 'Heavy sits steadier, light flies faster',
    stats: {
      precision: ['Accuracy', 'Tighter grouping'],
      stability: ['Steadiness', 'Your arm sways less'],
      speed: ['Speed', 'Flies faster, timing slips matter less'],
      forgiveness: ['Forgiveness', 'Forgives a sloppy release']
    } as const,
    build: 'Build',
    grip: 'Grip',
    grips: { ring: 'Rings', knurl: 'Knurled', spiral: 'Spiral', shark: 'Shark teeth', micro: 'Micro grooves', grooves: 'Long grooves', smooth: 'Smooth' },
    tip: 'Tip',
    tips: { classic: 'Classic', needle: 'Needle', grip: 'Grooved', rings: 'Ringed', stepped: 'Stepped' },
    flight: 'Flight',
    flights: { kite: 'Kite', slim: 'Slim', delta: 'Delta', standard: 'Standard', pear: 'Pear', shield: 'Shield', swallow: 'Swallow', sail: 'Sail', bat: 'Bat', diamond: 'Diamond' },
    record: {
      title: 'Your throws with this set',
      empty: 'No throws yet. Have a game with it.',
      darts: 'Throws',
      perDart: 'Average per dart',
      trebles: 'Treble rate',
      doubles: 'Doubles hit',
      bull: 'Bull rate',
      stuck: 'Stayed in',
      count180: '180s',
      legs: 'Legs won',
      best: (format: string) => `Best ${format} leg`,
      bestDarts: (n: number) => one(n, 'dart', 'darts')
    }
  },
  tutorial: {
    title: 'How to throw',
    steps: [
      ['Aim', 'Drag your finger anywhere on the picture and the crosshair follows. A quick tap puts it straight there. With a mouse, you aim with the pointer.'],
      ['Hold', 'Rest your finger or hold the mouse button. You draw your arm back, the crosshair sways and a ring closes in.'],
      ['Let go', 'Let go when the ring touches the crosshair. Too early and the dart flies high, too late and it drops low.'],
      ['Cancel', 'Drag your finger away, let go straight away or press Escape. The dart stays in your hand.'],
      ['Skip', 'A quick tap on the board skips your opponent’s throw. If you’re already holding, you draw back as soon as it’s your turn.'],
      ['Throw assist', 'In Settings: ‘Easy’ forgives the most, ‘Pro’ the least. In return, wins on ‘Normal’ and ‘Pro’ pay more coins. ‘Calm’ does without the ring altogether.'],
      ['Keyboard', 'Arrow keys aim, with Shift for fine aiming. Hold and release the space bar to throw. Q sets off your playing style’s trick.'],
      ['Playing style & trick', 'From level 5 you can pick a style at Lottie’s training. Its trick charges up as you play. When the button by the board is full, tap it and it works on your next dart.'],
      ['Career, league, arch-rival', 'After your first tournament, the Pub League opens in Career: seven matchdays, top two go up. Someone who often runs you close there will challenge you to three evenings. Saying no costs nothing.'],
      ['Your numbers', 'Stats shows which numbers and doubles suit you, and keeps the book on your matches. On the slip after a match, you can tap the graph.'],
      ['Round the rooms', 'Walk with WASD, faster with Shift. Drag with any mouse button to look round. The wheel zooms in to your own eyes, clicking it or R puts the camera behind you, and E uses whatever’s in front. On a phone, walk with the stick at bottom left, all the way for speed, and look round with your other thumb.']
    ] as const
  },
  card: {
    ready: (name: string) => (name === 'You' ? 'You’re up' : `${name}, you’re up`),
    readyText: 'Pass the device on.',
    go: 'Ready',
    next: 'Next leg',
    rematch: 'Rematch',
    again: 'Once more',
    modes: 'Different game',
    over: 'All over',
    streak: (n: number) => `${one(n, 'target', 'targets')} in a row`,
    best: 'New best',
    more: 'More numbers',
    moreNews: (n: number) => (n === 1 ? '1 more bit of news' : `${n} more bits of news`),
    sources: { match: 'Match', feats: 'Special throws', other: 'Extra' },
    /** Zahl und was sie bedeutet. */
    highlights: {
      visit: (n: number): [string, string] => [String(n), 'best visit'],
      triples: (n: number): [string, string] => [`${n}×`, n === 1 ? 'treble hit' : 'trebles hit'],
      doubles: (n: number): [string, string] => [`${n}×`, n === 1 ? 'double hit' : 'doubles hit'],
      bulls: (n: number): [string, string] => [`${n}×`, 'in the bull'],
      closest: (n: number): [string, string] => (n < 1 ? ['< 1 mm', 'closest dart'] : [`${n} mm`, 'closest dart'])
    },
    rows: { legs: 'Legs', average: 'Average', darts: 'Darts', busts: 'Busts', numbers: 'Numbers', points: 'Points', closed: 'Closed', solved: 'Solved', playoff: 'Bull-off, mm' }
  },
  setup: {
    title: 'Pick an opponent',
    opponent: 'Opponent',
    guest: 'Two players',
    guestNote: 'one device',
    solo: 'Solo',
    soloNote: 'no pressure',
    guestName: (n: number) => `Player ${n}’s name`,
    ownName: 'Your name',
    start: 'Points',
    out: 'Finish',
    fair: 'Level playing field',
    fairText: 'Training, polish, parts and talents won’t affect the throw. You earn coins as usual.',
    legs: 'Legs to win',
    strength: 'Strength',
    strengths: { '0': 'As in real life', '15': 'Tougher', '30': 'Much tougher' } as Record<string, string>,
    play: 'Start game'
  },
  a11y: { back: 'Back' }
} as const;

export const fieldName = (field: Field): string => {
  if (field.ring === 'miss') return 'Miss';
  if (field.ring === 'bull') return 'Bullseye';
  if (field.ring === 'outerBull') return 'Bull';
  return `${{ single: 'Single', double: 'Double', triple: 'Treble' }[field.ring]} ${field.segment}`;
};
