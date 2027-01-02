import type { TaleTalk } from './taleTalks.de';

/** Worüber im Pfeil geredet wird, während die Geschichte läuft. Jede Zeile höchstens 48 Zeichen. */
export const taleTalksEn: readonly TaleTalk[] = [
  // Kapitel 1, das Glas steht schon auf dem Tresen
  { at: 'runde', from: 3, who: ['kalle', 'heinz'], lines: [[0, 'Who’s put trouser buttons in the jar?'], [1, 'They were in there already. I think.']] },
  { at: 'runde', from: 3, who: ['mia', 'selma'], lines: [[0, 'I put SEVENTY PENCE in!'], [1, 'Sixty-eight. I was counting.']] },
  { at: 'runde', from: 3, who: ['bruno', 'heinz'], lines: [[0, 'One nail and that board’ll hang straight!'], [1, 'The board stays as it is.'], [0, 'Just a LITTLE nail?'], [1, 'No!']], row: true },
  { at: 'runde', from: 3, flag: 'kampf', who: ['mia', 'heinz'], lines: [[0, 'We’ll fight for EVERY LAST COIN!'], [1, 'Aye. But quietly, Mia.']] },
  { at: 'runde', from: 3, flag: 'rechnen', who: ['selma', 'kalle'], lines: [[0, 'So, four thousand pints.'], [1, 'Hugh’s made a start already.']] },
  { at: 'runde', from: 3, flag: 'gurke', who: ['rex', 'kalle'], lines: [[0, 'What’s pickle water going for, then?'], [1, 'You’re barred.']] },
  // Kapitel 2, nach dem Abend im Dunkeln
  { at: 'wasser', flag: 'kerzen', who: ['mia', 'kalle'], lines: [[0, 'Are we doing CANDLES again tonight?'], [1, 'The power’s on.'], [0, 'So?']] },
  { at: 'wasser', flag: 'romantik', who: ['heinz', 'kalle'], lines: [[0, 'Candles and pork pies. Just like my wedding.'], [1, 'Only with less shouting.']] },
  { at: 'wasser', flag: 'blind', who: ['bruno', 'mia'], lines: [[0, 'You throw better in the dark.'], [1, 'Well, I can’t see the 1, can I!']] },
  { at: 'wasser', who: ['kalle', 'heinz'], lines: [[0, 'Grey suit down the harbour, asking after us.'], [1, 'Harbour? In a suit?'], [0, 'He’s gone flat on his back twice.']] },
  { at: 'wasser', who: ['selma', 'bruno'], lines: [[0, 'Sea air alters the flight path.'], [1, 'AND MY DINNER’S.']] },
  // Kapitel 3
  { at: 'zelt', flag: 'dach', who: ['kalle', 'heinz'], lines: [[0, 'Enoch’s finally patching his roof.'], [1, 'Then he can wear his bucket as a hat again.']] },
  { at: 'zelt', flag: 'spiess', who: ['kalle', 'bruno'], lines: [[0, 'Enoch’s gone and outfoxed the firm.'], [1, 'ENOCH? HE ONLY EVER TALKS TO SEAGULLS!']] },
  { at: 'zelt', flag: 'feind', who: ['kalle', 'heinz'], lines: [[0, 'Enoch’s not saying now then.'], [1, 'He hardly ever said it before.'], [0, 'Now it’s on purpose.']] },
  { at: 'zelt', who: ['bruno', 'mia'], lines: [[0, 'Beer tent! Time for the LEDERHOSEN!'], [1, 'They wouldn’t even do up LAST year!']] },
  { at: 'zelt', who: ['heinz', 'kalle'], lines: [[0, 'Table nine. Nobody ever sits there.'], [1, 'It’s draughty, mind.']] },
  // Kapitel 4
  { at: 'heim', flag: 'niemals', who: ['mia', 'rex'], lines: [[0, 'PICKLE WATER? NEVER!'], [1, 'Fine by me. Just not in my ear.']] },
  { at: 'heim', flag: 'slogan', who: ['kalle', 'selma'], lines: [[0, 'The new mugs are from Pip.'], [1, 'One drips.'], [0, 'That one’s for Rex.']] },
  { at: 'heim', flag: 'senf', who: ['bruno', 'heinz'], lines: [[0, 'That mustard poster’s up in my forge now.'], [1, 'Whatever for?'], [0, 'I GET PECKISH.']] },
  { at: 'heim', who: ['heinz', 'kalle'], lines: [[0, 'Clause 14. Who reads that far?'], [1, 'Nobody. So they stick it there.']] },
  { at: 'heim', who: ['selma', 'heinz'], lines: [[0, 'What does an accountant want with a dartboard?'], [1, 'Leave it be, Doctor.'], [0, 'Interesting. Your ear’s gone red.']] },
  // Kapitel 5
  { at: 'palast', flag: 'rexfreund', who: ['rex', 'kalle'], lines: [[0, 'I’m settling my tab today.'], [1, 'Who are you, and where’s Rex?']] },
  { at: 'palast', flag: 'rexfeind', who: ['kalle', 'heinz'], lines: [[0, 'Rex is sat with his back to us.'], [1, 'Even his back glitters.']] },
  { at: 'palast', who: ['selma', 'heinz'], lines: [[0, 'Might I measure the old board?'], [1, 'No.'], [0, 'I haven’t said what with yet.']] },
  { at: 'palast', who: ['mia', 'kalle'], lines: [[0, 'That cheque WON’T go in the egg jar!'], [1, 'You’ve not tried it, have you?'], [0, 'Twice!']] },
  // Kapitel 6
  { at: 'krone', flag: 'lutscher', who: ['selma', 'kalle'], lines: [[0, 'Has anyone touched that lolly?'], [1, 'No. Looked at it, mind. A lot.']] },
  { at: 'krone', who: ['mia', 'bruno'], lines: [[0, 'Crown’s won it FIVE TIMES!'], [1, 'SO HE’S HAD NO PRACTICE AT LOSING!']] },
  { at: 'krone', from: 1, who: ['kalle', 'heinz'], lines: [[0, 'You’ve been talking to your pint all night.'], [1, 'Practising.'], [0, 'For what?'], [1, 'Saying sorry.']] },
  { at: 'krone', from: 1, who: ['selma', 'mia'], lines: [[0, 'Nine darts for 501. The chance is minute.'], [1, 'But there IS one!']] },
  // Kapitel 7, der Pfeil ist gerettet
  { at: 'post', who: ['kalle', 'heinz'], lines: [[0, 'The building belongs to all of us now.'], [1, 'The loo and all?'], [0, 'Specially the loo, Harry.']] },
  { at: 'post', flag: 'versoehnt', who: ['mia', 'bruno'], lines: [[0, 'Crown SMILED! I saw him do it!'], [1, 'P’RAPS HE JUST NEEDED TO SNEEZE.']] },
  { at: 'post', flag: 'abschied', who: ['heinz', 'kalle'], lines: [[0, 'Reckon Victor’ll pop in again?'], [1, 'Door’s open. It just sticks.']] },
  { at: 'post', flag: 'rede', who: ['bruno', 'selma'], lines: [[0, '‘LAST ORDERS!’ WHAT A BEAUTIFUL SPEECH!'], [1, 'Two words. Yes.']] },
  { at: 'post', flag: 'toast', who: ['mia', 'kalle'], lines: [[0, 'To the ARROW! And to US!'], [1, 'That was two days ago, Mia.'], [0, 'Still counts!']], toast: true },
  { at: 'post', from: 1, who: ['mia', 'heinz'], lines: [[0, 'WHO writes a letter and doesn’t sign it?'], [1, 'Someone who’s had a long hard think.']] },
  { at: 'post', from: 1, who: ['bruno', 'kalle'], lines: [[0, 'THAT’S NOT MY HANDWRITING!'], [1, 'True. You can read it.']] },
  // Kapitel 8
  { at: 'stecker', who: ['selma', 'kalle'], lines: [[0, 'The holes are telling the truth.'], [1, 'Makes a change round here.']] },
  { at: 'stecker', who: ['mia', 'heinz'], lines: [[0, 'What did YOU do when the lights went out?'], [1, 'Swore.']] },
  { at: 'stecker', who: ['bruno', 'selma'], lines: [[0, 'A NIPPER! NINE DARTS! I CAN’T EVEN GET THREE!'], [1, 'I know. I keep the list.']] },
  // Kapitel 9
  { at: 'neun', who: ['heinz', 'kalle'], lines: [[0, 'Nine fourteen.'], [1, 'It’s only half seven, Harry.'], [0, 'Then, Charlie. Back then.']] },
  { at: 'neun', who: ['kalle', 'paul'], lines: [[0, 'Paul, you’re trembling.'], [1, 'It’s the tea.'], [0, 'You haven’t got any tea.']] },
  { at: 'neun', who: ['mia', 'selma'], lines: [[0, 'Someone SAW it and they’re saying NOTHING!'], [1, 'Some folk whisper a very long time.']] },
  // Kapitel 10
  { at: 'eintrag', who: ['heinz', 'mia'], lines: [[0, 'I’ve summat to say. In front of everyone.'], [1, 'I can SHOUT it for you!'], [0, 'That’s what worries me.']] },
  { at: 'eintrag', who: ['bruno', 'kalle'], lines: [[0, 'NINE PINS, AND I FORGED ’EM MYSELF!'], [1, 'The eighth one’s bent.'], [0, 'THAT’S CRAFTSMANSHIP!']] },
  { at: 'eintrag', who: ['paul', 'heinz'], lines: [[0, 'What do I wear on Friday?'], [1, 'Well, what you always wear.'], [0, 'There’s tomato on it.']] },
  // Danach
  { at: 'ende', who: ['heinz', 'paul'], lines: [[0, 'After you, Paul.'], [1, 'Say that again. Slowly.']] },
  { at: 'ende', who: ['selma', 'bruno'], lines: [[0, 'Nine pins, with minimal deviation.'], [1, 'EIGHTH ONE’S BENT. TELL NOBODY.']] },
  { at: 'ende', who: ['mia', 'kalle'], lines: [[0, 'All’s GOOD! Everyone’s HAPPY!'], [1, 'Except the loo door still sticks.']] },
  { at: 'ende', who: ['kron', 'heinz'], lines: [[0, 'Isn’t that honours board a bit wonky?'], [1, 'Everything’s wonky here. You’ll get used to it.']] }
];
