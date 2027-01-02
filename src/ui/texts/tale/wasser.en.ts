import type { Mark, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, only, palOf, says } from './pals';

// Kapitel 2: Fremdes Wasser. Im Klabauter geht es um den Topf, und Enno hat Post vom Kontor.

const PALS = ['heinz', 'mia', 'kalle'] as const;
const ENNO: Mark = { who: 'enno', x: 0.1, z: 4.96, heading: Math.PI, pose: 'bar', up: 0.18 };
const JOERG: Mark = { who: 'joerg', x: 1.15, z: 3.25 };
const SELF = { x: 0.3, z: 3.12, heading: 0.1 };
const WIDE = { eye: { x: -1.05, y: 1.75, z: 0.6 }, target: { x: 0.2, y: 1.2, z: 4 } };

export const scenes: SceneBook = {
  moin: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'hafen',
      self: SELF,
      cast: [ENNO, JOERG, { who: pal, x: -0.68, z: 3.3 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'The Salty Ghost, down at the harbour. The floor creaks as though it’s got opinions of its own.', shot: 'wide' },
        { who: 'enno', text: 'Now then.', face: 'neutral', shot: 'close' },
        says(pal, {
          heinz: { text: 'For Enoch, that was quite a speech.', face: 'wink' },
          mia: { text: 'Hiya! I’m Mia! Does it always smell this fishy in here?', face: 'cheer', clip: 'wave', to: 'enno' },
          kalle: { text: 'Landlord Tide. Lovely bar. Did it used to be a boat?', face: 'smile', to: 'enno' }
        }),
        { who: 'enno', text: { heinz: 'Harry. Still alive, then.', mia: 'No. Mornings, it smells of seaweed.', kalle: 'Still is a boat. Just doesn’t go anywhere.' }[pal], face: 'neutral', to: pal, shot: 'two' },
        { who: 'enno', text: 'And what brings you lot onto the water?', face: 'squint' },
        {
          ask: [
            { text: 'We need money. Lots of it.', flag: 'offen', then: [{ who: 'enno', text: 'Honest. Don’t hear much of that round here.', face: 'smile' }] },
            { text: 'We’re here to win.', flag: 'forsch', then: [{ who: 'enno', text: 'They all say that. Then comes the first wave.', face: 'smug' }] },
            { text: 'Now then.', flag: 'moin', then: [{ who: 'enno', text: 'At last. Someone with manners.', face: 'smile' }, { who: null, text: 'Without being asked, Enoch slides a mug of tea your way. George looks jealous.', shot: 'two', react: { joerg: 'shocked' } }] }
          ]
        },
        { who: 'joerg', text: 'Saturdays, the big pot’s on the table. Anyone who wants it has to get past me first.', face: 'grin', clip: 'flex' },
        { who: 'enno', text: 'House rule. At the Salty Ghost, only doubles count.', face: 'focus', shot: 'close', react: { [pal]: 'shocked', self: 'shocked' } },
        says(pal, { heinz: 'Only doubles? Who dreams up a thing like that?', mia: 'ONLY DOUBLES? That’s like riding a bike with no bike!', kalle: 'Only doubles? The drinks’ll go warm.' }, { face: 'shocked', to: 'enno' }),
        { who: 'enno', text: 'Boat’s got a double bottom and all. One of them doesn’t leak.', face: 'neutral', to: pal },
        { who: 'joerg', text: 'And when she creaks, hang on tight. That means there’s a wave coming.', face: 'wink', shot: 'two' }
      ]
    };
  },

  post: ({ corner }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'hafen',
      self: SELF,
      cast: [ENNO, JOERG, { who: pal, x: -0.68, z: 3.3 }],
      wide: WIDE,
      beats: () => [
        { who: 'joerg', text: 'I’ve carried pianos up four flights of stairs. That was heavier going.', face: 'sad', clip: 'towel', shot: 'two' },
        { who: 'enno', text: 'Not bad. For a landlubber.', face: 'smile' },
        says(pal, { heinz: 'Only Enoch left. Then the pot’s ours.', mia: 'YES! One more and the whole pot’s ours!', kalle: 'One more and the pot’s ours. I hardly dare breathe.' }, { face: 'cheer' }),
        { who: 'enno', text: 'Hold on.', face: 'sad', shot: 'close' },
        { who: null, text: 'He lays an envelope on the bar. You know that silver seal. Only now do you spot the little crown on it.', show: 'siegel', shot: 'wide', react: { [pal]: 'shocked', self: 'shocked', joerg: 'nervous' } },
        { who: 'enno', text: 'Silver and Partners. Five hundred coins for me, if you lot go home with empty pockets.', face: 'neutral' },
        says(pal, { heinz: { text: 'And? Did you take it?', face: 'angry' }, mia: { text: 'But that’s… That’s BRIBERY!', face: 'angry', clip: 'bust' }, kalle: { text: 'Enoch. One landlord to another: tell me it’s not true.', face: 'sad' } }, { to: 'enno' }),
        { who: 'enno', text: 'Roof leaks. Money’s in the drawer. For now.', face: 'sad', clip: 'rub', shot: 'close' },
        {
          ask: [
            { text: 'Keep it for your roof. We’ll still play fair.', flag: 'dach', then: [{ who: 'enno', text: 'For my roof.', face: 'shocked' }, { who: 'enno', text: 'Nobody’s ever said that in here. Right, we play. No envelope and no funny business.', face: 'relief' }] },
            { text: 'Take the money and bet it on us.', flag: 'spiess', then: [{ who: 'enno', text: 'The firm’s money. On you.', face: 'squint' }, { who: 'enno', text: 'You should’ve been a pirate.', face: 'grin' }] },
            { text: 'You’d have sold us out?', flag: 'feind', then: [{ who: 'enno', text: 'If I’d kept my mouth shut, you’d be none the wiser.', face: 'angry' }, { who: 'enno', text: 'Fine. We’ll settle it at the board. You’ll get nowt for free from me now.', face: 'focus' }] }
          ]
        },
        { who: 'joerg', text: 'Uh oh. I’ll just shuffle over this way.', face: 'nervous', clip: 'shake' }
      ]
    };
  },

  topf: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    const isFoe = flags.has('feind');
    return {
      site: 'hafen',
      self: SELF,
      cast: [ENNO, JOERG, { who: pal, x: -0.68, z: 3.3 }],
      wide: WIDE,
      beats: () => [
        ...only(
          isFoe,
          { who: 'enno', text: 'Lost. And you were right and all.', face: 'sad', shot: 'two' },
          { who: 'enno', text: 'Letter’s going back. I’ll patch my own roof. Always have.', face: 'neutral' }
        ),
        ...only(
          !isFoe,
          { who: 'enno', text: 'Good sailing.', face: 'smile', shot: 'two' },
          { who: 'enno', text: flags.has('spiess') ? 'The firm just bet on you and won. I’ll send them a postcard.' : 'Sent that five hundred back. Without a stamp.', face: 'grin' }
        ),
        { who: null, text: 'Two thousand one hundred and sixty coins. Plus notes, buttons and half a fish butty.', shot: 'wide', sound: 'coin', react: { [pal]: 'cheer', joerg: 'grin', self: 'cheer' } },
        says(pal, { heinz: 'That fish butty counts as extra.', mia: 'TWO THOUSAND! I’ll carry it! No, you carry it. I’ll lose it!', kalle: 'I didn’t take that much in the whole of October.' }, { face: 'cheer' }),
        ...echo(flags, {
          offen: { who: 'enno', text: 'You said straight off what you were after. That’s why I showed you that letter.', face: 'neutral', shot: 'close' },
          forsch: { who: 'enno', text: 'You came to win, and you won. Most folk only manage the first bit.', face: 'squint', shot: 'close' },
          moin: { who: 'enno', text: 'And take some tea with you. Anyone who can say ‘Now then’ pays nowt for it here.', face: 'smile', shot: 'close', react: { joerg: 'shocked' } }
        }),
        { who: 'enno', text: 'Summat else on that envelope. ‘Beer tent, table nine.’ One of the firm’s sat there.', face: 'focus', shot: 'close' },
        { who: 'joerg', text: 'The beer tent? Violet Velvet’s on there. She smiled at me once. Well, in my direction.', face: 'smile' },
        ...only(isFoe, { who: 'enno', text: 'One more thing. You wouldn’t be bought, and you took nowt on trust. I’ll remember that.', face: 'neutral' }),
        ...only(
          !isFoe,
          { who: 'enno', text: 'If you like, I’ll stand in your corner from now on. I don’t say much. It helps, mind.', face: 'smile' },
          {
            ask: [
              { text: 'Enoch, come ashore with us.', corner: 'enno', then: [{ who: 'enno', text: 'Aye.', face: 'smile' }, says(pal, { heinz: 'Then I’ll finally have time for my pint.', mia: 'Then I’ll be the fan club! I’m louder anyway!', kalle: 'Good. Someone’s got to pull the pints.' }, { face: 'smile' })] },
              { text: `${NAMES[pal]}’s got it covered.`, corner: pal, then: [says(pal, { heinz: 'I only stood there. Stood there well, mind.', mia: 'DID YOU HEAR THAT? I’ve got it COVERED!', kalle: 'Now my eyes are going. It’s the sea air.' }, { face: 'relief' }), { who: 'enno', text: 'Understood. You know where the tea is.', face: 'smile' }] }
            ]
          }
        ),
        { who: null, text: 'Out on the water, a cargo ship hoots. Enoch hoots back.', shot: 'wide', sound: 'horn', react: { enno: 'wink', [pal]: 'smile', joerg: 'smile', self: 'smile' } }
      ]
    };
  }
};
