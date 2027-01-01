import type { Text } from '../../i18n/lang';
import type { albumDe } from './album.de';
import type { Quirk, Stage, whereToMeet } from '../../game/album/rivals';
import type { Rarity } from '../../game/album/sets';

/** Texte des Sammelalbums. */
export const albumEn: Text<typeof albumDe> = {
  title: 'Album',
  tile: (percent: number) => `${percent}% found`,
  tabs: { sets: 'Darts', rivals: 'Rivals', medals: 'Medals', coasters: 'Mats', finds: 'Arcade' },
  progress: (n: number, all: number, percent: number) => `${n} of ${all} · ${percent}% explored`,
  search: 'Search',
  filter: 'Show',
  filters: { all: 'All', got: 'In album', open: 'Missing' },
  nothing: 'Nothing in the album for that.',
  unknown: '???',
  previous: 'Previous entry',
  next: 'Next entry',
  rarity: { gewoehnlich: 'Common', ungewoehnlich: 'Uncommon', selten: 'Rare', episch: 'Epic', legendaer: 'Legendary' } as Record<Rarity, string>,
  set: {
    missing: 'Still missing',
    throwers: 'Thrown by',
    stranger: 'someone you haven’t met yet',
    compare: 'Compare with',
    alone: 'No one',
    level: 'Level'
  },
  rival: {
    where: {
      kneipe: 'Sits in the pub of an evening.',
      verein: 'Plays for the club. Beat the three regulars first.',
      turnier: 'Plays in the Town Championship and the Pub League.',
      auswaerts: 'From out of town, and plays in the Pub League.',
      hafen: 'At home in the Salty Ghost down at the harbour, and plays in the Pub League.',
      zelt: 'At home in the beer tent, and plays in the Pub League.',
      krone: 'Only plays for the crown. Hardly anyone talks about that yet.',
      spielhalle: 'Runs the arcade and waits there by the machine.',
      liga: 'Last stop in the Arcade League.'
    } as Record<ReturnType<typeof whereToMeet>, string>,
    strength: 'Strength',
    record: 'Record',
    won: (won: number, lost: number) => `${won} won, ${lost} lost`,
    high: 'Highest visit',
    own: 'Your best against',
    dart: 'Throws with',
    quirks: 'Quirks',
    quirksOpen: 'You only learn what makes someone tick by winning. Beat this one once.',
    story: 'Story',
    storyOpen: (left: number) => `${left === 1 ? 'One more win' : `${left} more wins`} and the story comes out.`,
    rim: ['No border', 'Bronze border', 'Silver border', 'Gold border'],
    stage: (stage: Stage) => `Level ${['I', 'II', 'III'][stage - 1]}`,
    stageNote: (strength: number, coins: number, done: boolean) => `Average ${strength} · ${done ? '✓ ' : ''}${coins} coins`,
    stageLocked: (before: Stage) => `Win level ${['I', 'II', 'III'][before - 1]} first`,
    rematch: 'Rematch',
    against: (name: string) => `Rematch with ${name}`,
    goOn: (stage: Stage) => `On to level ${['I', 'II', 'III'][stage - 1]}`,
    back: 'To the album',
    fresh: (name: string) => `New card: ${name}`,
    newRim: (name: string, rim: 1 | 2 | 3) => `${name}: ${['bronze', 'silver', 'gold'][rim - 1]} card border`
  },
  quirks: {
    launisch: 'Has good days and bad days, sometimes in the same leg.',
    verlaesslich: 'Same quality every time. Don’t bother waiting for a wobble.',
    doppelangst: 'Gets the jitters on the winning double. Stick at it, even if you’re behind.',
    abgebrueht: 'Gets better the closer it gets to the end.',
    stur: 'Always aims at treble 20, even when something else would be cleverer.',
    gemuetlich: 'Never rushes a single throw.',
    eilig: 'Throws without stopping to think.',
    unauffaellig: 'No known weakness. And that tells you plenty.'
  } as Record<Quirk, string>,
  stories: {
    heinz: 'Harry drove trams for 41 years, always the number 6, never late. He won his darts off a sailor who didn’t want to part with the anchor on them. The number 6 terminated right outside the pub, and one day Harry simply stayed sitting down.',
    mia: 'By day Mia delivers parcels by bike, and she throws the way she rides: fast, and just missing everything. At ten she took out a lamp in the arcade. Lottie didn’t ban her. She gave her a first set of darts.',
    kalle: 'Charlie won the pub at dice and found out the next morning that it came with a mortgage. He’s aimed at treble 20 ever since. ‘In for a penny,’ he says. He hit a 180 once, in 1998, and there was nobody there.',
    bruno: 'Barney forges garden gates and cast his own darts, which is why they weigh so much. His hand shook before his master’s exam, it shook before his wedding, and it still shakes before every winning double. The marriage is holding up.',
    selma: 'Dr Frost wrote her doctorate on the flight of hailstones and came to the pub to test her formulas. She logs every single throw. On page 214 there’s just one word: ‘Luck?’ She’s underlined it three times.',
    rex: 'Before he was Rex he was Reginald, putting the skittles back up at his parents’ alley. His nan sewed the costume. She sits in the third row at every final, and that’s exactly when he throws his best.',
    paul: 'Paul never got to play as a kid, because Harry always said ‘in a minute’. So he practised alone for forty years, out in the shed. Harry still has no idea how good his brother is, and Paul isn’t telling.',
    jule: 'Jules won the bike race where Mia came second, and taught her darts to cheer her up. The two of them have been betting the washing-up ever since. Mia has very clean hands.',
    uwe: 'Hugh says the pork pies are the only reason he comes. He does, however, have a key to the pub, his own coat hook and, in a glass by the till, three darts with ‘Hugh’ written on them.',
    joerg: 'George carries pianos up to the fourth floor and can’t play a single one. He once stopped for a breather on the stairs, hit a key and dropped the stool in fright. That’s why he likes to be loud when he throws.',
    gerda: 'Gertie looks after the club funds and in twenty years has been exactly one penny short. She found it in 2003, behind the dartboard. She hasn’t left anyone alone with it since.',
    ronny: 'Ronnie has learned 37 videos of Rex off by heart, bow and all. Only the throw he taught himself, because someone was always stood in front of it. Rex knows him. He calls him ‘the one with the hair’.',
    willi: 'In 1961 Old Wally threw darts at balloons at the summer fair and won so many gingerbread hearts that the stallholder had to share his. His hands have trembled for years. ‘The hand does,’ he says, ‘the dart doesn’t.’',
    pia: 'Pip Sparks only meant to show people how to mend a lamp. Then a dart fell out of her pocket, straight into the bull, and 40,000 people saw it. Nobody’s asked about the lamp since. It still flickers, by the way.',
    enno: 'Enoch Tide spent 30 years on a salvage tug and learned to throw there, in heavy seas, at a board that rolled along with him. Enoch’s aim is better on land, but he still doesn’t trust the ground.',
    violetta: 'Violet Velvet used to shoot roses off hats in a variety show, blindfolded. Once it went wrong, and the audience took it for the big finale. Ever since, Violet has known: just act as if you meant it.',
    buchhalter: 'Nobody knows his name. On the entry form, the box for ‘Name’ just says ‘see attached’. Attached are all 162 ways to finish a leg, ranked by beauty. The last one is crossed out. Next to it he’s written: ‘Luck’.',
    kron: 'As a boy, Victor Crown came into Crown Palace by the tradesmen’s entrance and washed glasses. At his first title the whole kitchen turned out, all stood on the stage. Since the fifth, nobody in the kitchen claps. He’s noticed.',
    lotte: 'Lottie was champion three times, then melted down all three trophies to pay for her first machine. ‘Trophies sit about,’ she says, ‘a machine earns its keep.’ She didn’t want a fourth title. There was no room for another machine.',
    dartomat: 'The nameplate says ‘Built 1986, prototype, not for sale’. Lottie bought him at a flea market. On the first night he played 301 all by himself, against nobody, and lost. He doesn’t talk about it.'
  } as Record<string, string>
};
