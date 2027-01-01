import type { Text } from '../../i18n/lang';
import type { feudDe } from './feud.de';
import type { Practice } from '../../game/ai/practice';
import type { Stake } from '../../game/career/feud';

/** Texte zum Erzrivalen. Namen von Figuren stehen nie mit Fürwort, nur in der ersten Person. */
export const feudEn: Text<typeof feudDe> = {
  title: 'Arch-rival',
  asks: (name: string) => `${name} challenges you`,
  intro: 'Three nights, and two wins take the series. Saying no costs nothing.',
  /** So fordert jede Figur heraus. */
  challenge: {
    heinz: 'Another close one. I’d like to know where I stand. Three nights, you and me.',
    mia: 'SO close again! I can’t cope! Three nights, yeah? Please!',
    kalle: 'I’m not leaving that hanging in my own pub. Three nights. Loser wipes down the bar.',
    bruno: 'Always that wobble at the end. I want one without. Three nights, deal?',
    selma: 'The data is unsatisfactory. I propose a series of trials over three nights.',
    rex: 'You keep getting too close to me. We’ll settle it with an audience. Three nights.',
    paul: 'That was luck, every time. Yours or mine, let’s find out.',
    jule: 'Single nail-biters aren’t enough any more. I want the whole box set.',
    uwe: 'I can’t knock off with it like this. Three nights, then I’ll rest.',
    joerg: 'You don’t get a piano upstairs in one go either. Three nights.',
    gerda: 'A near miss is still a miss, they say. I want it three times over.',
    ronny: 'People are already talking about us. Let’s give them three nights.',
    willi: 'At my age you don’t hang about for a rematch. Three nights, and soon.',
    pia: 'The chat’s going wild! This is a series. Three episodes, you and me!',
    enno: 'Neck and neck at sea means you sail on. Three nights.',
    violetta: 'Every performance very nearly sold out. I want the trilogy.',
    buchhalter: 'There is always a remainder. I dislike remainders. Three nights, and it balances.',
    kron: 'You came close again. That doesn’t usually happen. Three nights.'
  } as Record<string, string>,
  stake: 'What’s at stake?',
  stakes: {
    muenzen: ['100 coins', 'You both put 100 on the table. Winner takes the lot.'],
    trikot: ['The shirt', 'Loser wears the other one’s colours for five matches.'],
    tafel: ['A line in chalk', 'Loser chalks up something embarrassing. It stays up for five matches.']
  } as Record<Stake, readonly [name: string, text: string]>,
  poor: 'You haven’t got the coins for that.',
  accept: 'You’re on',
  decline: 'Best not',
  evening: (n: number) => `Night ${n + 1}`,
  score: (won: number, lost: number) => `Series ${won}–${lost}`,
  waiting: (name: string, n: number) => `Night ${n + 1} against ${name}: after your next career match, or tomorrow.`,
  against: (name: string) => `Grudge match against ${name}`,
  next: (n: number, name: string) => `Grudge night ${n + 1}: ${name}`,
  about: (stake: Stake) => `At stake: ${feudEn.stakes[stake][0]}`,
  discard: (isLast: boolean) => ({ title: 'Forfeit grudge match?', text: isLast ? 'You’ll lose the whole series and your stake. Otherwise just leave it, you can carry on any time.' : 'Tonight counts as a loss, but the series carries on. Otherwise just leave it, you can carry on any time.', confirm: 'Forfeit', cancel: 'Finish later' }),
  /** Sagt die Figur selbst. Es muss zu `ai/practice.ts` passen. */
  practice: {
    doppel: ['I’ve thrown nothing but doubles. All evening.', 'Last dart, over and over. My doubles are sorted now.'],
    punkte: ['I’ve been on the big numbers. You’ll be counting that in a minute.', 'A hundred visits just for points. See if you can keep up.'],
    ruhe: ['I’ve been practising staying calm. No more ups and downs.', 'I’m throwing nice and even tonight. I’ve trained for it.'],
    nerven: ['When you’re close to finishing, I’ll keep my cool. I’ve practised.', 'I’ve practised throwing under pressure. Come and have a go.']
  } as Record<Practice, readonly string[]>,
  practised: {
    doppel: 'Practised doubles: a bit sharper on the winning double',
    punkte: 'Practised scoring: a bit sharper on the big numbers',
    ruhe: 'Practised staying calm: wavers only half as much',
    nerven: 'Practised pressure: throws steadier once you’re close to finishing'
  } as Record<Practice, string>,
  card: { record: 'Record', average: 'Average', last: 'Recent games', you: 'You', won: 'won', lost: 'lost', none: 'none yet' },
  result: {
    kicker: 'Arch-rival',
    evening: (won: number, lost: number, name: string) => `Series against ${name}: ${won}–${lost}`,
    won: (name: string) => `You’ve won the series against ${name}!`,
    lost: (name: string) => `${name} takes the series`,
    muenzen: { won: 'The whole table’s yours: 200 coins.', lost: 'Your 100 coins are gone.' },
    trikot: { won: (name: string) => `${name} is wearing your colours now, for five matches.`, lost: (name: string) => `You’re wearing ${name}’s colours now, for five matches.` },
    tafel: { won: (name: string) => `${name} has to go up to the chalkboard.`, lost: () => 'Charlie presses the chalk into your hand.' },
    series: (won: number, lost: number) => `Series between you: ${won}–${lost}`
  },
  pawn: {
    trikot: { mine: (name: string, left: number) => `You’re wearing ${name}’s colours, ${left === 1 ? 'just one more match' : `${left} matches to go`}.`, theirs: (name: string, left: number) => `${name} is wearing your colours, ${left === 1 ? 'just one more match' : `${left} matches to go`}.` },
    tafel: { mine: (left: number) => `Your line stays on the chalkboard for ${left === 1 ? 'just one more match' : `${left} more matches`}.`, theirs: (name: string, left: number) => `${name}’s line stays on the chalkboard for ${left === 1 ? 'just one more match' : `${left} more matches`}.` }
  },
  /** Was die Figur an die Tafel schreiben muss. `{ich}` ist der Name des Spielers. */
  theirs: {
    heinz: 'Fifty years of practice, and I lost to {ich}.',
    mia: 'I, Mia, was quiet for a whole minute. Because of {ich}.',
    kalle: 'The landlord’s paying today. {ich} is the better shot.',
    bruno: 'My hands were shaking. {ich}’s weren’t.',
    selma: 'Flaw in the experiment: I underestimated {ich}.',
    rex: 'Today’s autographs come from {ich}.',
    paul: 'It wasn’t luck. {ich} really can do it.',
    jule: 'Season finale: {ich} wins, I clean the board.',
    uwe: 'Home time! {ich} sent me packing.',
    joerg: 'Lifted it wrong. {ich} put me down good and proper.',
    gerda: 'I take back everything I said about {ich}.',
    ronny: 'I practise with Velcro now. Cheers, {ich}.',
    willi: 'Only Old Wally was shaking today. Not {ich}.',
    pia: 'Off air. {ich} pulled my plug.',
    enno: 'Ran aground. The pilot was {ich}.',
    violetta: 'Tonight the applause goes to {ich}.',
    buchhalter: 'Accounting error in favour of {ich}. Sadly correct.',
    kron: 'One-nil to {ich}. That stays between us.'
  } as Record<string, string>,
  /** Und was du schreiben musst. */
  mine: ['{wer} hits, I just keep score.', 'I thought the board was somewhere else. {wer} didn’t.', 'Wanted: aiming juice. {wer} has some left.', 'Lesson of the day: never bet against {wer}.'],
  sign: (name: string) => `signed, ${name}`
};
