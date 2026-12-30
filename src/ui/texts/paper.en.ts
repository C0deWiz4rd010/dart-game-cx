import type { Text } from '../../i18n/lang';
import type { paperDe } from './paper.de';
import type { IssueKind, PhotoId } from '../../game/career/press';

/** `{n}` man selbst, `{r}` der letzte Gegner, `{c}` wer gewonnen hat, `{l}` das Ergebnis, `{o}` der Ort der Runde. */
interface Story {
  heads: readonly string[];
  subs: readonly string[];
  opens: readonly string[];
  middles: readonly string[];
  quotes: readonly string[];
}

const won: Record<IssueKind, Story> = {
  stadt: {
    heads: ['Cup glory for {n}!', 'This town belongs to {n}', 'Cup! Cup! Cup!'],
    subs: ['{r} beaten {l} in the final', 'Town Hall goes wild, caretaker too', 'From the Arrow to the podium'],
    opens: [
      'It was nearly closing time when the last dart thudded home at the Town Hall and not one bottom remained on a seat.',
      'Anyone who was not at the Town Hall last night will be claiming otherwise from today.'
    ],
    middles: [
      '{n} defeated {r} {l} in the final, causing even the caretaker to forget all about his sweeping.',
      'The final went {l} to {n}. {r} offered warm congratulations, then spent some time examining their own darts.'
    ],
    quotes: ['‘I just looked at the board,’ said {n}. Nothing further could be heard over the din.', 'Charlie, landlord, was seen dabbing his eyes. ‘It’s the smoke,’ he said. There has been no smoking there for years.']
  },
  krone: {
    heads: ['Majestic! Crown for {n}', 'The Palace bows down', '{n}: Crown champion'],
    subs: ['{r} falls {l} in the final', '16 came, one crown stayed', 'From the snug to the throne'],
    opens: [
      'Three thousand voices, one dart, then silence. Then the roof of Crown Palace very nearly came off.',
      'People will still be talking about it when those darts are lying in a glass case.'
    ],
    middles: [
      '{n} saw off {r} {l} and hoisted the crown aloft as if it weighed nothing. It weighs nine kilos.',
      'The final against {r} finished {l}. The chandeliers wobbled, but the roof had been surveyed beforehand.'
    ],
    quotes: ['‘I’m ringing Charlie,’ said {n} on the podium, and promptly did.', 'At the Arrow, a glass leapt off the shelf during the broadcast. It is believed to have jumped for joy.']
  },
  liga: {
    heads: ['Champions! {n} sealed it', 'A pennant for {n}', 'The league’s stuck with {n}'],
    subs: ['Last matchday, last doubt gone', 'Table framed, chalk sold out', 'Top, and stopping'],
    opens: ['No sum could change it in the end: first is first.', 'Seven evenings of throwing, totting up and hoping. Then there it was on the chalkboard.'],
    middles: ['{n} finished the Pub League season right at the top. From today a new pennant hangs above the shelf.', 'The Pub League has a name in first place, and that name is {n}.'],
    quotes: ['‘I always knew it,’ said eight people who had never said any such thing.', 'Harry copied out the table, folded it and tucked it into his wallet.']
  },
  pfeil: {
    heads: ['The Arrow stays!', 'Saved! Charlie pulls on', 'The Lucky Arrow won’t close'],
    subs: ['A whole pub throws itself free', 'Egg jar full, developers empty-handed', '{n} and the regulars celebrate'],
    opens: ['Last orders have been cancelled. For good.', 'The ‘To let’ sign is in the recycling, right next to yesterday’s edition of this newspaper.'],
    middles: ['{n} and the regulars saved the Lucky Arrow, dart by dart and coin by coin.', 'What began as a whip-round in the egg jar ended at Crown Palace. The pub is Charlie’s once more.'],
    quotes: ['‘Tonight it’s all on the house,’ cried Charlie. An hour later he took it back.', 'The egg jar is staying on the bar. No more eggs will be going in it.']
  }
};

const lost: Record<'stadt' | 'krone', Story> = {
  stadt: {
    heads: ['A near miss is an art too', 'Cup goes to {c}', 'The cup will have to wait'],
    subs: ['The road ends at {r} for {n}', '{n} bowed out {l}', 'Chin up, and elbow too'],
    opens: ['There are evenings when the wire is simply thicker than usual.', 'The applause was long. The walk home was longer.'],
    middles: ['{n} lost {l} to {r}. The cup eventually went home with {c}.', 'It finished {l} against {r}. The tournament went to {c}, but our hearts went to {n}.'],
    quotes: ['‘Next time,’ said {n}, who then ordered a water and threw for another two hours.', 'Lottie jotted three things on a beer mat and said two of them were easy.']
  },
  krone: {
    heads: ['The crown was within sight', 'A Palace coronation for {c}', 'Big night, thin wire'],
    subs: ['{l} defeat for {n} against {r}', 'The Palace applauds anyway', 'The dream is on hold for {n}'],
    opens: ['The only thing from our local that usually gets this far is the smell of pork pies.', 'At Crown Palace, every mistake is heard three thousand times over.'],
    middles: ['{n} went down {l} to {r}. The crown now sits with {c}, and we hear it is a bit tight.', 'After a {l} scoreline against {r}, it was all over. The crown went to {c}, but the Arrow cheered for {n}.'],
    quotes: ['‘Now I know where the door is,’ said {n}. ‘I’ll be back.’', 'Dr Frost has analysed the evening. Finding: four millimetres short.']
  }
};

export const paperEn: Text<typeof paperDe> = {
  /** Wenn niemand Bestimmtes gemeint ist. */
  others: 'the opposition',
  name: 'The Pub Gazette',
  motto: 'Independent · Impartial · Mostly sober',
  number: (no: number): string => `No. ${no}`,
  day: (day: string): string => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  stories: { won, lost },
  ears: [
    ['Weather', 'Dry inside, throats moist'], ['Weather', 'Dart showers tonight'], ['Weather', 'Cellar fog persists'], ['Weather', 'Sunny, wood later'],
    ['Price', 'A smile or 20 pence'], ['Price', 'Free at the Arrow'], ['Today', 'Pork pie and mustard'], ['Today', 'Triple the cat naps']
  ] as readonly (readonly [string, string])[],
  numbers: 'Tonight’s figures',
  rows: { result: 'Result', average: 'Average', big: 'Best visit', path: 'The road' },
  rumours: 'Heard at the bar',
  gossip: [
    'Rex is said to knit in secret. The scarf is reportedly ten feet long.', 'Charlie allegedly washes Harry’s favourite glass by hand.', 'Dr Frost laughed. Two witnesses, no photograph.',
    'Barney practises doubles when nobody’s looking. Everybody looks.', 'Mia throws faster than the scorer can chalk. The chalk has complained.', 'Triple the cat has reportedly applied for his own stool.',
    'A foghorn has gone missing at the harbour. Enoch knows nothing, loudly.', 'Old Wally only shakes to make the others nervous.', 'The Accountant added up a beer mat wrong. He took the day off.',
    'Violet Velvet is practising her curtsey. So is the Town Hall floor.', 'An egg jar is missing from the Arrow. The spoon is still there.', 'Lottie is training blindfolded. The wall now wears a helmet.',
    'Victor Crown is said to keep his crown in the fridge.', 'Pip Sparks films it all. This line too.', 'Gertie is knitting flights. They fly well, we’re told, but warm.', 'The STRIKE-O-MATIC flashes at night. Nobody has plugged it in.'
  ],
  ads: 'Small ads',
  notices: [
    'Wanted: left glove. Will offer right.', 'For sale: dartboard, hardly hit.', 'Lost cat. Never mind, he’s on the bar.', 'Mental arithmetic lessons, doubles only. Box 32.',
    'Will swap 26 for a 180. Serious offers only.', 'Found: false teeth, beer tent, table 9. Please collect with a smile.', 'Who has my dart? It’s probably still stuck in.', 'Excuses bought, used ones too.',
    'Lift to harbour wanted. I’m seaworthy, my car isn’t.', 'Pork pie recipe offered in return for silence.', 'Lucky pig for loan. No bad luck so far.', 'Playing partner wanted. Must be able to lose.'
  ],
  caption: { won: 'Our picture: {n} with the silverware. Our photographer kept well back.', liga: 'Our picture: {n} and that top-of-the-table feeling.', pfeil: 'Our picture: {n} and Charlie. The beer was held by whoever still could.', lost: 'Our picture: {c} rejoicing, {n} applauding bravely.' },
  open: 'Read paper',
  fresh: 'Hot off the press: read the paper',
  close: 'Fold up',
  save: 'Save as picture',
  saved: 'Saved',
  file: (no: number): string => `pub-gazette-${no}.png`,
  older: 'Older issue',
  newer: 'Newer issue',
  of: (at: number, all: number): string => `${at} of ${all}`,
  photos: { krone: 'Crown!', pokal: 'Town champ', max: 'My first 180', liga: '1st place', finish: 'What a finish' } satisfies Record<PhotoId, string>,
  /** Handgeschriebener Zettel von Kalle an einer noch leeren Pressewand. */
  room: ['Still plenty', 'of room here!', 'Charlie'],
  wall: {
    title: 'In the papers',
    text: 'Charlie cuts out everything the paper says about you.',
    onlyPhotos: 'Charlie pins up what he’s proud of. After the next tournament the paper joins in.',
    list: (n: number): string => (n === 1 ? 'One issue in the archive' : `${n} issues in the archive`)
  },
  archive: (n: number): string => (n === 1 ? 'The Pub Gazette, one issue' : `The Pub Gazette, ${n} issues`)
};
