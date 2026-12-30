import type { Text } from '../../i18n/lang';
import type { harbourDe } from './harbour.de';
/** Alles, was nur in der Hafenkneipe steht. */
export const harbourEn: Text<typeof harbourDe> = {
  away: 'away at the Salty Ghost',
  swell: 'Choppy!',
  swellSub: 'The floor’s rolling',
  wheel: {
    text: 'Off a real trawler. Enoch swears it’s still connected.',
    turn: 'Give it a spin',
    turned: ['Hard a-port! A glass slides at the back.', 'Hard a-starboard! The whole house follows.', 'Course set for the beer tap. All hands ready.']
  },
  horn: {
    text: 'One pull and the whole harbour knows about it.',
    pull: 'Honk it',
    pulled: ['Somebody outside honks back.', 'Enoch doesn’t so much as twitch an eyebrow.', 'Three gulls hand in their notice.']
  },
  scope: {
    text: 'Looking costs nowt.',
    turn: 'Swing round',
    alt: 'View through the spyglass',
    /** `at` ist die Stelle im Bild von links und oben, in Prozent. */
    looks: [
      { at: [46, 74], text: 'Enoch’s boat, the Trudy. Her fairy lights stay on all summer.' },
      { at: [81, 38], text: 'The lighthouse. Enoch used to polish the lamp up there.' },
      { at: [25, 18], text: 'The moon’s on the wonk. Or the spyglass is.' },
      { at: [57, 47], text: 'The cranes over the water. At night they look like storks.' },
      { at: [70, 86], text: 'A gull on a bollard. It’s looking back.' }
    ]
  },
  spirit: {
    text: 'The ghost looks after the house. Rub his nose for luck, they say.',
    rub: 'Rub his nose',
    rubbed: ['Did he just wink?', 'That nose is already rubbed shiny.', 'A quick whiff of pipe tobacco.', 'Something in the rafters giggles.']
  },
  door: ['To the docks', 'Off to Enoch at the Salty Ghost'],
  guide: {
    title: 'Rough seas at the Ghost',
    text: 'At the harbour pub the floor rolls every fourth round. Your hand sways a bit more and your opponent’s aim suffers too. It always hits you both in the same round.',
    tip: 'Steadiness helps most. With the ‘Easy’ and ‘Calm’ throw assists you only feel half of it.'
  }
} as const;
