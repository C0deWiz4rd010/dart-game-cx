import { STOOL_Y } from '../../../game/bar/guests';
import type { Mark, SceneBook } from '../../../game/tale/script';

// Kapitel 1: Letzte Runde. Kalle soll den Pfeil räumen, und die Stammgäste legen zusammen.

const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const SELF = { x: 0.45, z: 3.62, heading: 0.1 };
const WIDE = { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } };

export const scenes: SceneBook = {
  brief: {
    site: 'kneipe',
    self: SELF,
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.5, z: 4.15 }],
    wide: WIDE,
    beats: (flags) => [
      { who: null, text: 'The Lucky Arrow, nearly closing time. Charlie has been polishing the same glass for ten minutes.', shot: 'wide', react: { kalle: 'sad', heinz: 'neutral', mia: 'neutral' } },
      ...(flags.has('benannt')
        ? []
        : [
            { who: 'kalle' as const, text: 'Oh, you’re still here too. What’s your name, anyway? Then you can have your own beer mat.', face: 'smile' as const, shot: 'close' as const },
            {
              name: true,
              ask: [
                { text: 'I’m {name}.', then: [{ who: 'kalle' as const, text: '{name}. There, it’s written down. And woe betide anyone who parks their pint on it.', face: 'wink' as const }] },
                { text: '‘You’ will do.', then: [{ who: 'kalle' as const, text: 'Suits me. I’ll write ‘You’ on it. Even I can remember that.', face: 'smile' as const }] }
              ]
            }
          ]),
      { who: 'mia', text: 'Charlie? That glass is clean. It was clean the day before yesterday.', face: 'squint', to: 'kalle', shot: 'close' },
      { who: 'kalle', text: 'Hm? Oh. Sit down a minute, all of you. There’s been a letter.', face: 'sad', clip: 'lean' },
      { who: 'heinz', text: 'We are sitting down, son. Well, I am.', face: 'smile', to: 'kalle' },
      { who: 'kalle', text: 'The building’s got a new owner. ‘Silver and Partners’. They’re turning the Arrow into a lounge.', show: 'brief', face: 'sad' },
      { who: 'mia', text: 'A WHAT?', face: 'shocked', clip: 'bust', to: 'kalle', react: { heinz: 'shocked', self: 'shocked' } },
      { who: 'kalle', text: 'With lounge music. And pickle water. The dartboard’s going.', face: 'smug', react: { heinz: 'angry' } },
      { who: 'heinz', text: 'I met my wife at that dartboard. She won.', face: 'sad', to: 'kalle', shot: 'close' },
      { who: 'kalle', text: 'Ten thousand coins by New Year’s Eve and the building’s ours. If not, it’s last orders here. For good.', face: 'neutral', shot: 'two' },
      {
        ask: [
          { text: 'Then we play for every last coin.', flag: 'kampf', then: [{ who: 'mia', text: 'YES! That’s the spirit! Where do I throw?', face: 'grin', clip: 'good' }] },
          { text: 'Ten thousand. Let’s do the sums.', flag: 'rechnen', then: [{ who: 'kalle', text: 'Done them. That’s four thousand pints. Even Hugh couldn’t manage that.', face: 'smug' }] },
          { text: 'Pickle water?!', flag: 'gurke', then: [{ who: 'kalle', text: 'With a little sprig of mint. Nine coins.', face: 'sad' }, { who: 'heinz', text: 'Monsters.', face: 'angry', to: 'kalle' }] }
        ]
      },
      { who: 'heinz', text: 'The Arrow used to play for money. Down the harbour, in the beer tent, even at the Town Hall once.', face: 'smile' },
      { who: 'mia', text: 'Then we do it again! One throws for everyone!', face: 'cheer', clip: 'clap', to: 'heinz' },
      { who: 'heinz', text: 'Not just any one. Whoever throws for the Arrow has to get past me first.', face: 'focus' },
      { who: 'kalle', text: 'With the house darts, mind. That’s tradition. They’ve been under the bar since 1974.', face: 'wink', react: { heinz: 'smile', mia: 'grin' } },
      { who: 'heinz', text: 'Don’t fret. No rush. But I shan’t be missing on purpose.', face: 'wink', shot: 'close' }
    ]
  },

  glas: {
    site: 'kneipe',
    self: SELF,
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.5, z: 4.15 }, { who: 'bruno', x: 1.95, z: 3.05 }],
    wide: WIDE,
    beats: (flags) => [
      { who: 'heinz', text: 'Forty years, and nobody’s thrashed me that nicely. You’re our Arrow.', face: 'smile', clip: 'sitToast', shot: 'two' },
      { who: 'bruno', text: 'HA! Have I missed something? Why’s everyone looking so solemn?', face: 'grin', clip: 'wave' },
      { who: 'mia', text: 'Charlie’s losing the Arrow. We need ten thousand coins.', face: 'sad', to: 'bruno' },
      { who: 'bruno', text: 'Ten… thousand. Right. I’ve got twelve on me.', face: 'nervous', to: 'mia', react: { kalle: 'smile' } },
      { who: 'kalle', text: 'No, you lot. I can’t take money off you.', face: 'sad' },
      { who: 'heinz', text: 'You’ve been taking money off us for twenty-eight years. Put the egg jar on the bar.', face: 'smug', to: 'kalle', shot: 'close' },
      ...(flags.has('gurke') ? [{ who: 'kalle' as const, text: 'Pickled eggs against pickle water. Now that’s got class.', face: 'grin' as const }] : []),
      { who: null, text: 'Clink. Harry empties his wallet. Barney empties his pockets, one screw included.', shot: 'wide', sound: 'coin', react: { kalle: 'relief', mia: 'cheer', bruno: 'grin', heinz: 'smile' } },
      { who: 'mia', text: 'A whole month of my tips. I didn’t want new shoes anyway. Hardly.', face: 'wink', to: 'kalle' },
      { who: 'kalle', text: 'You’re barmy. The whole lot of you.', face: 'relief', clip: 'rub' },
      { who: 'bruno', text: 'And I’ll hang that board straight for you! It’s as bent as a HORSESHOE!', face: 'grin', clip: 'flex', to: 'kalle', shot: 'two' },
      { who: 'heinz', text: 'Hands off that board!', face: 'angry', to: 'bruno', shot: 'close', react: { bruno: 'shocked', mia: 'shocked', kalle: 'nervous' } },
      { who: 'kalle', text: 'Don’t ask. He’s been like this since I took the place on. The board hangs crooked, and crooked it stays.', face: 'squint', to: 'bruno' },
      { who: 'bruno', text: 'What about our Arrow? Putting something in? It’s lucky! My mum says!', face: 'smile' }
    ]
  },

  dunkel: {
    site: 'kneipe',
    self: { x: 0.3, z: 3.4, heading: 0.2 },
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.3, z: 3.9 }],
    wide: WIDE,
    beats: () => [
      { who: 'kalle', text: 'That jar looks well there. Tonight we’ve even got people who only pop in to use the phone…', face: 'smile', shot: 'two' },
      { who: null, text: 'Clunk.', shot: 'wide', dark: true, sound: 'fuse', react: { kalle: 'shocked', mia: 'shocked', heinz: 'blink', self: 'shocked' } },
      { who: 'heinz', text: 'Did I nod off?', face: 'blink', to: 'kalle', shot: 'close' },
      { who: 'kalle', text: 'Power’s gone. The whole building. ‘Maintenance work’, the letter said. Very small, at the bottom.', face: 'angry' },
      { who: 'mia', text: 'They’re trying to drive us out! With DARKNESS!', face: 'angry', to: 'kalle' },
      { who: 'heinz', text: 'Candles. Left of the beer mats. We had no power for three days in 1978. Best three days ever.', face: 'smile', to: 'kalle' },
      { who: null, text: 'One candle after another flickers into life. Suddenly it’s ever so cosy.', shot: 'wide', react: { kalle: 'smile', mia: 'smile', heinz: 'smile', self: 'smile' } },
      { who: 'mia', text: 'Hang on. Candlelight. Dartboard. Full house. Are you thinking what I’m thinking?', face: 'squint', shot: 'close' },
      {
        ask: [
          { text: 'Candlelit darts night!', flag: 'kerzen', then: [{ who: 'mia', text: 'CANDLELIT DARTS! You and me! Five coins on the door!', face: 'cheer', clip: 'good' }] },
          { text: 'A romantic dinner?', flag: 'romantik', then: [{ who: 'mia', text: 'What? No! Darts! You daft thing!', face: 'shocked' }, { who: 'heinz', text: 'That’s how it started with me.', face: 'wink', to: 'kalle' }] },
          { text: 'That we can’t see a thing?', flag: 'blind', then: [{ who: 'mia', text: 'Exactly! That’s the beauty of it! People will pay for that!', face: 'grin' }] }
        ]
      },
      { who: 'kalle', text: 'First one to set my curtains alight pays for them.', face: 'smug', react: { mia: 'grin' } }
    ]
  },

  aufbruch: {
    site: 'kneipe',
    self: SELF,
    cast: [KALLE, HEINZ, { who: 'mia', x: 1.5, z: 4.15 }],
    wide: WIDE,
    dark: true,
    beats: (flags) => [
      { who: 'mia', text: 'Beaten by candlelight. I’m not telling people that. I’ll say it was a dragon.', face: 'smug', shot: 'two' },
      { who: null, text: 'The lights come back on. The whole pub claps, though nobody’s quite sure what for.', shot: 'wide', dark: false, sound: 'applause', react: { kalle: 'cheer', mia: 'cheer', heinz: 'smile' } },
      { who: 'kalle', text: 'Six hundred and forty coins! In one night! In a power cut!', face: 'cheer', clip: 'clap' },
      { who: 'heinz', text: flags.has('rechnen') ? 'Only three thousand seven hundred and forty-four pints to go. We do sums in here now.' : 'Only nine thousand and a bit to go.', face: 'neutral', to: 'kalle' },
      { who: 'kalle', text: 'Thanks, Harry.', face: 'squint', to: 'heinz', shot: 'two' },
      { who: 'heinz', text: 'Down at the Salty Ghost by the harbour they play for real money. Enoch Tide runs it. Hard as old rope.', face: 'focus' },
      { who: 'mia', text: 'The harbour! I’ve never played away! Can I come? Please, please, please?', face: 'cheer' },
      { who: 'heinz', text: 'You stand at the oche alone. But you can have someone in your corner to steady you when your hand wobbles.', face: 'smile' },
      {
        ask: [
          { text: 'Harry. Never loses his cool.', corner: 'heinz', then: [{ who: 'heinz', text: 'I’ll pack the flask, then.', face: 'smile' }, { who: 'mia', text: 'Pff. I’m still coming. As the fan club.', face: 'smug' }] },
          { text: 'Mia. She gets me going.', corner: 'mia', then: [{ who: 'mia', text: 'YESSS! You won’t regret it! Your ears might!', face: 'cheer', clip: 'good' }, { who: 'heinz', text: 'Good choice. I’ll mind the egg jar meanwhile.', face: 'smile' }] },
          { text: 'Charlie. It’s his pub.', corner: 'kalle', then: [{ who: 'kalle', text: 'Me? I’ve not been out in eleven years. Right. I’ll get my coat.', face: 'relief' }] }
        ]
      },
      { who: 'kalle', text: 'Well then. To the Arrow. And may that not have been last orders.', face: 'smile', clip: 'toast', shot: 'wide', react: { heinz: 'smile', mia: 'smile', self: 'smile' } }
    ]
  }
};
