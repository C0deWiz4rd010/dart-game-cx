import { STOOL_Y } from '../../../game/bar/guests';
import type { Mark, SceneBook } from '../../../game/tale/script';
import { NAMES, echo, palOf, says } from './pals';

// Kapitel 5: Der Palast ruft. Dr. Frost baut Nerven, der Buchhalter findet einen Fehler, und der Partner stellt sich vor.

const PALS = ['heinz', 'mia', 'kalle', 'enno', 'violetta', 'rex'] as const;
const IN_PALACE = [...PALS, 'selma'] as const;
const KALLE: Mark = { who: 'kalle', x: 0.1, z: 5.74, heading: Math.PI, pose: 'bar', up: 0.2 };
const HEINZ: Mark = { who: 'heinz', x: -0.719, z: 4.48, heading: 2.5, pose: 'sit', seat: STOOL_Y };
const PUB = { self: { x: 0.45, z: 3.62, heading: 0.1 }, wide: { eye: { x: -1.15, y: 1.8, z: 0.75 }, target: { x: 0.3, y: 1.2, z: 4.4 } } };

export const scenes: SceneBook = {
  nerven: {
    site: 'kneipe',
    ...PUB,
    cast: [KALLE, HEINZ, { who: 'selma', x: 1.45, z: 4.1 }],
    beats: () => [
      { who: null, text: 'Dr Frost has turned the bar into a laboratory. The beer mats are now measuring points.', shot: 'wide', react: { kalle: 'nervous', heinz: 'squint' } },
      { who: 'selma', text: 'Your pulse in the last match: one hundred and forty-one. That is not a heart, it’s a washing machine.', face: 'neutral', clip: 'glasses', shot: 'two' },
      { who: 'heinz', text: 'Mine’s sixty. Unless we’ve run out of pork pies.', face: 'smug', to: 'selma' },
      { who: 'selma', text: 'At Crown Palace, three thousand people will be watching. Calm is not a talent. Calm is training.', face: 'focus', shot: 'close' },
      {
        ask: [
          { text: 'I am calm itself.', flag: 'ruhig', then: [{ who: 'selma', text: 'Your left eyelid disagrees.', face: 'squint' }] },
          { text: 'Honestly? I’m scared.', flag: 'angst', then: [{ who: 'selma', text: 'Good. Fear means it matters. That I can work with.', face: 'smile' }] },
          { text: 'Do I get a lolly after?', flag: 'lutscher', then: [{ who: 'selma', text: 'Cherry or lemon. But only after the treatment.', face: 'neutral' }] }
        ]
      },
      { who: 'kalle', text: 'And how do you train nerves? Squats?', face: 'squint', to: 'selma' },
      { who: 'selma', text: 'With me. I shall play against you and talk throughout. About statistics. Without pause.', face: 'smug', to: 'self' },
      { who: 'heinz', text: 'That’s cruel.', face: 'shocked', to: 'selma' },
      { who: 'selma', text: 'I shall also start a hundred points ahead. This rules out excuses, mathematically.', face: 'neutral', shot: 'two' }
    ]
  },

  drahtseil: ({ corner, flags }) => {
    const pal = palOf(corner, PALS);
    return {
      site: 'kneipe',
      ...PUB,
      cast: [KALLE, HEINZ, { who: 'selma', x: 1.45, z: 4.1 }],
      beats: () => [
        { who: 'selma', text: 'Eighty-two. And that while I was discussing averages. The cat is on a hundred and forty, and he was asleep.', face: 'smile', shot: 'two' },
        ...echo(flags, {
          ruhig: { who: 'selma', text: 'Even your left eyelid gave up in the end. I withdraw my objection.', face: 'smug' },
          angst: { who: 'selma', text: 'You were scared and you threw anyway. There is a technical term for that: courage.', face: 'smile', shot: 'close' },
          lutscher: { who: 'selma', text: 'The lolly will have to wait. The treatment is not complete until after the final.', face: 'smug' }
        }),
        { who: 'selma', text: 'I analysed something else. The firm has been buying pubs for two years. But only pubs with old dartboards.', face: 'focus', clip: 'glasses' },
        { who: 'kalle', text: 'Old boards? What for? Ours hangs crooked and it’s full of holes.', face: 'shocked', to: 'selma' },
        { who: 'heinz', text: 'Hm.', face: 'sad', to: 'kalle', shot: 'close' },
        { who: 'kalle', text: 'Harry? You’ve gone all funny.', face: 'squint', to: 'heinz' },
        { who: 'heinz', text: 'Ah. Old stories. Off you go and throw.', face: 'sad', to: 'kalle' },
        { who: 'selma', text: 'A proposal: my presence lowers your pulse by eleven beats. I’ve measured it.', face: 'neutral', shot: 'two' },
        {
          ask: [
            { text: 'Then get in my corner, Doc.', corner: 'selma', then: [{ who: 'selma', text: 'Selma. In the corner it’s first names. That saves 0.3 seconds.', face: 'smile' }] },
            { text: `Thanks, I’ve got ${NAMES[pal]}.`, corner: pal, then: [{ who: 'selma', text: 'Trust. Hard to measure, but effective. Agreed.', face: 'smile' }] }
          ]
        },
        { who: 'kalle', text: 'The Palace. One of ours at the Palace. Harry, hold me.', face: 'cheer', clip: 'rub' }
      ]
    };
  },

  partner: ({ corner, flags }) => {
    const pal = palOf(corner, IN_PALACE);
    return {
      site: 'palast',
      self: { x: 0, z: 2.1, heading: 0 },
      cast: [{ who: pal, x: -0.95, z: 2.75 }, { who: 'buchhalter', x: 0.9, z: 2.65 }, { who: 'kron', x: 0.15, z: 3.3 }],
      wide: { eye: { x: -1.05, y: 1.72, z: 0.42 }, target: { x: 0.15, y: 1.3, z: 3.2 } },
      beats: () => [
        { who: null, text: 'Crown Palace. You’ve qualified. Fifteen hundred coins just for turning up, and under the glass dome they’re calling your name.', shot: 'wide', sound: 'applause', react: { [pal]: 'cheer', self: 'cheer', buchhalter: 'sad', kron: 'neutral' } },
        ...echo(flags, { gruss: { who: 'buchhalter', text: 'I passed on your hello. The firm said hello back. Section three has now been deleted.', face: 'neutral', shot: 'two' } }),
        flags.has('rechner')
          ? { who: 'buchhalter', text: 'Your question in the beer tent gave me no peace. So I have done some sums for you.', face: 'nervous', shot: 'close' }
          : { who: 'buchhalter', text: 'I couldn’t sleep. So I did some sums. I always do.', face: 'nervous', shot: 'close' },
        { who: 'buchhalter', text: 'My error is in line nine: ‘Value of one pub’. I had entered ten thousand.', face: 'sad' },
        { who: 'buchhalter', text: 'It should read: incalculable.', face: 'relief', react: { [pal]: 'smile' } },
        says(pal, { heinz: 'Young man, you can pop in for a pint any time you like.', mia: 'Ooooh! He’s got a HEART! I knew it!', kalle: 'I’m going to start bawling. In the Palace.', enno: 'Welcome aboard.', violetta: 'Bravo! A turning point! And so quietly played!', rex: 'At last, a number I understand.', selma: 'A sound result. Congratulations.' }, { face: 'smile', to: 'buchhalter' }),
        { who: 'buchhalter', text: 'One more thing. The ‘Partners’ in Silver and Partners would like a word. He is behind me. Has been for four minutes.', face: 'nervous' },
        { who: 'kron', text: 'Three.', face: 'neutral', shot: 'close', to: 'buchhalter', react: { [pal]: 'shocked', self: 'shocked' } },
        says(pal, { heinz: 'Victor Crown.', mia: 'Victor CROWN? THE VICTOR CROWN?', kalle: 'Victor Crown wants my pub?', enno: 'The big fish.', violetta: 'Victor Crown! And nobody’s done my hair!', rex: 'Victor Crown. My poster. In the flesh.', selma: 'Victor Crown. Interesting. And plausible.' }, { face: 'shocked', to: 'kron' }),
        { who: 'kron', text: 'Five-time Crown champion. And soon one dartboard richer.', face: 'smug', to: 'self', shot: 'two' },
        ...echo(flags, {
          kampf: { who: 'kron', text: 'You’re playing for every last coin, I hear. I’m only playing for one board.', face: 'neutral', shot: 'close' },
          rechnen: { who: 'kron', text: 'You do your sums in pints, I hear. Charming. It just won’t help you.', face: 'neutral', shot: 'close' }
        }),
        {
          ask: [
            { text: 'What do you want with our board?', flag: 'warum', then: [{ who: 'kron', text: 'Ask your pensioner. The one in the flat cap.', face: 'neutral' }] },
            { text: 'You’re not getting the Arrow.', flag: 'trotz', then: [{ who: 'kron', text: 'Then take it off me. And ask the pensioner in the flat cap why I want it.', face: 'squint' }] },
            { text: 'Pickle water? Seriously?', flag: 'marketing', then: [{ who: 'kron', text: 'That was the marketing department.', face: 'sad' }, { who: 'kron', text: 'I only want the board. Ask the pensioner in the flat cap.', face: 'neutral' }] }
          ]
        },
        { who: 'kron', text: 'Final on Saturday. You win, I pay what you’re short. I win, the board is mine.', face: 'focus', shot: 'close' },
        { who: null, text: 'He says no more. He’s better at silence than anyone.', shot: 'wide', react: { [pal]: 'nervous', buchhalter: 'nervous', self: 'focus' } },
        says(pal, { heinz: 'Flat cap… That’ll be me, then. I’ve something to tell you all back home.', mia: 'Pensioner in a flat cap? That’s HARRY!', kalle: 'Pensioner in a flat cap. Harry! What have you done?', enno: 'Cap. He means Harry.', violetta: 'A pensioner with a flat cap and a secret? It can only be Harry.', rex: 'Flat cap? Harry? He’s asleep most of the time.', selma: 'Pensioner, flat cap: a 97 per cent match for Harry.' }, { face: 'nervous', to: 'self' })
      ]
    };
  }
};
