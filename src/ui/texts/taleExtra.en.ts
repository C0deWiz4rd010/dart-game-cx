import type { FigureId } from '../../game/characters/figures';

/** Was die Geschichte außerhalb der Szenen sagt: Rückblicke, Spuren und Worte nach einer Niederlage. */
export const taleExtraEn = {
  recap: 'The story so far',
  /** Zwei Sätze vor einer Szene, wenn man an einem anderen Tag weiterspielt. */
  recaps: {
    glas: 'Charlie needs ten thousand coins, or the Arrow gets turned into a lounge. You’ve beaten Harry with the house darts, so now you’re throwing for everyone.',
    dunkel: 'There’s an egg jar on the bar to save the Arrow. Everyone’s dropped something in, you included.',
    aufbruch: 'Silver and Partners cut off the Arrow’s power. Mia turned it into a candlelight contest, and you won it.',
    moin: 'The first 640 coins are in the jar. To get more, you’ll have to leave the Arrow, starting down at the harbour.',
    post: 'On Saturdays there’s a big pot on the table at the Salty Ghost. You’ve beaten George, so that just leaves the landlord.',
    topf: 'The firm tried to bribe Enoch to make sure you lost. He told you all about it, and then you played.',
    blasmusik: 'With the pot from the Salty Ghost, the jar’s slowly filling up. The firm’s envelope said, ‘Beer tent, table nine.’',
    angebot: 'Old Wally lost, pensioner’s discount and all. Now the way’s clear to the man in the grey suit at table nine.',
    vorhang: 'The firm tried to buy you with eight thousand coins and a Clause 14. You chose to play Violet in the spotlight instead.',
    banner: 'Violet gave you the takings from the beer tent. The Accountant let slip that the firm now pays for the Town Hall, and for Rex too.',
    vertrag: 'The firm seized your darts, and Rex quietly lent you his. Ronnie’s beaten, and Rex is next.',
    heimsieg: 'Rex was meant to beat you for the firm and never set foot in the Arrow again. You settled it at the board.',
    nerven: 'You beat Rex at the Town Hall and got his place at Crown Palace. First, though, you’re to see Dr Frost.',
    drahtseil: 'Dr Frost talked statistics at you the whole time you were throwing. You won anyway.',
    partner: 'The firm only buys pubs with old dartboards, and Harry’s gone funny about it. You beat the Accountant in the qualifier.',
    beichte: 'The man behind Silver and Partners is Victor Crown, five times Crown champion. He wants your board, and Harry seems to know why.',
    neundarter: 'Harry’s owned up: in 1994 little Victor threw nine perfect darts, and nobody believed him. You’ve just beaten him in the final.',
    zuhause: 'Victor Crown lost and paid what you were still short. The Arrow belongs to all of you now.'
  } as Record<string, string>,
  clue: {
    title: 'Clue',
    find: 'Go looking',
    pick: 'Look',
    /** Der Streifen im Raum führt auf Tippen hin. */
    lead: 'Tap and I’ll take you',
    hints: {} as Record<string, string>
  },
  lost: {
    /** Nach der ersten Niederlage redet der Gegner, je Match. */
    rival: {
      auswahl: 'Not bad. Mind you, I’ve only had a forty-year head start.',
      kerzen: 'Ha! In the dark I’m a CAT! Come on, again!',
      boden: 'Balance first, then doubles. I’ll hold the chair for you.',
      flut: 'Tide’s out. Happens. It’ll come back in.',
      kante: 'See. You get nowt for free round here.',
      rabatt: 'Young pup! My discount runs till I’m a hundred.',
      samt: 'Gloriously flopped, my dear! The audience demands an encore!',
      vorkampf: 'I WON? Hang on, did anyone film that?',
      hauptkampf: 'That was for show. Round two’s for real, yeah?',
      glanz: 'Well? Can someone like that be bought?',
      puls: 'A hundred and seventy. Your pulse, not your score. From the top again, please.',
      quali: 'The result is within expectations. Regrettably, I have to say.',
      finale: 'Is that it? I had hoped for more.',
      heinzMatch: 'Rosie would’ve given you a slice of cake about now. Right, on we go.',
      miaMatch: 'Pssst. I won. Ever so quietly. That really hurts.',
      kalleMatch: 'Ah well. Open wide, then. Or have another throw.',
      brunoMatch: 'HA! DOUBLE rhymes with TROUBLE! Again!',
      selmaMatch: 'Trial one: failed. That is precisely why one repeats trials.',
      rexMatch: 'Even Reginald wins sometimes. Didn’t see that coming. Another?',
      lotteMatch: 'I’ve waited thirty-two years for this. I can manage one more round.'
    } as Record<string, string>,
    /** Ab der zweiten meldet sich deine Ecke. */
    corner: {
      heinz: ['Have a sip. The board’s not going anywhere.', 'In 1987 I lost nine on the trot. By the tenth, the other bloke was tired.'],
      mia: ['That was pure LUCK! Really horrible luck!', 'I was counting: you lost more nicely than they won!'],
      kalle: ['Losing’s thirsty work. And after a drink you start hitting again.', 'Nobody’s ever given up at the Arrow. Just forgotten to pay, now and then.'],
      enno: ['Headwind. Carry on.', 'Never capsized, never been to sea.'],
      violetta: ['Every great premiere went wrong, my dear. It’s the second night that counts.', 'Chin up, or your hat won’t sit straight!'],
      rex: ['I lose too. I just call it something else.', 'Fix your hair, smile, go again.'],
      selma: ['Your spread is getting smaller. You just haven’t noticed yet.', 'Three breaths, then attempt number two. I’m taking minutes.']
    } as Partial<Record<FigureId, readonly string[]>>,
    anyone: ['Chin up. The next leg’s yours.', 'Deep breath, and from the top.'],
    line: (name: string, text: string) => `${name}: ‘${text}’`,
    mercy: (name: string) => `${name} will throw a bit worse next time.`
  }
};
