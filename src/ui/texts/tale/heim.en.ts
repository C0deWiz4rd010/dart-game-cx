import type { Say, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, only, palOf, says } from './pals';

// Kapitel 4: Heimspiel. Das Kontor bezahlt die Stadthalle, und Rex muss sich entscheiden.

const PALS = ['heinz', 'mia', 'kalle', 'enno', 'violetta'] as const;
const SELF = { x: -0.2, z: 2.05, heading: 0 };
const WIDE = { eye: { x: -1.15, y: 1.75, z: 0.42 }, target: { x: 0.1, y: 1.28, z: 3 } };
const TORN: Say = { who: null, text: 'Rex rips the contract in two. It sparkles a bit.', shot: 'wide', react: { rex: 'relief', ronny: 'shocked', self: 'cheer' } };

export const scenes: SceneBook = {
  banner: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'halle',
      self: SELF,
      cast: [{ who: pal, x: -1.05, z: 2.8 }, { who: 'ronny', x: 0.15, z: 3.15 }, { who: 'rex', x: 1, z: 2.65 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'The Town Hall. Banners everywhere: ‘Brought to you by Silver and Partners’. Rex is staring at the floor.', shot: 'wide', react: { rex: 'sad', [pal]: 'neutral', ronny: 'grin' } },
        says(pal, {
          heinz: { text: 'In 1980 you could win a ham in here. A whole one.', face: 'smile' },
          mia: { text: 'You could fit the Arrow in here TEN TIMES!', face: 'cheer' },
          kalle: { text: 'All them chairs. Who mops up in here of a night?', face: 'nervous' },
          enno: { text: 'Big harbour. No water.', face: 'squint' },
          violetta: { text: 'Can you smell that? Stage dust. My favourite perfume.', face: 'smile' }
        }),
        ...echo(flags, {
          niemals: { who: null, text: 'In row three, someone is holding up a sign: ‘PICKLE WATER? NEVER!’ That was quick.', shot: 'wide', react: { self: 'grin' } },
          slogan: { who: null, text: 'Pip is selling ‘Save the Arrow’ mugs at the door. The first crate has already gone.', show: 'tasse', react: { self: 'grin' } },
          senf: { who: null, text: 'There’s a poster of your face by the ticket desk. With the mustard still on your chin.', shot: 'wide', react: { self: 'shocked' } }
        }),
        { who: 'ronny', text: 'Rex isn’t talking to anyone today. Not even me. Not even the mirror!', face: 'nervous', shot: 'two' },
        { who: 'ronny', text: 'But I’m doing autographs! Ronnie, the next Rex. Where do you want it?', face: 'grin', clip: 'flex' },
        {
          ask: [
            { text: 'On my shirt, go on.', flag: 'hemd', then: [{ who: 'ronny', text: 'Really? Nobody’s ever wanted one. Has… has anyone got a pen?', face: 'shocked' }] },
            { text: 'The next what?', flag: 'wer', then: [{ who: 'ronny', text: 'The next Rex! It even says so on my mug!', face: 'nervous' }] },
            { text: 'What’s up with Rex?', flag: 'sorge', then: [{ who: 'rex', text: 'Nothing. All fine. Sparkling.', face: 'sad', shot: 'close' }] }
          ]
        },
        { who: null, text: 'You open your dart case. It’s empty. There’s nothing in it but a receipt.', show: 'quittung', shot: 'wide', react: { self: 'shocked', [pal]: 'shocked', ronny: 'shocked', rex: 'nervous' } },
        says(pal, {
          heinz: '‘Held for inspection. Silver and Partners.’ Have they no shame at all?',
          mia: '‘Held for inspection’? They’ve NICKED your darts! And left a RECEIPT!',
          kalle: '‘Held for inspection.’ I wouldn’t have tried that one on the taxman.',
          enno: '‘Held for inspection.’ Pirates. With no style.',
          violetta: '‘Held for inspection’? One does not steal another’s props! Ever!'
        }, { face: 'angry', shot: 'close' }),
        { who: 'rex', text: 'Use mine. Don’t ask. And don’t tell anyone.', face: 'nervous', shot: 'two', react: { ronny: 'shocked', [pal]: 'shocked' } },
        { who: 'ronny', text: 'Rex? YOUR darts? Even I’m not allowed to touch those!', face: 'shocked', to: 'rex' },
        { who: 'rex', text: 'Ronnie. You saw nothing.', face: 'squint', to: 'ronny' },
        { who: 'ronny', text: 'Right, then… warm-up match! Me first, then Rex. It says so on the poster!', face: 'focus' }
      ]
    };
  },

  vertrag: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'halle',
      self: SELF,
      cast: [{ who: pal, x: -1.05, z: 2.8 }, { who: 'ronny', x: 1, z: 2.6 }, { who: 'rex', x: 0.15, z: 3.15 }],
      wide: WIDE,
      beats: () => [
        { who: 'rex', text: 'Nicely thrown. So it’s not the darts’ fault when I lose.', face: 'smile', shot: 'two' },
        { who: 'rex', text: 'The firm’s promised me Crown Palace. A place in the draw, spotlights, the lot.', face: 'sad', shot: 'close' },
        { who: 'rex', text: 'But I have to beat you today. And never set foot in the Arrow again. It’s in Clause 14.', face: 'sad', react: { [pal]: 'shocked', ronny: 'shocked' } },
        ...echo(flags, {
          gelesen: { who: 'rex', text: 'I hear you read the small print. I only read as far as my own name.', face: 'nervous' },
          standhaft: { who: 'rex', text: 'I hear you just said no. I can only manage that in front of the mirror.', face: 'nervous' },
          schwach: { who: 'rex', text: 'I hear you nearly signed one yourself. So you know how these things happen.', face: 'nervous' }
        }),
        says(pal, {
          heinz: { text: 'Lad, you learnt to walk in our pub. In between the stools.', face: 'sad' },
          mia: { text: 'But you STARTED at ours!', face: 'sad' },
          kalle: { text: 'Your photo’s still up over the till. The one with the braces.', face: 'sad' },
          enno: { text: 'Bad course, Rex.', face: 'neutral' },
          violetta: { text: 'Clause 14. My dear, I know it well. By heart.', face: 'sad' }
        }, { to: 'rex' }),
        { who: 'rex', text: 'I know! Do you think I’m getting any sleep?', face: 'angry', clip: 'rub', to: pal },
        {
          ask: [
            { text: 'Rip it up. You’re one of us.', flag: 'rexfreund', then: [{ who: 'rex', text: 'Say that again.', face: 'shocked' }, { who: 'self', text: 'You’re one of us, Rex.', face: 'smile' }, TORN] },
            { text: 'Take the place. You’ve earned it.', flag: 'rexfreund', then: [{ who: 'rex', text: 'You… really mean that?', face: 'shocked' }, { who: 'rex', text: 'Know what? I’ll get to that Palace without signing anything.', face: 'grin' }, TORN] },
            { text: 'So you can be bought?', flag: 'rexfeind', then: [{ who: 'rex', text: 'You’ll take that back. At the board.', face: 'angry', clip: 'bust' }, { who: 'ronny', text: 'Oh. Oh no. Now he’s going to throw REALLY well.', face: 'nervous', to: 'rex' }] }
          ]
        },
        { who: 'rex', text: 'And you’ll get nothing for free. These people paid to get in!', face: 'grin', clip: 'flex', shot: 'two' }
      ]
    };
  },

  heimsieg: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    const isFoe = flags.has('rexfeind');
    return {
      site: 'halle',
      self: SELF,
      cast: [{ who: pal, x: -1.05, z: 2.8 }, { who: 'ronny', x: 1, z: 2.6 }, { who: 'rex', x: 0.15, z: 3.15 }],
      wide: WIDE,
      beats: () => [
        { who: null, text: 'The hall goes wild. Somewhere, a banner comes crashing down from the ceiling.', shot: 'wide', sound: 'applause', react: { [pal]: 'cheer', ronny: 'shocked', self: 'cheer' } },
        isFoe
          ? { who: 'rex', text: 'Fair result. And what you said before… you had a point. I’ve binned the contract.', face: 'sad', shot: 'two' }
          : { who: 'rex', text: 'Beaten! In MY hall! In front of MY fans! That was brilliant!', face: 'cheer', clip: 'clap', shot: 'two' },
        ...(flags.has('hemd')
          ? [{ who: 'ronny' as const, text: 'I’ve got a pen now! Three, even! Where’s that shirt of yours got to?', face: 'cheer' as const, clip: 'wave' as const }]
          : flags.has('wer')
            ? [{ who: 'ronny' as const, text: 'Forget the next Rex. I’m the first Ronnie now! The mug’s already on order.', face: 'cheer' as const }]
            : [{ who: 'ronny' as const, text: 'I’m a fan of both of you now. I’m going to need a bigger mug.', face: 'relief' as const }]),
        ...echo(flags, { sorge: { who: 'rex', text: 'You were the only one who asked what was up with me today. I won’t forget that.', face: 'smile', shot: 'close' } }),
        { who: null, text: 'Fifteen hundred coins in prize money, handed over on a cheque that’s far too big.', show: 'scheck', shot: 'wide', sound: 'coin', react: { [pal]: 'cheer', ronny: 'grin', rex: 'smile' } },
        says(pal, { heinz: 'Will that go in the egg jar? We’ll have to fold it.', mia: 'Can I CARRY the cheque? Can I SURF on it?', kalle: 'I’ll hang that in the window. As a curtain.', enno: 'Good sail, that.', violetta: 'At last, a prop my size.' }, { face: 'smile' }),
        { who: 'rex', text: 'My place at the Palace is going spare. The qualifier’s on Friday. You’re going.', face: 'focus', shot: 'close' },
        { who: 'rex', text: 'And first you’re going to see Dr Frost. People have forgotten their own names at that Palace.', face: 'neutral' },
        ...only(
          !isFoe,
          { who: 'rex', text: 'And if you happen to need someone who knows his way round a big stage…', face: 'wink' },
          {
            ask: [
              { text: 'Rex, get in my corner.', corner: 'rex', then: [{ who: 'rex', text: 'The corner? Me? No spotlight? … All right. For you.', face: 'grin' }, says(pal, { heinz: 'I’ll have the seat with the back on it, then.', mia: 'Then I’ll do the Mexican wave! All on my own!', kalle: 'I can’t watch when it’s close anyway.', enno: 'Aye. Suits.', violetta: 'The stage is yours, my dear. Today.' }, { face: 'smile' })] },
              { text: `${NAMES[pal]} stays in my corner.`, corner: pal, then: [says(pal, { heinz: 'I’ve already bought myself a seat cushion.', mia: 'YES! Rex can sit next to me!', kalle: 'At the Palace. Me. I’ll have to iron my jacket.', enno: 'Aye.', violetta: 'The Palace! I shall bring three hats.' }, { face: 'cheer' }), { who: 'rex', text: 'Suits me. They can see me better in the stands anyway.', face: 'smug' }] }
            ]
          }
        ),
        { who: null, text: 'On your way out, there’s your dart case again. Inspected and passed.', shot: 'wide', react: { self: 'squint' } }
      ]
    };
  }
};
