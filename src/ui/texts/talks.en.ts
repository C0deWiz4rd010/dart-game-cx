import type { Text } from '../../i18n/lang';
import type { talksDe, pubGameDe } from './talks.de';
import type { Talk } from '../../game/bar/Chatter';

/** Was die Gäste in der Bar untereinander reden. */
const pub: readonly Talk[] = [
  { who: ['heinz', 'kalle'], lines: [[0, 'Same again, Charlie.'], [1, 'Coming up, Harry. Usual.']] },
  { who: ['kalle', 'heinz'], lines: [[0, 'It’s last orders when I say it is.'], [1, 'Since 1987, you have.']] },
  { who: ['mia', 'kalle'], lines: [[0, 'Charlie, turn it up!'], [1, 'Jukebox is over there.']] },
  { who: ['bruno', 'kalle'], lines: [[0, 'DOUBLES give me sweaty palms.'], [1, 'Get a towel, then. Not mine.']] },
  { who: ['selma', 'kalle'], lines: [[0, 'A water, please. Still.'], [1, 'Only still thing in here.']] },
  { who: ['rex', 'kalle'], lines: [[0, 'Tonight you’ll chalk up my name.'], [1, 'Pay your tab first.']] },
  { who: ['heinz', 'mia'], lines: [[0, 'We used to win quietly.'], [1, 'Nothing to cheer back then, was there!']] },
  { who: ['heinz', 'bruno'], lines: [[0, 'Lovely beard.'], [1, 'IT THROWS TOO.']] },
  { who: ['bruno', 'heinz'], lines: [[0, 'TO THE TREBLE 20!'], [1, 'And to the beds either side.']], toast: true },
  { who: ['heinz', 'selma'], lines: [[0, 'All by the book, eh?'], [1, 'Page twelve: no talking mid-throw.']] },
  { who: ['heinz', 'rex'], lines: [[0, 'Summat on your sleeve, lad.'], [1, 'It’s glitter, Grandad.']] },
  { who: ['bruno', 'mia'], lines: [[0, 'ARM WRESTLE?'], [1, 'Darts. I might actually win that!']] },
  { who: ['mia', 'bruno'], lines: [[0, 'To us!'], [1, 'AND THE WALL. SHE TAKES A LOT.']], toast: true },
  { who: ['mia', 'selma'], lines: [[0, 'Three darts, three hits!'], [1, 'In three different neighbouring beds.']] },
  { who: ['selma', 'bruno'], lines: [[0, 'Your elbow’s wandering.'], [1, 'HE’S OFF FOR A STROLL.']] },
  { who: ['rex', 'mia'], lines: [[0, 'Watching’s free.'], [1, 'So is losing!']] },
  { who: ['rex', 'selma'], lines: [[0, 'Stats are for losers.'], [1, 'Do read yours, then.']] },
  { who: ['rex', 'bruno'], lines: [[0, 'Watch, I’m just warming up.'], [1, 'THE RADIATOR SAYS THAT AND ALL.']] },
  { who: ['paul', 'heinz'], lines: [[0, 'Can I have a go now?'], [1, 'In a bit, Paul. In a bit.']] },
  { who: ['heinz', 'paul'], lines: [[0, 'Where were you at dinner time?'], [1, 'In the shed. Watering tomatoes.']] },
  { who: ['paul', 'kalle'], lines: [[0, 'Don’t tell Harry about the 140.'], [1, 'What 140? Goes on the slate.']] },
  { who: ['jule', 'mia'], lines: [[0, 'The washing-up’s waiting.'], [1, 'Double or nothing!']] },
  { who: ['jule', 'bruno'], lines: [[0, 'Quick lap of the block?'], [1, 'IN A CAR, GLADLY.']] },
  { who: ['uwe', 'kalle'], lines: [[0, 'Any pork pies left?'], [1, 'You’ve got a key, look yourself.']] },
  { who: ['kalle', 'uwe'], lines: [[0, 'To the old skittles days!'], [1, 'And to the pork pies.']], toast: true },
  { who: ['joerg', 'bruno'], lines: [[0, 'How heavy’s your anvil?'], [1, 'HEAVIER THAN YOUR PIANO.']] },
  { who: ['joerg', 'kalle'], lines: [[0, 'Your bar’s on the wonk.'], [1, 'Leave it be, George.']] },
  { who: ['gerda', 'kalle'], lines: [[0, 'There’s a mark missing on the tab.'], [1, 'That one was a gift.'], [0, 'I’ll book it as a donation.']] },
  { who: ['gerda', 'rex'], lines: [[0, 'Your subs are overdue.'], [1, 'An autograph should cover it.']] },
  { who: ['ronny', 'rex'], lines: [[0, 'I can do your bow now.'], [1, 'Lovely. And who are you again?']] },
  { who: ['willi', 'heinz'], lines: [[0, 'Young man, is this seat free?'], [1, 'Nobody’s called me that since 1974.']] },
  { who: ['willi', 'kalle'], lines: [[0, 'Just a half. Else I shake it all out.'], [1, 'You’ll get it in a big glass, then.']] },
  { who: ['pia', 'mia'], lines: [[0, 'Say something, we’re live!'], [1, 'Hiya Mum! Hiya Lottie!']] },
  { who: ['pia', 'kalle'], lines: [[0, 'Got Wi-Fi in here?'], [1, 'Course. Called Harry, tells everyone.']] },
  { who: ['enno', 'kalle'], lines: [[0, 'Your bar sits well in the water.'], [1, 'That’s beer, Enoch.']] },
  { who: ['enno', 'heinz'], lines: [[0, 'Anchor on your darts. Whence?'], [1, 'Won ’em. Off a sailor.'], [0, 'Aye aye.']] },
  { who: ['violetta', 'rex'], lines: [[0, 'Your glitter’s slipped, darling.'], [1, 'It’s a statement.']] },
  { who: ['violetta', 'kalle'], lines: [[0, 'No curtain? No orchestra?'], [1, 'One jukebox. Takes buttons too.']] },
  { who: ['ronny', 'selma'], lines: [[0, 'How’s my hair?'], [1, 'Hair’s fine. Elbow isn’t.']] },
  { who: ['ronny', 'kalle'], lines: [[0, 'Got a picture of me up anywhere?'], [1, 'In the loo. Pride of place.']] },
  { who: ['jule', 'kalle'], lines: [[0, 'A water. I’m running home after.'], [1, 'That’s seven miles, Jules.'], [0, 'Going the long way.']] },
  { who: ['buchhalter', 'kalle'], lines: [[0, 'The tab is twelve pence short.'], [1, 'Lost in the tips jar.']] },
  { who: ['buchhalter', 'gerda'], lines: [[0, 'Your bookkeeping is immaculate.'], [1, 'Say that often, do you?']] },
  { who: ['buchhalter', 'bruno'], lines: [[0, 'You throw 4.2 per cent too hard.'], [1, 'ONLY? ROOM FOR MORE, THEN!']] },
  { who: ['kron', 'kalle'], lines: [[0, 'I started out here, you know.'], [1, 'Your tab’s still up, Victor.']] },
  { who: ['kron', 'heinz'], lines: [[0, 'You taught me my grip.'], [1, 'And you never said thanks.'], [0, 'Thanks, Harry.']] },
  { who: ['kron', 'mia'], lines: [[0, 'Would you like an autograph?'], [1, 'Rather have a rematch!']] },
  { who: ['kron', 'rex'], lines: [[0, 'Nice glitter.'], [1, 'Nice crown. Oh no, it’s gone.']], row: true },
  // Hier wird gezankt.
  { who: ['heinz', 'rex'], lines: [[0, 'That one was out.'], [1, 'It was well in!'], [0, 'Get your specs.'], [1, 'Get some taste.']], row: true },
  { who: ['mia', 'rex'], lines: [[0, 'You were over the oche!'], [1, 'My shadow doesn’t count.'], [0, 'Your foot does!']], row: true },
  { who: ['selma', 'bruno'], lines: [[0, 'That was 57. Not 75.'], [1, 'I READ IT BACKWARDS!'], [0, 'It shows.']], row: true },
  { who: ['bruno', 'heinz'], lines: [[0, 'FOOTBALL’S A SPORT TOO!'], [1, 'With a ball that big? Kids’ stuff.']], row: true },
  { who: ['kalle', 'rex'], lines: [[0, 'Your tab’s run over the page.'], [1, 'I’ll sign it for you.'], [0, 'Pay it, Rex. Pay it.']], row: true },
  { who: ['selma', 'heinz'], lines: [[0, 'Luck can be measured.'], [1, 'Measure mine, then.'], [0, 'Too small for my gauge.']], row: true },
  { who: ['heinz', 'kalle'], lines: [[0, 'Where’s the cat got to?'], [1, 'Wherever you’re about to sit.']] },
  { who: ['mia', 'selma'], lines: [[0, 'To science!'], [1, 'And to outliers on the high side.']], toast: true },
  { who: ['rex', 'heinz'], lines: [[0, 'To me!'], [1, 'Go on. Somebody has to.']], toast: true }
];

/** In der Spielhalle, Lotte ist immer dabei. */
const arcade: readonly Talk[] = [
  { who: ['heinz', 'lotte'], lines: [[0, 'Where’s the button for quiet?'], [1, 'That’s the door, Harry.']] },
  { who: ['mia', 'lotte'], lines: [[0, 'I nearly had the bear!'], [1, 'I’ve got shelves full of nearly.']] },
  { who: ['bruno', 'lotte'], lines: [[0, 'THAT CLAW’S TOO WEAK.'], [1, 'Claw’s fine. You’ve no patience.']] },
  { who: ['selma', 'lotte'], lines: [[0, 'Your pinball table is 0.4 degrees out.'], [1, 'That’s home advantage.']] },
  { who: ['rex', 'lotte'], lines: [[0, 'Make room on that leaderboard.'], [1, 'Plenty of space under me.']] },
  { who: ['lotte', 'mia'], lines: [[0, 'Don’t shake the machines!'], [1, 'I only hugged it.']] },
  { who: ['lotte', 'heinz'], lines: [[0, 'Another go on Comet Chase?'], [1, 'When my back’s up for it.']] },
  { who: ['heinz', 'mia'], lines: [[0, 'Games used to have three buttons.'], [1, 'And how many did you hit?']] },
  { who: ['bruno', 'rex'], lines: [[0, 'AIR HOCKEY?'], [1, 'Only if my hair survives.']] },
  { who: ['selma', 'lotte'], lines: [[0, 'That machine likes circles. Pi, I’d say.'], [1, 'Hands off my flipper buttons, Doctor.']] },
  { who: ['selma', 'mia'], lines: [[0, 'Block Drop is pure geometry.'], [1, 'When I play it’s pure screaming.']] },
  { who: ['rex', 'heinz'], lines: [[0, 'Turbo 3000, my best time!'], [1, 'You drove into a tree.']] },
  { who: ['bruno', 'selma'], lines: [[0, 'IT BEEPS WHEN I HIT!'], [1, 'When you miss, too.']] },
  { who: ['mia', 'rex'], lines: [[0, 'To the new high score!'], [1, 'So, to me.']], toast: true },
  { who: ['heinz', 'bruno'], lines: [[0, 'Cheers. With pop.'], [1, 'IT’S BRIGHT GREEN, HARRY.']], toast: true }
];

/** In der Hafenkneipe, Enno ist immer dabei. */
const harbour: readonly Talk[] = [
  { who: ['willi', 'enno'], lines: [[0, 'Is the house swaying, or me?'], [1, 'Aye.']] },
  { who: ['pia', 'enno'], lines: [[0, 'Enoch, say summat for the stream!'], [1, 'Ahoy.']] },
  { who: ['joerg', 'enno'], lines: [[0, 'What’s to eat today?'], [1, 'Fish. Morrow too.']] },
  { who: ['gerda', 'enno'], lines: [[0, 'Has that spyglass been wiped?'], [1, 'Not inside.']] },
  { who: ['paul', 'enno'], lines: [[0, 'Anyone ever hit 180 in here?'], [1, 'Dead calm, aye.']] },
  { who: ['uwe', 'enno'], lines: [[0, 'Is that your boat out front?'], [1, 'Was. Now she’s the bar.']] },
  { who: ['enno', 'willi'], lines: [[0, 'Wind’s backing nor’west.'], [1, 'And my dart’s backing into the 1.']] },
  { who: ['enno', 'pia'], lines: [[0, 'Stow that telephone.'], [1, 'It’s my compass, Enoch.']] },
  { who: ['pia', 'willi'], lines: [[0, 'There’s another wave coming!'], [1, 'I’ll throw in the interval.']] },
  { who: ['joerg', 'uwe'], lines: [[0, 'I’m feeling a bit queasy.'], [1, 'Watch the horizon. Or your pint.']] },
  { who: ['gerda', 'paul'], lines: [[0, 'The ferry used to stop here.'], [1, 'Now only the pub floats.']] },
  { who: ['willi', 'joerg'], lines: [[0, 'To a steady hand!'], [1, 'And to calm seas.']], toast: true },
  { who: ['paul', 'gerda'], lines: [[0, 'Cheers, Gertie.'], [1, 'May there always be pop under your keel.']], toast: true }
];

/** Auf der Bühne der Halle stehen wechselnde Figuren, deshalb passen diese Zeilen zu jedem. */
const hall: readonly Talk['lines'][] = [
  [[0, 'Packed hall tonight.'], [1, 'And all eyes on your hand.']],
  [[0, 'Are you nervous?'], [1, 'No. My knees are just dancing.']],
  [[0, 'Double or nothing.'], [1, 'You usually get nothing.']],
  [[0, 'Those lights are ever so bright.'], [1, 'So we can finally see you throw.']],
  [[0, 'That cup would look grand on my fridge.'], [1, 'Right next to your excuses.']],
  [[0, 'Been practising?'], [1, 'I’ve thought about it. Very hard.']]
];

export const talksEn: Text<typeof talksDe> = { pub, arcade, harbour, hall };

/** Sprüche, wenn zwei Gäste gegeneinander werfen. */
export const pubGameEn: Text<typeof pubGameDe> = {
  ask: ['Quick one? 170!', 'Loser buys.', 'Come on, one game.', 'Show us what you’ve got.'],
  lane: ['Mind the oche!', 'Hang on, someone’s in the way.', 'Heads up, darts incoming.'],
  room: ['All yours, go on.', 'We’ll budge up.', 'Board’s all yours.'],
  win: ['And out!', 'That’s that. Rematch?', 'Chalk it up, Charlie!']
} as const;
