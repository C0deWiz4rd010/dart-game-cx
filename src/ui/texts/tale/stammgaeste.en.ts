import { STOOL_Y } from '../../../game/bar/guests';
import type { Mark, SceneBook } from '../../../game/tale/script';

// Die kleinen Geschichten der Stammgäste: je drei Szenen. Zwischen der ersten und der zweiten liegt ein Auftrag, vor der dritten ein Match.

const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const BAR = { site: 'kneipe', self: { x: 0.45, z: 3.62, heading: 0.1 }, wide: { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } } } as const;
/** Steht neben einem an der Theke. */
const beside = (who: Mark['who']): Mark => ({ who, x: 1.45, z: 4.1 });
const HALL = { site: 'halle', self: { x: -0.2, z: 2.05, heading: 0 }, wide: { eye: { x: -1.15, y: 1.75, z: 0.42 }, target: { x: 0.1, y: 1.28, z: 3 } } } as const;
const ARCADE = { site: 'spielhalle', self: { x: -0.6, z: 1.95, heading: 0.6 }, wide: { eye: { x: 0.1, y: 1.75, z: 0.46 }, target: { x: -0.12, y: 1.28, z: 2.5 } } } as const;
const LOTTE: Mark = { who: 'lotte', x: 0.5, z: 2.5 };

export const scenes: SceneBook = {
  // --- Heinz: fünfzig Jahre Linie 6 -------------------------------------------
  heinz1: {
    ...BAR,
    cast: [KALLE, HEINZ],
    beats: () => [
      { who: null, text: 'Harry is turning an old bus ticket over in his fingers. Number 6, single.', shot: 'wide', react: { heinz: 'smile', kalle: 'neutral' } },
      { who: 'heinz', text: 'Fifty years, she says. Saturday. Golden wedding.', face: 'smile', shot: 'close' },
      { who: 'kalle', text: 'And you’re telling me TODAY?', face: 'shocked', to: 'heinz' },
      { who: 'heinz', text: 'Rosie got on my bus, and when we reached the last stop she didn’t get off.', face: 'smile', shot: 'two' },
      { who: 'heinz', text: 'Then she beat me on that board over there. And said, ‘I’ll have him.’', face: 'wink' },
      { ask: [
        { text: 'And you never got a rematch?', then: [{ who: 'heinz', text: 'For fifty years she’s been saying, ‘Later, Harry.’', face: 'smug' }] },
        { text: 'What are you getting her?', then: [{ who: 'heinz', text: 'Well. She says she only wants one thing: for me to lose properly, just once.', face: 'nervous' }] }
      ] },
      { who: 'heinz', text: 'We play Saturday. I need to practise. In secret. Help me out with a little job first?', face: 'focus' }
    ]
  },
  heinz2: {
    ...BAR,
    cast: [KALLE, HEINZ],
    beats: () => [
      { who: null, text: 'Harry is wearing a tie today. Charlie is trying not to look.', shot: 'wide', react: { heinz: 'smug', kalle: 'squint' } },
      { who: 'kalle', text: 'Is that… my tie?', face: 'squint', to: 'heinz' },
      { who: 'heinz', text: 'Borrowed it. 1998. You never asked for it back.', face: 'grin', to: 'kalle' },
      { who: 'heinz', text: 'Right. You’re Rosie now. Throw your best, and when I miss, you say, ‘Oh, Harry.’', face: 'focus', shot: 'two' },
      { ask: [
        { text: 'Oh, Harry.', then: [{ who: 'heinz', text: 'Spooky. That’s her to a T.', face: 'shocked' }] },
        { text: 'Shall I let you win?', then: [{ who: 'heinz', text: 'Don’t you dare. She notices that sort of thing. She notices EVERYTHING.', face: 'shocked' }] }
      ] },
      { who: 'kalle', text: 'I’ll dig out the good tablecloth. The one without the burn hole.', face: 'smile', to: 'heinz' }
    ]
  },
  heinz3: {
    ...BAR,
    cast: [KALLE, HEINZ],
    beats: () => [
      { who: null, text: 'Sunday. There’s still confetti on the bar. Harry has brought a photo.', shot: 'wide', react: { heinz: 'smile', kalle: 'smile' } },
      { who: 'kalle', text: 'Well? WELL? I was stuck in the kitchen the whole time!', face: 'nervous', to: 'heinz' },
      { who: 'heinz', text: 'Fifty years’ practice. Fifty!', face: 'neutral', shot: 'close' },
      { who: 'heinz', text: 'She won. With the last dart. And then she said, ‘I’ll have him again.’', face: 'smile' },
      { who: 'kalle', text: 'I’ve got something in my eye.', face: 'sad', clip: 'rub', to: 'heinz' },
      { who: 'heinz', text: 'Here. A copy for you. Without you I’d have made a fool of myself. This way I only lost.', face: 'wink', shot: 'two' },
      { who: null, text: 'In the photo: two old folk in front of a dartboard, both laughing so hard that it’s come out blurred.', shot: 'wide', react: { self: 'smile', heinz: 'smile' } }
    ]
  },

  // --- Mia: ohne Stimme --------------------------------------------------------
  mia1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('mia')],
    beats: () => [
      { who: null, text: 'Something’s not right. It’s quiet. Mia is sitting there opening her mouth, but nothing’s coming out.', shot: 'wide', react: { mia: 'sad', kalle: 'nervous', heinz: 'squint' } },
      { who: 'heinz', text: 'Is the jukebox broken? Or is it me?', face: 'squint', to: 'kalle' },
      { who: 'mia', text: '(a note) VOICE GONE!!!', face: 'shocked', clip: 'bust', shot: 'close' },
      { who: 'kalle', text: 'So you can shout on paper as well.', face: 'smug', to: 'mia' },
      { who: 'mia', text: '(another note) Cheered too loud. Doctor says: 7 days’ rest. SEVEN!', face: 'angry' },
      { ask: [
        { text: 'You’ll never manage it.', then: [{ who: 'mia', text: '(note, underlined three times) WILL!!!', face: 'angry' }] },
        { text: 'Shall I cheer for you?', then: [{ who: 'mia', text: '(note) Yes please. But do it PROPERLY.', face: 'smile' }] }
      ] },
      { who: 'mia', text: '(note) I’m bored. Will you do me a favour? Then I’ve got something to watch.', face: 'sad', shot: 'two' }
    ]
  },
  mia2: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('mia')],
    beats: () => [
      { who: null, text: 'Day five. Mia has got through four notepads.', shot: 'wide', react: { mia: 'focus', kalle: 'relief' } },
      { who: 'kalle', text: 'Yesterday I heard the fridge for the first time. It sings.', face: 'smile', to: 'heinz' },
      { who: 'mia', text: '(note) Match! You and me! Anyone who laughs or cheers loses 50 points!', face: 'grin', shot: 'two' },
      { who: 'heinz', text: 'That’s not fair. She can’t anyway.', face: 'squint', to: 'mia' },
      { who: 'mia', text: '(a note with a drawing of Harry as a pork pie)', face: 'smug', shot: 'close' },
      { ask: [
        { text: 'Pff… hahaha!', then: [{ who: 'mia', text: '(note) FIFTY POINTS TO ME!', face: 'cheer', clip: 'flex' }] },
        { text: 'Not laughing. Coughing.', then: [{ who: 'mia', text: '(note) Coughing’s 50 as well.', face: 'smug' }] }
      ] }
    ]
  },
  mia3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('mia')],
    beats: () => [
      { who: null, text: 'Day seven. Mia clears her throat. Just to be safe, Charlie moves the glasses in from the edge.', shot: 'wide', react: { mia: 'focus', kalle: 'nervous', heinz: 'nervous' } },
      { who: 'mia', text: 'Hello.', face: 'neutral', shot: 'close' },
      { who: 'heinz', text: 'Well, I never. That was quiet.', face: 'relief', to: 'mia' },
      { who: 'mia', text: 'HELLOOOO! I’M BAAACK! DID YOU MISS ME?', face: 'cheer', clip: 'win', shot: 'wide', react: { kalle: 'shocked', heinz: 'shocked', self: 'shocked' } },
      { who: null, text: 'In the arcade next door, an alarm goes off.', shot: 'wide' },
      { who: 'mia', text: 'Know what I noticed? When you keep quiet, you can hear how nice everyone is.', face: 'smile', shot: 'two' },
      { who: 'mia', text: 'Here, my last note. Just for you. It’s got something quiet on it.', face: 'smile' },
      { who: null, text: 'On the note, in tiny letters, it says: ‘thank you’.', shot: 'close', react: { self: 'smile' } }
    ]
  },

  // --- Kalle: das Rezept -------------------------------------------------------
  kalle1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('uwe')],
    beats: () => [
      { who: null, text: 'Hugh has left a pork pie. Half of one. That has never happened before.', shot: 'wide', react: { uwe: 'sad', kalle: 'shocked', heinz: 'shocked' } },
      { who: 'uwe', text: 'I don’t like to say owt. But it tastes of… nowt.', face: 'sad', to: 'kalle' },
      { who: 'kalle', text: 'Nan’s recipe’s gone. That bit of paper’s been stuck on the fridge for thirty years.', face: 'sad', shot: 'close' },
      { who: 'kalle', text: 'Been doing them from memory since Monday. Something’s missing. Something small. Nan always laughed and never said what.', face: 'nervous' },
      { ask: [
        { text: 'Nutmeg, maybe?', then: [{ who: 'uwe', text: 'I said that. And liquorice. And mustard. And love.', face: 'squint' }] },
        { text: 'Maybe it was love.', then: [{ who: 'heinz', text: 'No, that’s in. You can taste it. It wants something sour.', face: 'focus' }] }
      ] },
      { who: 'kalle', text: 'I need a quiet think. Can you take care of something out front for me?', face: 'sad', shot: 'two' }
    ]
  },
  kalle2: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('uwe')],
    beats: () => [
      { who: null, text: 'There are twelve plates on the bar. On each one sits a pork pie with a little flag.', shot: 'wide', react: { kalle: 'focus', uwe: 'nervous', heinz: 'nervous' } },
      { who: 'kalle', text: 'Trials one to twelve. Somebody’s got to taste them. Hugh already has.', face: 'focus', shot: 'two' },
      { who: 'uwe', text: 'Not number seven. Please, not number seven.', face: 'shocked', to: 'self' },
      { who: 'kalle', text: 'We’ll play for it. You lose, you taste all twelve. You win, I do.', face: 'smug' },
      { ask: [
        { text: 'What’s in number seven?', then: [{ who: 'kalle', text: 'Coffee.', face: 'neutral' }, { who: 'uwe', text: 'And jelly babies!', face: 'sad', to: 'self' }] },
        { text: 'I’ll win. Out of fear.', then: [{ who: 'heinz', text: 'Best motivation there is.', face: 'grin' }] }
      ] }
    ]
  },
  kalle3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('uwe')],
    beats: () => [
      { who: null, text: 'Charlie is chewing. Eleven plates are empty. He looks like a man who has eaten number seven.', shot: 'wide', react: { kalle: 'sad', uwe: 'nervous', heinz: 'smile' } },
      { who: 'kalle', text: 'Nothing. Not one of them. I give up. Pass us something to take the taste away.', face: 'sad', shot: 'close' },
      { who: null, text: 'Harry slides over the nearest thing to hand. A glass of pickle water.', shot: 'wide', react: { heinz: 'neutral' } },
      { who: 'kalle', text: 'Hang on.', face: 'shocked', shot: 'close' },
      { who: 'kalle', text: 'That’s IT. Nan put pickle water in the pork pies. PICKLE WATER!', face: 'shocked', react: { uwe: 'shocked', heinz: 'grin' } },
      { who: 'heinz', text: 'Of all things.', face: 'grin', to: 'kalle' },
      { ask: [
        { text: 'This stays between us.', then: [{ who: 'kalle', text: 'Not a word. To anyone. EVER.', face: 'nervous' }] },
        { text: 'Your nan was a genius.', then: [{ who: 'kalle', text: 'And a crafty one. Thirty years she kept that quiet!', face: 'smile' }] }
      ] },
      { who: 'uwe', text: 'Tastes like the old days again. I’ll have six.', face: 'cheer', clip: 'bellyPat', shot: 'two' },
      { who: 'kalle', text: 'Here, the new recipe. The only copy. In case my fridge goes walkabout again.', face: 'smile' }
    ]
  },

  // --- Bruno: das Gedicht ------------------------------------------------------
  bruno1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('bruno')],
    beats: () => [
      { who: null, text: 'There’s a folded sheet of paper under Barney’s stool. You pick it up.', shot: 'wide', react: { bruno: 'neutral' } },
      { who: 'self', text: '‘You are my anvil, I’m your…’', face: 'squint', shot: 'close' },
      { who: 'bruno', text: 'GIVE THAT HERE.', face: 'angry', clip: 'bust' },
      { who: 'bruno', text: 'That’s… an invoice. For a garden gate.', face: 'nervous', shot: 'two' },
      { ask: [
        { text: 'An invoice that rhymes?', then: [{ who: 'bruno', text: 'Modern bookkeeping.', face: 'nervous' }] },
        { text: 'Barney. That’s lovely.', then: [{ who: 'bruno', text: 'You think so? I… not so loud.', face: 'shocked' }] }
      ] },
      { who: 'bruno', text: 'All right. It’s Annie’s birthday. I want to read her something. In front of everyone. My hand’s shaking already.', face: 'sad', shot: 'close' },
      { who: 'bruno', text: 'Help me with something easy first. Then we’ll talk rhymes.', face: 'focus' }
    ]
  },
  bruno2: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('bruno')],
    beats: () => [
      { who: null, text: 'Barney is stood at the bar, muttering. Charlie is pretending to pull a pint.', shot: 'wide', react: { bruno: 'nervous', kalle: 'smile', heinz: 'smile' } },
      { who: 'bruno', text: 'Does anything rhyme with ‘anvil’?', face: 'squint' },
      { who: 'heinz', text: '‘Dan will’?', face: 'neutral', to: 'bruno' },
      { who: 'bruno', text: 'That’s two words, Harry. And who’s Dan?', face: 'sad', to: 'heinz' },
      { ask: [
        { text: 'It doesn’t have to rhyme.', then: [{ who: 'bruno', text: 'It doesn’t? And nobody tells me? Three weeks!', face: 'shocked' }] },
        { text: 'Read it like you throw: just let go.', then: [{ who: 'bruno', text: 'On a double I never let go. That’s the whole problem.', face: 'sad' }] }
      ] },
      { who: 'bruno', text: 'Know what? We’ll practise. Doubles only. If I can stand that, I can stand anything.', face: 'focus', shot: 'two' }
    ]
  },
  bruno3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('bruno')],
    beats: () => [
      { who: null, text: 'Annie’s birthday. The pub is packed. Barney unfolds the paper. His hand isn’t shaking.', shot: 'wide', react: { bruno: 'focus', kalle: 'smile', heinz: 'smile' } },
      { who: 'bruno', text: '‘I’ll bend an iron bar in two,', face: 'neutral', shot: 'close' },
      { who: 'bruno', text: 'but never, love, would I bend you.', face: 'smile' },
      { who: 'bruno', text: 'I hit my double when you laugh. You steady me, my better half.’', face: 'smile' },
      { who: null, text: 'For a moment there’s silence. Then Annie shouts from the back: ‘Louder!’', shot: 'wide', sound: 'applause', react: { kalle: 'relief', heinz: 'cheer', bruno: 'shocked', self: 'cheer' } },
      { who: 'kalle', text: 'Drinks are on me tonight. Calluses and couplets. Who’d have thought it.', face: 'relief', clip: 'rub', to: 'bruno' },
      { who: 'bruno', text: 'Here. The best copy. Annie said the second one goes to whoever gave me the courage.', face: 'smile', shot: 'two' },
      { who: 'bruno', text: 'And breathe a word of it down the club, I’ll weld your door shut.', face: 'wink' }
    ]
  },

  // --- Dr. Frost: Seite 215 ----------------------------------------------------
  selma1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('selma')],
    beats: () => [
      { who: null, text: 'Dr Frost has her throwing log open. Page 214. It has just one word on it: ‘Luck?’', shot: 'wide', react: { selma: 'squint' } },
      { who: 'selma', text: 'Harry hit three in a row after touching wood. This is unacceptable.', face: 'squint', clip: 'glasses' },
      { who: 'heinz', text: 'It was oak. Doesn’t work with pine.', face: 'smug', to: 'selma' },
      { who: 'selma', text: 'I shall now prove that there is no such thing as luck. With a four-leaf clover. In a test tube. Sterile.', face: 'focus', shot: 'close' },
      { ask: [
        { text: 'And what if it does work?', then: [{ who: 'selma', text: 'Then I shall have to rewrite a very thick book.', face: 'nervous' }] },
        { text: 'Can I give it a rub?', then: [{ who: 'selma', text: 'DO NOT TOUCH. You are the control group.', face: 'shocked' }] }
      ] },
      { who: 'selma', text: 'The experiment requires data. I have a small request.', face: 'neutral', shot: 'two' }
    ]
  },
  selma2: {
    ...BAR,
    dark: true,
    cast: [KALLE, HEINZ, beside('selma')],
    beats: () => [
      { who: null, text: 'Nine candles stand on the bar, spaced exactly the same distance apart.', shot: 'wide', react: { selma: 'focus', kalle: 'squint', heinz: 'neutral' } },
      { who: 'selma', text: 'I have removed all sources of interference. Light, noise and Harry.', face: 'focus' },
      { who: 'heinz', text: 'I’m sat right here.', face: 'neutral', to: 'selma' },
      { who: 'selma', text: 'Statistically, you’re sat in the next room.', face: 'neutral', to: 'heinz' },
      { ask: [
        { text: 'So who’s got the clover?', then: [{ who: 'selma', text: 'Not even I know. It’s called double-blind. It is driving me mad.', face: 'nervous' }] },
        { text: 'Candlelight? Very romantic.', then: [{ who: 'selma', text: 'They are standard candles.', face: 'squint' }] }
      ] },
      { who: 'selma', text: 'Let us begin. May the luck… Excuse me. May the average be with you.', face: 'smile', shot: 'two' }
    ]
  },
  selma3: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('selma')],
    beats: () => [
      { who: 'selma', text: 'The results are in. The clover was in MY pocket the whole time. And I lost.', face: 'neutral', shot: 'two' },
      { who: 'heinz', text: 'So it’s not lucky, then.', face: 'smug', to: 'selma' },
      { who: 'selma', text: 'So I thought. Then I walked home and laughed at the bus stop. For no reason. Four minutes.', face: 'smile', shot: 'close' },
      { who: 'selma', text: 'That last happened to me in 2009. It was a very lovely evening. With all of you.', face: 'relief' },
      { ask: [
        { text: 'Sounds like luck to me.', then: [{ who: 'selma', text: 'It cannot be ruled out.', face: 'smile' }] },
        { text: 'Is that going in the book?', then: [{ who: 'selma', text: 'Page 215. One word: ‘Yes.’', face: 'smile' }] }
      ] },
      { who: 'selma', text: 'Keep the test tube. I don’t need it any more. I have the Arrow.', face: 'smile', shot: 'two' },
      { who: 'kalle', text: 'Did she just say something nice? Harry, touch wood!', face: 'shocked', to: 'heinz' }
    ]
  },

  // --- Rex: ohne Glanz ---------------------------------------------------------
  rex1: {
    ...BAR,
    cast: [KALLE, HEINZ, beside('rex')],
    beats: () => [
      { who: null, text: 'Rex sneaks in the back way, wrapped up in a big coat. In summer that would be odd. It’s odd now.', shot: 'wide', react: { rex: 'nervous', kalle: 'squint', heinz: 'squint' } },
      { who: 'rex', text: 'Nobody laughs.', face: 'angry', shot: 'close' },
      { who: 'kalle', text: 'Why would we…', face: 'neutral', to: 'rex' },
      { who: 'rex', text: 'Ronnie wanted to do me a favour. He washed my sparkly jacket. At ninety degrees.', face: 'sad', shot: 'two' },
      { who: null, text: 'Rex lays the jacket on the bar. It would fit a teddy bear. A small one.', shot: 'wide', react: { kalle: 'shocked', heinz: 'grin', self: 'shocked' } },
      { ask: [
        { text: 'Aww, cute!', then: [{ who: 'rex', text: 'I said NOBODY.', face: 'angry' }] },
        { text: 'Didn’t your nan make that?', then: [{ who: 'rex', text: 'Took her three weeks. Every sequin by hand. I can’t tell her.', face: 'sad' }] }
      ] },
      { who: 'rex', text: 'I’m on Friday. Without the jacket I’m just plain Reginald. Take my mind off it. I’ve got a job for you.', face: 'sad', shot: 'close' }
    ]
  },
  rex2: {
    ...HALL,
    cast: [{ who: 'ronny', x: -1.05, z: 2.8 }, { who: 'rex', x: 0.5, z: 2.95 }],
    beats: () => [
      { who: null, text: 'Friday, the Town Hall. Rex is on stage in a jumper. He looks grey. So does the jumper.', shot: 'wide', react: { rex: 'nervous', ronny: 'sad' } },
      { who: 'ronny', text: 'I’m so sorry! The label said ‘30’, and I thought, more’s better!', face: 'sad', to: 'rex' },
      { who: 'rex', text: 'People don’t know me like this. Nobody clapped. One of them asked me where the toilets were.', face: 'sad', shot: 'close' },
      { ask: [
        { text: 'Jackets don’t throw. You do.', then: [{ who: 'rex', text: '… That’s what Nan always said.', face: 'shocked' }] },
        { text: 'Then show them Reginald.', then: [{ who: 'rex', text: 'Nobody here knows him.', face: 'nervous' }, { who: 'self', text: 'Not yet.', face: 'wink' }] }
      ] },
      { who: 'rex', text: 'All right. One match. No sparkle, no bowing. Just darts.', face: 'focus', shot: 'two' }
    ]
  },
  rex3: {
    ...HALL,
    cast: [{ who: 'ronny', x: -1.05, z: 2.8 }, { who: 'rex', x: 0.5, z: 2.95 }],
    beats: () => [
      { who: null, text: 'He’s lost. And still the whole hall gets to its feet. Loudest of all, an old lady in the third row.', shot: 'wide', sound: 'applause', react: { rex: 'shocked', ronny: 'cheer', self: 'cheer' } },
      { who: 'rex', text: 'They’re shouting ‘Reginald’. Can you hear that? How do they know?', face: 'shocked', shot: 'close' },
      { who: 'ronny', text: 'From me! I wrote it on a sign! More’s better!', face: 'cheer', to: 'rex' },
      { who: 'rex', text: 'Nan knew about the jacket all along. She laughed and said, ‘It was too tight anyway, love.’', face: 'smile', shot: 'two' },
      { who: 'rex', text: 'The new one’s ready. With twice the sparkle. No sense overdoing the modesty.', face: 'grin', clip: 'flex' },
      { ask: [
        { text: 'And the little one?', then: [{ who: 'rex', text: 'It’s yours. So someone can remind you you’re good without it.', face: 'smile' }] },
        { text: 'Can I call you Reginald?', then: [{ who: 'rex', text: 'Once a year. And take that little jacket before Ronnie washes it again.', face: 'wink' }] }
      ] }
    ]
  },

  // --- Lotte: das Finale von 1994 ----------------------------------------------
  lotte1: {
    ...ARCADE,
    cast: [LOTTE],
    beats: () => [
      { who: null, text: 'Something rattles. Lottie has unscrewed the change machine and is holding something up to the neon.', shot: 'wide', react: { lotte: 'squint' } },
      { who: 'lotte', text: 'Well, look at this. Eighteen hundred tokens, three trouser buttons and you.', face: 'shocked', shot: 'close' },
      { who: 'self', text: 'What is it?', face: 'squint', shot: 'two' },
      { who: 'lotte', text: 'My fourth title. Nearly. The 1994 final, right here in the arcade. Winner gets the silver token.', face: 'smile' },
      { who: 'lotte', text: 'It was one leg all. Last leg. Then the power went. The whole street.', face: 'neutral' },
      { ask: [
        { text: 'Who were you playing?', then: [{ who: 'lotte', text: 'Harry. He’s still waiting for the lights to come back on.', face: 'grin' }] },
        { text: 'Why did the power go?', then: [{ who: 'lotte', text: 'Because someone had plugged seven machines into one socket. Don’t ask who.', face: 'nervous' }] }
      ] },
      { who: 'lotte', text: 'I’ll have a think. Do us a favour in the meantime, will you?', face: 'wink' }
    ]
  },
  lotte2: {
    ...ARCADE,
    cast: [LOTTE, { who: 'heinz', x: -0.2, z: 2.85 }],
    beats: () => [
      { who: null, text: 'Harry is standing in the arcade, blinking as if someone’s just dropped him off on a spaceship.', shot: 'wide', react: { heinz: 'squint', lotte: 'grin' } },
      { who: 'heinz', text: 'Is the power back on?', face: 'neutral', to: 'lotte' },
      { who: 'lotte', text: 'Since 1994, Harry.', face: 'smug', to: 'heinz' },
      { who: 'heinz', text: 'Then we can carry on. It was one all. My throw first.', face: 'focus', to: 'lotte', shot: 'two' },
      { who: 'lotte', text: 'It was NOT. And my shoulder’s had it. You there! You’re throwing for me.', face: 'angry', to: 'self', shot: 'close' },
      { ask: [
        { text: 'It’d be an honour.', then: [{ who: 'lotte', text: 'I should think so. Don’t lose. I’ve got a memory like a machine.', face: 'grin' }] },
        { text: 'No pressure, then?', then: [{ who: 'lotte', text: 'Only thirty-two years’ worth.', face: 'smug' }] }
      ] },
      { who: 'heinz', text: 'One leg. On the machine. And nobody pulls the plug this time.', face: 'wink', shot: 'two' }
    ]
  },
  lotte3: {
    ...ARCADE,
    cast: [LOTTE, { who: 'heinz', x: -0.2, z: 2.85 }],
    beats: () => [
      { who: null, text: 'Every machine in the arcade plays its winning jingle at once. It sounds dreadful. It sounds wonderful.', shot: 'wide', react: { lotte: 'cheer', heinz: 'grin', self: 'cheer' } },
      { who: 'lotte', text: 'Four titles. FOUR! No woman in this town’s ever done that!', face: 'cheer', clip: 'robot', shot: 'close' },
      { who: 'heinz', text: 'Well done, Lottie. Fair and square. Just a bit late.', face: 'smile', to: 'lotte', shot: 'two' },
      { who: 'lotte', text: 'Funny thing, though. I melted down the other three trophies without batting an eyelid.', face: 'smile' },
      { ask: [
        { text: 'And the token?', then: [{ who: 'lotte', text: 'Not this one. You pocket it. You threw for it.', face: 'smile' }] },
        { text: 'Is it going in the melting pot?', then: [{ who: 'lotte', text: 'Don’t you dare. It’s yours. Without you it’d still be in among the buttons.', face: 'smile' }] }
      ] },
      { who: 'heinz', text: 'Rematch?', face: 'wink', to: 'lotte' },
      { who: 'lotte', text: 'In thirty-two years, Harry. Put your name down.', face: 'grin', to: 'heinz', shot: 'close' }
    ]
  }
};
