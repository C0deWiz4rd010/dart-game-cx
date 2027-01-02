import type { FigureId } from '../../../game/characters/figures';
import { STOOL_Y } from '../../../game/bar/guests';
import type { Answer, Mark, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, only, palOf, says } from './pals';

// Kapitel 6: Krone. Heinz erzählt, was damals war, und am Ende gibt es zwei Wege nach Hause.

const PALS = ['heinz', 'mia', 'kalle', 'enno', 'violetta', 'rex', 'selma'] as const;
const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const MIA: Mark = { who: 'mia', x: 1.5, z: 4.15 };
const PUB = { self: { x: 0.45, z: 3.62, heading: 0.1 }, wide: { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } } };

/** Wer vor dem Finale noch für die Ecke zur Wahl steht. */
const choices = (corner: FigureId | undefined, flags: ReadonlySet<string>): readonly Answer[] => {
  const pal = palOf(corner, PALS);
  const other = pal === 'heinz' ? 'mia' : 'heinz';
  const pro = flags.has('rexfreund') ? 'rex' : 'selma';
  return [
    { text: `${NAMES[pal]}. Same as ever.`, corner: pal, then: [says(pal, { heinz: 'To the very last dart, lad. Or lass. Or Arrow.', mia: 'I’M READY! I skipped breakfast ON PURPOSE!', kalle: 'I’ll shut up shop tomorrow. First time since 1998.', enno: 'Aye. I’ll be there.', violetta: 'The final! I shall wear gold.', rex: 'The final. My favourite bit.', selma: 'I’ve brought glucose tablets. Exactly nine.' }, { face: 'smile', shot: 'wide' })].filter(({ who }) => ['heinz', 'mia', 'kalle'].includes(who as string)) },
    ...(other === 'heinz'
      ? [{ text: 'Harry. You’ve things to say to him.', corner: other, then: [{ who: 'heinz', text: 'Aye. I have. Only took me thirty-two years.', face: 'relief' }] } as const]
      : [{ text: 'Mia. I need someone loud tomorrow.', corner: other, then: [{ who: 'mia', text: 'I CAN DO LOUD!', face: 'cheer', clip: 'good' }, { who: 'heinz', text: 'I’m coming anyway. I’ve something to say to Victor.', face: 'smile' }] } as const]),
    ...(pal === pro ? [] : [{ text: pro === 'rex' ? 'Rex. He knows the big stage.' : 'Dr Frost. Cool as ice.', corner: pro, then: [{ who: 'kalle', text: pro === 'rex' ? 'Rex? All that glitter. It’ll dazzle Crown. Good thinking.' : 'The doctor? Then nothing can go wrong. Mathematically.', face: 'grin' }] } as const])
  ];
};

export const scenes: SceneBook = {
  beichte: ({ corner, flags }) => ({
    site: 'kneipe',
    ...PUB,
    cast: [KALLE, HEINZ, MIA],
    beats: () => [
      { who: null, text: 'The night before the final. Everyone’s here, and nobody’s ordering. That’s a first.', shot: 'wide', react: { heinz: 'sad', mia: 'neutral', kalle: 'nervous' } },
      ...echo(flags, {
        dach: { who: 'kalle', text: 'A card from the harbour. ‘Roof’s sound. Not a drop. Good luck. Enoch.’ He’s not half gushing.', face: 'smile' },
        spiess: { who: 'kalle', text: 'A card from the harbour. ‘Firm’s given up betting. Good luck. Enoch.’ He’s not half gushing.', face: 'smile' },
        feind: { who: 'kalle', text: 'A card from the harbour. ‘Patched roof myself. Thumb’s blue. Good luck. Enoch.’ That’s him saying sorry.', face: 'smile' }
      }),
      { who: 'heinz', text: '1994. There was a lad at that board. Twelve years old, every night, always on his own.', face: 'sad', shot: 'close' },
      { who: 'heinz', text: 'One day he came running. ‘A nine-darter!’ he shouted. The perfect leg! Only nobody had seen it.', face: 'sad', show: 'jugendfoto' },
      { who: 'mia', text: 'And? Was it true?', face: 'shocked', to: 'heinz' },
      { who: 'heinz', text: 'I laughed. ‘Fibbers belong in bed,’ I said. Then I put him out the door.', face: 'sad', to: 'mia', shot: 'two' },
      { who: 'kalle', text: 'Little Victor. That was VICTOR CROWN?', face: 'shocked', to: 'heinz' },
      { who: 'heinz', text: 'Next morning I saw the holes. Nine of them. Right where they ought to be.', show: 'loecher', face: 'sad', clip: 'rub', shot: 'close' },
      { who: 'kalle', text: 'That’s why I was never allowed to change the board.', face: 'sad', to: 'heinz' },
      {
        ask: [
          { text: 'He told the truth and no one believed him.', flag: 'mitgefuehl', then: [{ who: 'heinz', text: 'I’ve thought about that for thirty-two years. Mostly at night.', face: 'sad' }] },
          { text: 'I’m sorry. But the board stays here.', flag: 'hart', then: [{ who: 'mia', text: 'YES! Both! Both of those are true!', face: 'focus', clip: 'good' }] }
        ]
      },
      { who: 'kalle', text: 'Tomorrow, then. Who’s standing in your corner?', face: 'focus', shot: 'two' },
      { ask: choices(corner, flags) },
      ...echo(flags, {
        kerzen: { who: 'mia', text: 'And if it all goes wrong, we’ll just do candlelit darts EVERY night!', face: 'cheer', clip: 'good' },
        romantik: { who: 'mia', text: 'And after, you get your romantic dinner! With pork pies! And with EVERYONE!', face: 'grin' },
        blind: { who: 'mia', text: 'You hit it in the DARK! The Palace has got LIGHTS! It’ll be a doddle!', face: 'cheer' }
      }),
      ...echo(flags, { lutscher: { who: null, text: 'There’s a lolly wedged in your dart case. Cherry. A note on the stick: ‘Not until after. Dr F.’', show: 'lutscher' } }),
      { who: 'kalle', text: 'To the Arrow. However it turns out.', face: 'smile', clip: 'toast', shot: 'wide', react: { heinz: 'smile', mia: 'smile', self: 'smile' } },
      { who: 'mia', text: 'I care VERY much how it turns out!', face: 'squint', to: 'kalle', shot: 'close' }
    ]
  }),

  neundarter: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    const cast: Mark[] = [{ who: pal, x: -0.95, z: 2.75 }, { who: 'buchhalter', x: 0.98, z: 2.6 }, { who: 'kron', x: 0.3, z: 3.35 }];
    // Heinz ist auf jeden Fall dabei, er hat noch etwas zu sagen.
    if (pal !== 'heinz') cast.push({ who: 'heinz', x: -0.5, z: 3.35 });
    return {
      site: 'palast',
      self: { x: 0, z: 2.1, heading: 0 },
      cast,
      wide: { eye: { x: -1.05, y: 1.72, z: 0.42 }, target: { x: 0.15, y: 1.3, z: 3.2 } },
      beats: () => [
        { who: null, text: 'The last dart lands. For one second there’s silence. Then the whole Palace shakes.', shot: 'wide', sound: 'applause', react: { [pal]: 'cheer', heinz: 'cheer', self: 'cheer', buchhalter: 'relief', kron: 'shocked' } },
        { who: 'kron', text: 'Interesting.', face: 'neutral', shot: 'close' },
        { who: 'kron', text: 'I was afraid of losing. For the first time in years. I’d forgotten how good that feels.', face: 'relief' },
        ...echo(flags, {
          warum: { who: 'kron', text: 'You asked me what I wanted with your board. Nobody else ever asks me anything.', face: 'sad' },
          trotz: { who: 'kron', text: '‘You’re not getting the Arrow.’ Nobody’s spoken to me like that in a long while. I wrote it down.', face: 'smile' },
          marketing: { who: 'kron', text: 'I’ve sacked the marketing department, by the way. I’m back on tap water.', face: 'smug' }
        }),
        { who: 'buchhalter', text: 'Shortfall: settled. The building is yours. I checked it three times, because it was so beautiful.', face: 'smile', shot: 'two' },
        { who: 'heinz', text: 'Victor.', face: 'sad', to: 'kron', shot: 'close', react: { kron: 'squint' } },
        { who: 'heinz', text: 'I saw the holes. All nine. I should have believed you.', face: 'sad', to: 'kron', shot: 'two' },
        { who: 'kron', text: 'I’ve waited thirty-two years to hear that.', face: 'sad', to: 'heinz', shot: 'close' },
        ...echo(flags, {
          mitgefuehl: { who: 'heinz', text: '‘He told the truth and no one believed him.’ Someone said that to me yesterday. So I knew I had to be here.', face: 'relief', to: 'kron' },
          hart: [
            { who: 'heinz', text: 'I’m sorry, Victor. But the board still stays with us.', face: 'focus', to: 'kron' },
            { who: 'kron', text: 'I wouldn’t have believed anything else from you.', face: 'smile', to: 'heinz' }
          ]
        }),
        {
          ask: [
            {
              text: 'Come to the Arrow. The board’s still up.',
              flag: 'versoehnt',
              then: [
                { who: 'kron', text: 'Do they serve… pickle water?', face: 'nervous' },
                { who: 'heinz', text: 'No.', face: 'neutral', to: 'kron' },
                { who: 'kron', text: 'Good.', face: 'smile', to: 'heinz', shot: 'two' }
              ]
            },
            {
              text: 'The Arrow’s ours. All the best, Mr Crown.',
              flag: 'abschied',
              then: [
                { who: 'kron', text: 'Fair.', face: 'neutral' },
                { who: null, text: 'He takes the silver seal from his lapel and places it in your hand.', shot: 'two', react: { self: 'shocked' } },
                { who: 'kron', text: 'Hang it on your wall. You’ve earned it.', face: 'smile' }
              ]
            }
          ]
        },
        { who: null, text: 'Time to head home.', shot: 'wide', react: { [pal]: 'smile', heinz: 'smile', self: 'smile', buchhalter: 'smile', kron: 'smile' } }
      ]
    };
  },

  zuhause: ({ flags }) => {
    const isPeace = flags.has('versoehnt');
    const guest = isPeace ? 'kron' : 'violetta';
    return {
      site: 'kneipe',
      ...PUB,
      isSaved: true,
      cast: [KALLE, HEINZ, MIA, { who: guest, x: 1.95, z: 3.05 }],
      beats: () => [
        { who: null, text: 'The Lucky Arrow. Fuller than it’s ever been. Charlie is crying into his tea towel.', shot: 'wide', sound: 'applause', react: { kalle: 'relief', mia: 'cheer', heinz: 'smile', [guest]: isPeace ? 'nervous' : 'cheer' } },
        { who: 'kalle', text: 'Ten thousand coins! The building’s ours! ALL OF OURS!', face: 'cheer', clip: 'clap', shot: 'two', react: { mia: 'cheer', heinz: 'cheer', self: 'cheer' } },
        { who: 'mia', text: 'I own a PUB! Well, a bit of one! Bagsy the bit with the jukebox!', face: 'cheer', clip: 'good' },
        { who: 'kalle', text: 'The deeds are up already. Everyone’s name’s on them. Yours right at the top.', face: 'smile' },
        ...only(
          isPeace,
          { who: 'kron', text: 'That board’s crooked.', face: 'squint', to: 'heinz', shot: 'close' },
          { who: 'heinz', text: 'It was crooked in 1994.', face: 'smug', to: 'kron' },
          { who: 'kron', text: 'I know. Nine darts. Even so.', face: 'grin', to: 'heinz', shot: 'close' },
          { who: 'heinz', text: 'Sit yourself down, Victor. First one’s on me. Call it the interest.', face: 'wink', clip: 'sitToast', to: 'kron', shot: 'two' }
        ),
        ...only(
          !isPeace,
          { who: 'violetta', text: 'A pub, saved by a bunch of amateurs! It beats anything in the theatre.', face: 'cheer', clip: 'clap', shot: 'close' },
          { who: 'heinz', text: 'And the firm’s seal can hang right next to the deeds. With a dart through the middle.', face: 'grin', to: 'violetta', shot: 'two' }
        ),
        { who: 'kalle', text: 'And this is for you. Turned from the old beer tap. There’s only one set like it in the world.', face: 'smile', shot: 'close' },
        { who: 'heinz', text: 'Go on, say something! A speech! But a short one.', face: 'grin', shot: 'two' },
        {
          ask: [
            { text: 'Last orders!', flag: 'rede', then: [{ who: null, text: 'Everyone, all at once: ‘NEVER!’', shot: 'wide', react: { kalle: 'cheer', mia: 'cheer', heinz: 'cheer', [guest]: 'cheer', self: 'grin' } }] },
            { text: 'To the Arrow. And to you lot.', flag: 'toast', then: [{ who: 'mia', text: 'TO US! And to the EGG JAR!', face: 'cheer', clip: 'good' }] }
          ]
        },
        { who: 'kalle', text: 'Right. Now get yourselves up to that board. The night is young.', face: 'smile', clip: 'toast' },
        { who: null, text: 'The neon sign hums. Someone orders a pickle water for a laugh. Everyone laughs. Except Charlie.', shot: 'wide', react: { kalle: 'squint', mia: 'grin', heinz: 'grin', [guest]: 'smile', self: 'smile' } }
      ]
    };
  }
};
