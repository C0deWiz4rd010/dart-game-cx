import type { Text } from '../../i18n/lang';
import type { guideDe } from './guide.de';
import { RANK_COINS, RANK_XP, STAR_STEPS } from '../../game/career/fieldStats';
import type { MatchFormat, ModeId } from '../../game/flow/modeEngine';

export interface Guide {
  goal: string;
  /** Wie gezählt wird. */
  how: readonly string[];
  /** Wann Schluss ist. */
  end: string;
  /** Was am Automaten leuchtet. */
  lights?: string;
  tips: readonly string[];
}

const TIE = 'A tie goes to a bull-off: one dart each, nearest the bull wins.';

const outs = {
  single: 'Single out: your last dart can land anywhere, as long as you hit zero exactly.',
  double: 'Double out: your last dart has to be a double, meaning the thin outer ring or the centre of the bull.',
  master: 'Master out: your last dart has to be a double or a treble.'
} as const;

const x01 = (format?: MatchFormat): Guide => {
  const start = format?.start ?? 501;
  const out = format?.out ?? 'double';
  return {
    goal: `Get your ${start} points down to exactly zero before anyone else does.`,
    how: [
      'Each visit is three darts. Whatever you hit comes off your score.',
      ...(format?.in === 'double' ? ['Double in: your points only start counting after your first double.'] : []),
      format ? outs[out] : 'There are three ways to finish: Single out (anywhere), Double out (a double only) and Master out (double or treble).',
      out === 'single' ? 'Score more than you have left and you’re bust: the visit doesn’t count.' : 'Score too much or leave yourself 1 and you’re bust: the visit doesn’t count and you’re back where you were.'
    ],
    end: 'First to exactly zero wins the leg. How many legs you need is set before the match.',
    tips: [
      'For scoring, aim at treble 20 or treble 19. The 20 only has the 1 and the 5 next door.',
      ...(out === 'single' ? [] : ['Leave yourself an even number. 32 is ideal: double 16, and if you just catch the single 16, you’ve got double 8.']),
      'From 170 down, the board shows you the way: solid gold is your next target, a gold outline comes after. Dashed ones work just as well.'
    ]
  };
};

const list: Record<Exclude<ModeId, 'x01'>, Guide> = {
  countup: {
    goal: 'Rack up as many points as you can in eight rounds.',
    how: ['Every hit counts: singles once, doubles twice, trebles three times.', 'There’s no going bust.'],
    end: `After eight visits, the highest total wins. ${TIE}`,
    tips: ['Treble 20 pays the most, a whole 60.', 'If your darts are all over the place, the bottom left with 16, 7 and 19 is safer.']
  },
  cricket: {
    goal: 'Close the numbers 15 to 20 and the bull, without falling behind on points.',
    how: [
      'Three marks close a number. A single is one mark, a double two, a treble three.',
      'If you’ve closed a number and someone else hasn’t, every extra hit on it scores for you.',
      'On the bull, the outer ring is one mark and the centre two. All other numbers count for nothing.'
    ],
    end: 'You win by closing everything with at least as many points as everyone else.',
    lights: 'Open numbers glow brightly. Your colour shows what can still score for you.',
    tips: ['Start with the 20, then the 19: they’re worth the most.', 'Ahead? Close numbers. Behind? Collect points.']
  },
  clock: {
    goal: 'Hit 1 to 20 in order, then finish on the bull.',
    how: ['Any hit on the number you need counts, single, double or treble.', 'Even a double or treble only moves you on by one number.'],
    end: 'First to hit the bull has finished. On your own, what counts is how few darts you need.',
    lights: 'The number you need is lit up bright.',
    tips: ['Aim for the fat part between the treble and the double. There’s the most room there.']
  },
  finish: {
    goal: 'Crack ten checkout puzzles that get harder as you go.',
    how: ['Each puzzle gets one visit, so three darts.', 'The last dart has to be a double.', 'Go bust and that puzzle’s over.'],
    end: 'After the tenth puzzle, you’ll see how many you managed.',
    tips: ['The first two can be done with one dart, the last ones need all three.', 'The suggestion beside the board shows you a way.']
  },
  challenge: {
    goal: 'Hit the target that’s called and the next one comes straight up. How long can you keep it going?',
    how: ['Each target gives you 45 seconds and nine darts at most.', 'After a hit, the clock and darts start afresh.'],
    end: 'The first target you miss ends your streak.',
    tips: ['Use your first few darts to find your range.', 'Aim calmly. 45 seconds is longer than it feels.']
  },
  practice: {
    goal: 'Warm up for as long as you fancy.',
    how: ['No target, no opponent and no score.'],
    end: 'You stop whenever you like.',
    tips: ['Pick a number and stick with it. You’ll soon see whether you throw high or low.', 'This is a good place to try another throw assist. You’ll find it in Settings.']
  },
  drill: {
    goal: 'A drill from Lottie’s training corner. The better you do, the more stars you get.',
    how: ['Six drills, one for each skill.', 'The drill’s card tells you what counts.'],
    end: 'Afterwards you’ll see your stars and what your skill has gained.',
    tips: ['Lottie will tell you what’ll help you most right now.']
  },
  cutthroat: {
    goal: 'Cricket back to front: points are bad. Close everything and have the fewest.',
    how: [
      'Three marks close 15 to 20 and the bull. A single is one mark, a double two, a treble three.',
      'Keep hitting a number you’ve closed and the points go to everyone who still has it open.'
    ],
    end: 'You win by closing everything with the fewest points.',
    lights: 'Open numbers glow brightly. Your colour shows where you can still dump points on others.',
    tips: ['Close the 20 and 19 first, that’s where it hurts most.', 'Pile the points on whoever’s doing best.']
  },
  shanghai: {
    goal: 'In round 1 only the 1 counts, in round 2 only the 2, and so on up to 7.',
    how: ['Singles, doubles and trebles of the round’s number score, nothing else does.', 'A single, double and treble in one visit is a Shanghai: you win on the spot!'],
    end: `Otherwise the highest total after seven rounds wins. ${TIE}`,
    lights: 'This round’s number lights up.',
    tips: ['The later rounds pay the most.', 'Got two different rings already? Go for the third.']
  },
  split: {
    goal: 'Nine rounds, each with a different target. Miss it completely and you lose half.',
    how: ['Everyone starts with 40 points.', 'The targets: 15, 16, a double, 17, 18, a treble, 19, 20 and the bull.', 'Hits on the target are added on. If all three darts miss it, your points are halved.'],
    end: `After nine rounds, the highest total wins. ${TIE}`,
    lights: 'Everything that counts this round lights up.',
    tips: ['One safe hit saves you, then you can take risks.', 'For the double and treble rounds, any will do. Pick the side you like.']
  },
  killer: {
    goal: 'Get yourself armed and take everyone else’s five lives.',
    how: [
      'Everyone has their own number. Three marks on it arm you, a double counts two, a treble three.',
      'Once you’re armed, hitting someone else’s number costs them a life, a double two, a treble three.',
      'Anyone not going first starts with one mark.'
    ],
    end: `Last one with lives left wins. After 15 rounds, most lives wins. ${TIE}`,
    lights: 'Each number glows in its owner’s colour.',
    tips: ['A treble on your own number arms you with one dart.', 'Go after anyone who’s already armed.']
  },
  highscore: {
    goal: 'Seven visits, but only your best three count.',
    how: ['Each visit adds up all its points.', 'Your three highest visits make your score.'],
    end: `After seven visits, the highest total wins. ${TIE}`,
    tips: ['Bad visits cost nothing. So go all out for treble 20!']
  },
  runner: {
    goal: 'Hit whichever number the light is on when your dart lands.',
    how: ['A direct hit scores 20 points, 40 in the double, 60 in the treble.', 'One number off still gets 5, in the double 10, in the treble 15.', 'The light speeds up and changes direction every round.'],
    end: `After eight rounds, the highest total wins. ${TIE}`,
    lights: 'The moving light is your target.',
    tips: ['Your dart takes time. Aim one number ahead and wait for the light to arrive.', 'Pick a spot and wait there instead of chasing the light.']
  },
  memory: {
    goal: 'Remember the sequence of lights and throw the numbers you’re asked for.',
    how: ['The first sequence has three numbers, and each round adds one.', 'Then you’re asked for three places in it, one dart each.', 'A correct hit scores 20 points, 40 in the double, 60 in the treble. The number next door still gets 5.'],
    end: `After six rounds, the highest total wins. ${TIE}`,
    lights: 'Each number lights up for about a second. Throw early and the show is over.',
    tips: ['Mutter the numbers to yourself.', 'Remember the spot on the board rather than the number, say ‘top, left, bottom’.']
  },
  territory: {
    goal: 'Conquer more of the board’s numbers than anyone else.',
    how: [
      'Hit a free number and it’s yours. A double counts two, a treble three: that’s how high your wall goes, three at most.',
      'You have to knock down someone else’s wall first. Each hit takes off as much as it counts.',
      'The bull grabs you the next free number. If none are left, it shores up your weakest wall.',
      'Whoever goes first already owns the 20 and the 3.'
    ],
    end: `After eight rounds, whoever owns the most numbers wins. ${TIE}`,
    lights: 'Each number glows in its owner’s colour. The more of it that’s lit, the higher the wall.',
    tips: ['Grab free land early, then crack rivals’ low walls at the end.', 'A treble on a free number puts up a full wall at once.']
  },
  tictac: {
    goal: 'Take three areas in a row, just like noughts and crosses.',
    how: [
      'The board is split into nine areas, with the bull in the middle.',
      'Three marks take an area. A single is one mark, a double two, a treble three. The outer bull counts two, the centre three.',
      'Whoever goes second starts with one mark in the middle.'
    ],
    end: `Three in a row wins straight away. Otherwise, after twelve rounds, most areas wins. ${TIE}`,
    lights: 'Taken areas glow in their owner’s colour. Violet separates the free ones.',
    tips: ['The middle is part of four lines, so it’s worth the most.', 'If someone has two in a row, grab the third yourself.']
  },
  bomb: {
    goal: 'All together against the clock: cut the wires and defuse as many bombs as you can.',
    how: [
      'Hit the gold wire. Once it’s cut, the next one lights up.',
      'A red wire costs five seconds. The bull and dark numbers cost nothing.',
      'Every wire and every bomb wins back some time, though less each go.'
    ],
    end: 'You get 60 seconds, which only tick while you’re aiming. At the end, the wires you’ve cut are counted.',
    lights: 'Gold is next, red is dangerous.',
    tips: ['The first wires are three numbers wide: aim for the middle.', 'While you’re throwing, check which wire comes next.']
  },
  jackpot: {
    goal: 'Fill your pot and bank it before you hit red.',
    how: [
      'Your first dart counts once, the second double, the third treble.',
      'Before each dart more numbers turn red: four, then eight, then twelve.',
      'Hit red or miss: your pot’s gone, straight into the jackpot.',
      'The bull drops the jackpot into your pot. It starts at 50.'
    ],
    end: `Press ‘Bank’ to stop while you’re ahead. After the third dart the pot is safe anyway. After eight rounds, the highest total wins. ${TIE}`,
    lights: 'Red numbers are out of bounds. If the bull’s lit, the jackpot’s worth a go.',
    tips: ['A good first dart is quickly banked. Carry on if there’s not much red round your target.', 'If you’re in front, bank sooner.']
  },
  lucky: {
    goal: 'A new rule every round. Make the most of it!',
    how: ['The rule is shown before the first dart and applies to everyone.', 'For instance: doubles count four times, even numbers only, the 1 counts 20, the third dart counts treble.'],
    end: `After eight rounds, the highest total wins. ${TIE}`,
    lights: 'Whatever’s worth extra this round lights up.',
    tips: ['Read the rule first, then aim. When it’s back to front, the 1 is suddenly gold dust.', 'If the same number counts treble, hit one three times.']
  },
  ladder: {
    goal: 'Be first to race over 40 squares to the finish.',
    how: [
      'The number doesn’t matter, only the ring: single one step, double two, treble three, outer bull four, centre five.',
      'Ladders take you up: 5 to 13, 11 to 22, 18 to 27, 29 to 36.',
      'Snakes send you back: 9 to 2, 16 to 8, 24 to 15, 32 to 20, 38 to 28.',
      'Anyone not going first starts on square 4.'
    ],
    end: `Reach square 40 and you win. After 15 rounds, whoever’s furthest wins. ${TIE}`,
    lights: 'Green is a ladder, red a snake. The squares go round the board once on the outside, then once on the inside.',
    tips: ['Count before you throw: two steps short of a ladder? Go for the double.', 'Snake right in front of you? Jump it with a double or treble.']
  },
  echo: {
    goal: 'Catch more moths than anyone else. They sit on the dark board, and only the echo tells you where.',
    how: [
      'Hit the wrong number and the echo says how many numbers off you were, going either way round.',
      'Hit the moth’s number for 20 points, 40 in the double, 60 in the treble. Then the next one is already sitting somewhere.',
      'The bull scores nothing, but five numbers light up green: the moth’s on one of them.',
      'Echoes stay up, even until your next visit. Everyone hunts their own moth.'
    ],
    end: `After six rounds, the highest total wins. ${TIE}`,
    lights: 'Red means two numbers off at most, gold five at most, violet further.',
    tips: ['After the first echo there are only two hiding places. Throw at one and you’ll know about the other.', 'Aim for the big areas. Only go for the treble once you’re sure.']
  },
  fuse: {
    goal: 'Grab the big numbers before they go out.',
    how: ['Each number only scores once, between everyone. After that its lamp is out.', 'Doubles and trebles count as usual.', 'Hit a dark number and you lose 10 points.', 'The bull relights three lamps, usually the valuable ones. It scores nothing.'],
    end: `Ends after seven rounds or when it’s all dark. The last lamp is worth an extra 50 points. ${TIE}`,
    lights: 'Gold shows what still counts.',
    tips: ['Start with treble 20, the 20 goes first.', 'When all the good ones are dark, wake them with the bull and nab one yourself.']
  },
  bite: {
    goal: 'Collect points and suck them back off the others.',
    how: ['All numbers score as usual.', 'Three numbers glow red and change every round. Hit one and you also take 20 points from the richest player, 40 in the double, 60 in the treble.', 'The bull is garlic: nobody can bite you until your next visit.', 'Dawn breaks in the last round: bites are only worth half, and whoever went first is wearing garlic.'],
    end: `After eight rounds, the highest total wins. ${TIE}`,
    lights: 'Red marks the biting spots, green is the garlic.',
    tips: ['In front? Save your last dart for the bull.', 'A bite counts twice: you get what the other one loses.']
  },
  spin: {
    goal: 'Score as many points as you can in eight visits, while the number ring keeps moving.',
    how: ['What counts is the number above the segment right now, not the usual one.', 'The ring turns before each visit, and from round five after every dart.', 'Doubles, trebles and the bull count as usual.'],
    end: `After eight rounds, the highest total wins. ${TIE}`,
    tips: ['Find the 20 before every throw. The 5 and the 1 are still on either side.', 'The bull doesn’t spin. If you’re getting dizzy, aim there.']
  },
  boss: {
    goal: 'Beat the DART-O-MATIC on points over eight rounds.',
    how: [
      'Every hit scores as normal, and the lit number counts four times.',
      'The machine plays tricks, but warns you first. They apply to you both.',
      'Power cut: the light goes out after a second and a half. Remember the number.',
      'Crossed wires: the number directly opposite is the one that counts.',
      'Rush job: you only get a few seconds for each dart.'
    ],
    end: `After eight rounds, the highest total wins. ${TIE}`,
    lights: 'The number that counts four times lights up, unless the machine has crossed the wires.',
    tips: ['A single on the lit number often beats a treble elsewhere.', 'When you’re rushed, go for the fat part, not the treble.']
  }
};

const [hits, triples, doubles] = STAR_STEPS.map(({ goal }) => goal);

/** Regeln zum Nachlesen, für jedes Spiel nach demselben Muster. */
export const guideEn: Text<typeof guideDe> = {
  now: 'Your current game',
  x01: '301, 501 and 701',
  all: 'Look up all the games',
  rules: (name: string) => `Rules: ${name}`,
  parts: { goal: 'Aim', how: 'Scoring', end: 'The end', lights: 'The lights', tips: 'Tips' },
  of: (mode: ModeId, format?: MatchFormat): Guide => (mode === 'x01' ? x01(format) : list[mode]),
  board: {
    title: 'The board',
    rows: [
      ['Single', 'The big areas score whatever the number round the edge says.'],
      ['Double', 'The thin ring right on the outside counts twice.'],
      ['Treble', 'The thin ring halfway in counts three times. Treble 20, at 60, is the richest spot.'],
      ['Bull', 'The outer ring scores 25. The centre scores 50 and counts as a double.']
    ] as const
  },
  stars: {
    title: 'Stars by the numbers',
    text: 'Hit a number often enough and it gets stars beside the board. They show where you’re reliable. They don’t change your score.',
    steps: [
      ['Bronze', `${hits} hits on the number`],
      ['Silver', `plus ${triples} trebles`],
      ['Gold', `plus ${doubles} doubles you were aiming for`]
    ] as const,
    bull: 'On the bull, silver and gold need hits right in the centre.',
    pay: (i: number): string => `+${RANK_COINS[i]} coins, +${RANK_XP[i]} experience`,
    best: 'How you’re doing',
    none: 'No stars yet. Your first comes after ten hits on the same number.',
    where: 'You’ll find all your numbers in Stats under ‘Throws’. You can switch the stars off in Settings.'
  },
  /** Was es neben dem Werfen gibt. Geheimnisse bleiben geheim. */
  world: {
    title: 'Life beyond the oche',
    steps: [
      ['Places', '‘Pop in’ takes you into the pub, and ‘Where to?’ from there goes everywhere. The arcade is always open, the harbour and beer tent arrive with the club, the Town Hall with the Town Championship, Crown Palace after your first cup.'],
      ['Story', '‘Save the Arrow’ on the start page tells, in six chapters, how the pub survives. You can always skip. The regulars’ stories are there too.'],
      ['Coins and shop', 'Wins pay best, especially in tournaments, plus daily goals and errands from the regulars. The shop puts the cheap stuff first. Anything marked ‘Reward’ only comes with a title.'],
      ['House rules', 'In Career you can choose to make a match harder. A win then pays more coins. Losing costs nothing extra.'],
      ['Machines', 'In the arcade, three rounds a day are free, after that each costs a token. Good rounds win tickets, which Lottie swaps for prizes.'],
      ['Caller', 'At the Town and Crown Championships, a caller can shout out your scores if you like. Settings has three voices to choose from, each with a sample.'],
      ['Now and then', 'Pop back often: the window shows your real time of day, some evenings are special, and after a tournament the pub’s own newspaper comes out.']
    ] as const
  }
};
