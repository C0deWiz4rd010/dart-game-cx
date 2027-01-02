import type { Text } from '../../i18n/lang';
import type { memoryDe } from './memory.de';
import type { Memory } from '../../game/bar/memory';

/** Was die Leute über das letzte Match sagen. `{n}` ist die eigene stärkste Aufnahme, `{v}` die Zahl der Niederlagen in Folge, ab drei. */
const lines: Record<string, Record<Memory, readonly string[]>> = {
  heinz: {
    first: ['New face. I’m Harry. I’m always sat here.', 'Now then. Stool next to me’s free.'],
    beaten: ['You had me earlier. Fair and square.', 'I totted it up again. You did win. Shame.'],
    won: ['Don’t fret. I’ve got fifty years’ head start.', 'Pint still tastes good after, eh?'],
    slump: ['That’s {v} on the bounce to me. Throw slower, it helps. No rush, eh.', 'Want a secret? I don’t even aim for the 20.'],
    big: ['That {n} earlier. I took my glasses off for that.', '{n} in one visit. I’m writing to my brother.'],
    cup: ['Cup looks well up there. Been a long wait for one.', 'Town champion. And I know you personally.'],
    crown: ['Fifty years I’ve sat here. Never once saw a crown.', 'I had the final on the wireless. Trembled along, very quietly.']
  },
  mia: {
    first: ['Hey, I don’t know you! Can you throw?', 'Ooh, someone new! I’m Mia!'],
    beaten: ['Okay, okay, you won. But only just! Right?', 'I couldn’t stop thinking about your last dart!'],
    won: ['I won, I won! Sorry. Had to get it out.', 'Come on, again! I’m on fire right now!'],
    slump: ['That’s {v} times on the trot! Shall I throw left-handed?', 'Chin up! Lottie’ll coach you if you ask.'],
    big: ['A {n}! I screamed! Did you hear?', 'Show me how you did that {n} again!'],
    cup: ['TOWN CHAMPION! I’ve told everyone I know you!', 'Can I hold the cup? Just for a sec!'],
    crown: ['THE CROWN! I woke the whole street screaming!', 'Are you wearing it all the time now? I would!']
  },
  kalle: {
    first: ['Welcome to the Lucky Arrow. What can I get you?', 'Sit down, have a throw. In that order.'],
    beaten: ['Beaten in my own pub. That’s not going on the board.', 'Well, look who it is. Terror of the landlords!'],
    won: ['House rules, I told you. Chin up, glass full.', 'It was the beer tap put you off, wasn’t it?'],
    slump: ['Lost {v} times? Least I can do is stand you some peanuts.', 'Try a different set. There’s more in your case.'],
    big: ['I can still hear your {n}. That’s what amazed wood sounds like.', '{n} in one go! I nearly dropped a glass.'],
    cup: ['The town champion drinks at mine! That’s going in the window.', 'I’ve even dusted the shelf. For your cup.'],
    crown: ['The crown. In my pub. Hang on, summat in my eye.', 'Your cup’s bigger than my beer tap. I’ll allow it.']
  },
  bruno: {
    first: ['HA! FRESH CUSTOM! Barney, blacksmith!', 'SHOW US YOUR ARM. Aye, that’ll do nicely!'],
    beaten: ['You FLATTENED me! Like a horseshoe!', 'WELL FOUGHT! My double’s still sulking.'],
    won: ['The ANVIL held today! Your turn next time!', 'HA! That was FIREWORKS! Another one?'],
    slump: ['Down on the anvil {v} times! But up you get. THAT’S THE SPIRIT!', 'Iron only comes good after a LOT of blows!'],
    big: ['Your {n}! The wall SHOOK!', '{n}! Nobody’s HAMMERED it like that in ages!'],
    cup: ['TOWN CHAMPION! Give us a hug! Mind your ribs!', 'I couldn’t have forged a better cup MYSELF!'],
    crown: ['YOU BEAT CROWN! I dropped my HAMMER!', 'A crown like that gets forged ONCE! COME ’ERE!']
  },
  selma: {
    first: ['Good evening. Frost. I keep records.', 'I have no data on you as yet.'],
    beaten: ['I have analysed our match. You were better. Provisionally.', 'My forecast was wrong. That is unusual.'],
    won: ['Your average gives cause for hope. No more than that yet.', 'The result was foreseeable. So is your progress.'],
    slump: ['Your last {v} matches against me: lost. The sample is still small.', 'Recommendation: practice with Lottie. The numbers support it.'],
    big: ['I marked your {n} in red. I never do that.', 'A {n}. Low probability, considerable impression.'],
    cup: ['Town champion. I have renamed your file.', 'My congratulations. Statistically speaking: earned.'],
    crown: ['Crown champion. I had not provided a column for that.', 'I admit it. This fell outside my model.']
  },
  rex: {
    first: ['Yes, it really is me. Rex.', 'You don’t recognise me? Interesting.'],
    beaten: ['Let’s not talk about it. Or let’s. No.', 'My agent calls it a ‘creative evening’.'],
    won: ['I was good, wasn’t I? And you got to be there.', 'Be a sport. Losing to me is losing in style.'],
    slump: ['My last {v} wins were all against you. It’s practically a series.', 'You’re losing really elegantly these days.'],
    big: ['That {n} was pretty. Who did your lighting?', '{n}? That’s usually my number.'],
    cup: ['The cup suits you. Almost as much as me.', 'Town champion, eh? I’ll sign you something.'],
    crown: ['The crown. I’d rather have liked it. Congratulations.', 'I liked you at the Palace. Reminded me of me.']
  },
  lotte: {
    first: ['New in the arcade? Lottie. These lights are mine.', 'First time on the machine? She doesn’t bite.'],
    beaten: ['You beat me. About time somebody did.', 'Tidy game earlier. You’ve been practising, I can tell.'],
    won: ['Old girl’s still got it. Next time I’ll show you how.', 'You were close. Your shoulder was too stiff.'],
    slump: ['Lost {v} times? Practice corner, now. Come on, I’ll show you.', 'We’ll sort it. One drill at a time.'],
    big: ['I knew your {n} from the way the lights rattled.', '{n}! That’s exactly why I opened this place.'],
    cup: ['Town champion! I’ve stood up there myself. Grand, isn’t it?', 'I knew it. From your very first throw in here.'],
    crown: ['I never won the crown. You did. I’m so proud.', 'The whole place flashed when your last dart went in!']
  }
};

export const memoryEn: Text<typeof memoryDe> = {
  lines,
  /** Zahlwörter ab drei. */
  counts: ['three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  versus: '–',
  side: (won: number, lost: number): string => (won === lost ? 'all square' : won > lost ? 'to you' : 'you’re behind'),
  /** Bilanz gegen jemanden. */
  tally: (won: number, lost: number): string =>
    won === lost ? `${won}–${lost}, all square` : won > lost ? `${won}–${lost} to you` : `${won}–${lost}, you’re behind`
};
