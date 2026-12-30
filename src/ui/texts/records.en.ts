import type { Text } from '../../i18n/lang';
import type { recordsDe } from './records.de';
/** {g} ist der Name des Geräts. */
const lines: Record<string, { lost: readonly string[]; ahead: readonly string[] }> = {
  heinz: { lost: ['My spot on {g} has gone. Peace at last.', '{g}? I was only good at it by accident.'], ahead: ['I’m ahead of you on {g}. Me!', 'My trick for {g}: glasses on.'] },
  mia: { lost: ['You passed me on {g}?! Rematch!', 'My {g} record! That’s daylight robbery!'], ahead: ['{g} is mine. Just you try!', 'My fingers fly on {g}!'] },
  kalle: { lost: ['You’ve pinched {g} off me. Cheers anyway.', 'I’m done with {g}. So is my thumb.'], ahead: ['I’ll shake you off on {g} yet.', '{g}? Pure pub schooling.'] },
  bruno: { lost: ['You’ve gone past me on {g}. STRONG.', 'MY {g}. I’ll win it back.'], ahead: ['{g}: only POWER counts.', 'Nobody gets past me on {g}!'] },
  selma: { lost: ['My {g} score was a measuring error. Yours?', '{g}: I shall check my figures again.'], ahead: ['{g} is solvable. I have solved it.', 'Only maths separates us on {g}.'] },
  rex: { lost: ['{g}? I let you have that record.', 'The flashbulbs dazzled me on {g}.'], ahead: ['My name’s in lights on {g}. Lovely, no?', '{g}? Autographs come later.'] },
  lotte: { lost: ['My {g} record! After all these years. Respect.', 'You’ve beaten me on {g}. I’m proud.'], ahead: ['I set {g} up myself. Try harder.', 'That’s my name on {g}. For now.'] }
};
const passedLines: Record<string, string> = {
  heinz: 'Harry won’t notice till morning.', mia: 'Mia wants a rematch. Now.', kalle: 'Charlie drinks to that.', bruno: 'Barney growls.',
  selma: 'Dr Frost checks the machine for faults.', rex: 'Rex claims he let you win.', lotte: 'Lottie takes her hat off.'
};

export const recordsEn: Text<typeof recordsDe> = { lines, passed: (who: string): string => passedLines[who] ?? '' };
