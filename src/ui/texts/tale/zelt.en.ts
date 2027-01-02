import type { SceneBook } from '../../../game/tale/script';
import { NAMES, palOf, says } from './pals';

// Kapitel 3: Zeltgeflüster. Violetta bringt ein Angebot, der Buchhalter das Kleingedruckte.

const PALS = ['heinz', 'mia', 'kalle', 'enno'] as const;
const SELF = { x: 0, z: 2.15, heading: 0 };
const WIDE = { eye: { x: -0.95, y: 1.72, z: 0.45 }, target: { x: 0.15, y: 1.3, z: 3.4 } };

export const scenes: SceneBook = {
  blasmusik: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'zelt',
      self: SELF,
      cast: [{ who: pal, x: -0.86, z: 3 }, { who: 'willi', x: 0.72, z: 3.2 }, { who: 'pia', x: -0.05, z: 3.55 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'The beer tent. Four hundred people, a brass band and the smell of roasted almonds.', shot: 'wide', react: { [pal]: 'cheer', self: 'smile' } },
        { who: 'pia', text: 'And we’re live! Meet the Arrow’s very own arrow! The chat wants to know: pickle water, yes or no?', face: 'cheer', clip: 'wave', shot: 'two' },
        {
          ask: [
            { text: 'Never.', flag: 'niemals', then: [{ who: 'pia', text: 'Boom, nine hundred hearts! And one very sad pickle farmer.', face: 'grin' }] },
            { text: 'Save the Arrow!', flag: 'slogan', then: [{ who: 'pia', text: 'That’s a slogan. That is a SLOGAN! That’s going on mugs!', face: 'cheer', clip: 'clap' }] },
            { text: 'Is that thing on?', flag: 'senf', then: [{ who: 'pia', text: 'Has been for an hour. You’ve got mustard on your chin, by the way.', face: 'wink', react: { self: 'shocked' } }] }
          ]
        },
        says(pal, {
          heinz: { text: 'I danced in here in 1971. The floor’s still sticky.', face: 'smile' },
          mia: { text: 'They’ve got gingerbread hearts in here that are BIGGER THAN ME!', face: 'cheer' },
          kalle: { text: 'Nine coins a stein. And they call me dear.', face: 'squint' },
          enno: { text: 'Loud in here. And nowt’s rocking. Unnatural.', face: 'nervous' }
        }),
        { who: 'willi', text: 'Table nine, is it? There’s a fella sat there in a grey suit. Drinking WATER. In a beer tent!', face: 'shocked', shot: 'close' },
        { who: 'willi', text: 'Darts first, though. My table, my pot. And I’m eighty-four, so I get a head start.', face: 'smile' },
        says(pal, { heinz: 'A head start? Wally, you were saying that at seventy.', mia: 'A head start? Are you allowed?', kalle: 'A head start? Is that written down anywhere?', enno: 'Head start.' }, { face: 'squint', to: 'willi' }),
        { who: 'willi', text: 'A hundred points pensioner’s discount. It’s in the tent rules. I wrote ’em.', face: 'wink', to: pal, react: { pia: 'grin' } }
      ]
    };
  },

  angebot: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'zelt',
      self: SELF,
      cast: [{ who: pal, x: -0.86, z: 3 }, { who: 'violetta', x: 0.1, z: 3.5 }, { who: 'buchhalter', x: 0.85, z: 3.1 }],
      wide: WIDE,
      dark: true,
      beats: () => [
        { who: null, text: 'The lights go out. A spotlight searches, hesitates and finds velvet.', shot: 'wide' },
        { who: 'violetta', text: 'My darling! At last, a face you can still make out from row twenty.', face: 'smile', clip: 'bow', shot: 'two' },
        { who: 'violetta', text: 'I come bearing an offer. Eight thousand coins, a grand tour, your name in lights.', face: 'cheer', shot: 'close', react: { [pal]: 'shocked', self: 'shocked' }, dark: false },
        says(pal, { heinz: 'Eight thousand. That’d as good as save the Arrow.', mia: 'EIGHT? THOUSAND? Say that again!', kalle: 'That… That’s nearly everything we’re still short.', enno: 'Lot of wind, all of a sudden.' }, { face: 'shocked' }),
        { who: 'violetta', text: 'Just one teeny thing: you’d have to sign tonight. The gentlemen are in a hurry.', face: 'nervous' },
        { who: 'buchhalter', text: 'Good evening. Silver and Partners, Department of Surprise Prevention. Sign here, here and here, please.', face: 'neutral', shot: 'close' },
        {
          ask: [
            {
              text: 'I’ll read the small print first.',
              flag: 'gelesen',
              then: [
                { who: 'buchhalter', text: 'Nobody has done that in eleven years.', face: 'shocked' },
                { who: null, text: 'Clause 14, very small: ‘The undersigned shall never again throw for a pub.’', show: 'vertrag', shot: 'two', react: { [pal]: 'angry', violetta: 'shocked', self: 'angry' } }
              ]
            },
            {
              text: 'No. The Arrow’s not for sale.',
              flag: 'standhaft',
              then: [
                { who: 'buchhalter', text: 'A deviation. I shall note: no. And Clause 14 was so beautifully worded.', face: 'nervous' },
                { who: null, text: 'Clause 14, very small: ‘The undersigned shall never again throw for a pub.’', show: 'vertrag', shot: 'two', react: { [pal]: 'angry', violetta: 'shocked', self: 'angry' } }
              ]
            },
            {
              text: 'Eight thousand? Where do I sign?',
              flag: 'schwach',
              then: [
                says(pal, { heinz: 'Whoa. Read first, sign after. Pass us my glasses.', mia: 'STOP! There’s more at the bottom! Teeny tiny!', kalle: 'Hang on! I know all about small print these days.', enno: 'Stop. Reef ahead.' }, { face: 'shocked' }),
                { who: null, text: 'Clause 14, very small: ‘The undersigned shall never again throw for a pub.’', show: 'vertrag', shot: 'two', react: { [pal]: 'angry', violetta: 'shocked', self: 'shocked' } },
                { who: 'self', text: 'That was close.', face: 'relief' }
              ]
            }
          ]
        },
        { who: 'violetta', text: 'Clause 14? Nobody said a word to me about that.', face: 'sad', to: 'buchhalter', shot: 'two' },
        { who: 'buchhalter', text: 'You didn’t ask, Miss Velvet. That’s in Clause 15.', face: 'neutral', to: 'violetta' },
        { who: 'violetta', text: 'I am an artiste, not a decoy duck!', face: 'angry', clip: 'bust', to: 'buchhalter', react: { buchhalter: 'nervous' } },
        { who: 'violetta', text: 'Listen, my darling. We’ll do this my way: you, me and one single spotlight.', face: 'smile' },
        { who: 'violetta', text: 'And if you win, the whole night’s takings go to the Arrow.', face: 'wink', react: { [pal]: 'cheer' } },
        { who: 'buchhalter', text: 'That isn’t provided for in any of my tables.', face: 'nervous', clip: 'shake', to: 'violetta' }
      ]
    };
  },

  vorhang: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'zelt',
      self: SELF,
      cast: [{ who: pal, x: -0.86, z: 3 }, { who: 'violetta', x: 0.1, z: 3.5 }, { who: 'buchhalter', x: 0.85, z: 3.1 }],
      wide: WIDE,
      beats: () => [
        { who: 'violetta', text: 'They’re standing on the benches! For you. That has never happened to me. Marvellous!', face: 'cheer', clip: 'clap', shot: 'two', sound: 'applause' },
        { who: null, text: 'One thousand seven hundred coins on the night. And three pretzels nobody ordered.', shot: 'wide', sound: 'coin', react: { [pal]: 'cheer', self: 'cheer', buchhalter: 'squint' } },
        { who: 'buchhalter', text: 'I have checked the figures. You cannot possibly be winning. And yet you keep doing it.', face: 'squint', shot: 'close' },
        {
          ask: [
            { text: 'Why not do some sums for us?', flag: 'rechner', then: [{ who: 'buchhalter', text: 'That would be… irregular.', face: 'shocked' }, { who: 'buchhalter', text: 'I shall take the question away with me. To my lunch break.', face: 'nervous' }] },
            { text: 'Say hello to the firm from us.', flag: 'gruss', then: [{ who: 'buchhalter', text: 'The firm doesn’t say hello back. Office rules, section three.', face: 'neutral' }] }
          ]
        },
        { who: 'buchhalter', text: 'One last question for the form: is your old board still up? The one from before 1995?', face: 'focus', shot: 'close' },
        { who: 'self', text: 'Yes. Why?', face: 'squint', to: 'buchhalter', shot: 'two' },
        { who: 'buchhalter', text: 'The box must be filled in. That is all the box knows either.', face: 'neutral' },
        { who: 'buchhalter', text: 'A tip, entirely off the record: the firm now pays for the Town Hall. And for a certain Rex.', face: 'smug' },
        says(pal, { heinz: 'Rex? I taught that lad to tie his shoes.', mia: 'REX? Our Rex? With the HAIR?', kalle: 'Rex? He’s still got a tab open at mine.', enno: 'Rex. Hm. Too sparkly.' }, { face: 'shocked', to: 'buchhalter' }),
        { who: 'violetta', text: 'And should your knees knock in that hall: stage fright is my speciality. Shall I take your corner?', face: 'wink' },
        {
          ask: [
            { text: 'Violet, I’d be honoured.', corner: 'violetta', then: [{ who: 'violetta', text: 'I shall bring my own lighting.', face: 'cheer', clip: 'bow' }, says(pal, { heinz: 'And I’ll bring a cushion for them hard chairs.', mia: 'And I’ll bring the hooter!', kalle: 'And I’ll bring sandwiches.', enno: 'Good. Got a roof to see to.' }, { face: 'smile' })] },
            { text: `Ta, but ${NAMES[pal]} knows my knees.`, corner: pal, then: [says(pal, { heinz: 'Known ’em for years. Lovely knees.', mia: 'I KNOW THOSE KNEES!', kalle: 'Mostly from mopping round them.', enno: 'Aye.' }, { face: 'smile' }), { who: 'violetta', text: 'Loyalty! How old-fashioned. I’m touched.', face: 'smile' }] }
          ]
        },
        { who: null, text: 'The band strikes up a fanfare. A bit wonky, but just for you.', shot: 'wide', sound: 'tusch', react: { [pal]: 'cheer', violetta: 'cheer', self: 'cheer', buchhalter: 'smile' } }
      ]
    };
  }
};
