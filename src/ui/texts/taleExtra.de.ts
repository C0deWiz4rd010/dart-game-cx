import type { FigureId } from '../../game/characters/figures';

/** Was die Geschichte außerhalb der Szenen sagt: Rückblicke, Spuren und Worte nach einer Niederlage. */
export const taleExtraDe = {
  recap: 'Was bisher geschah',
  /** Zwei Sätze vor einer Szene, wenn man an einem anderen Tag weiterspielt. */
  recaps: {
    glas: 'Kalle soll zehntausend Taler auftreiben, sonst wird aus dem Pfeil eine Lounge. Du hast Heinz mit den Hausdarts geschlagen und wirfst jetzt für alle.',
    dunkel: 'Auf dem Tresen steht ein Gurkenglas für die Rettung des Pfeils. Jeder hat etwas hineingeworfen, du auch.',
    aufbruch: 'Das Kontor hat dem Pfeil den Strom abgedreht. Mia machte daraus ein Kerzenturnier, und du hast es gewonnen.',
    moin: 'Die ersten 640 Taler sind im Glas. Um mehr zu holen, müsst ihr raus aus dem Pfeil, zuerst an den Hafen.',
    post: 'Im Klabauter liegt samstags ein großer Topf auf dem Tisch. Jörg hast du geschlagen, fehlt noch der Wirt.',
    topf: 'Das Kontor wollte Enno bestechen, damit ihr verliert. Er hat es dir erzählt, und dann habt ihr gespielt.',
    blasmusik: 'Mit dem Topf aus dem Klabauter wird das Glas langsam voll. Auf dem Umschlag vom Kontor stand: „Festzelt, Tisch neun“.',
    angebot: 'Opa Willi hat trotz Altersrabatt verloren. Jetzt ist der Weg frei zu dem Mann im grauen Anzug an Tisch neun.',
    vorhang: 'Das Kontor wollte dich mit achttausend Talern und einem Punkt 14 kaufen. Du hast lieber im Scheinwerferlicht gegen Violetta gespielt.',
    banner: 'Im Festzelt hat Violetta euch die Abendkasse überlassen. Der Buchhalter verriet, dass das Kontor jetzt die Stadthalle bezahlt und Rex gleich mit.',
    vertrag: 'Das Kontor hat deine Darts beschlagnahmt, und Rex hat dir heimlich seine geliehen. Ronny ist geschlagen, als Nächster kommt Rex.',
    heimsieg: 'Rex sollte dich für das Kontor schlagen und nie wieder in den Pfeil gehen. Ihr habt die Sache an der Scheibe geklärt.',
    nerven: 'In der Stadthalle hast du Rex geschlagen und seinen Platz im Kronenpalast geerbt. Vorher sollst du zu Dr. Frost.',
    drahtseil: 'Dr. Frost hat dich beim Spielen mit Statistik vollgeredet. Gewonnen hast du trotzdem.',
    partner: 'Das Kontor kauft nur Kneipen mit alten Dartscheiben, und Heinz guckt dabei komisch. In der Qualifikation hast du den Buchhalter geschlagen.',
    beichte: 'Hinter dem Kontor steckt Viktor Kron, fünfmal Kronenmeister. Er will eure Scheibe, und Heinz weiß offenbar, warum.',
    neundarter: 'Heinz hat gestanden: 1994 warf der kleine Viktor neun perfekte Darts, und keiner glaubte ihm. Gerade hast du ihn im Finale geschlagen.',
    zuhause: 'Viktor Kron hat verloren und bezahlt, was euch noch fehlte. Der Pfeil gehört jetzt euch allen.'
  } as Record<string, string>,
  clue: {
    title: 'Spur',
    find: 'Suchen gehen',
    pick: 'Ansehen',
    /** Der Streifen im Raum führt auf Tippen hin. */
    lead: 'Tippen: führ mich hin',
    hints: {} as Record<string, string>
  },
  lost: {
    /** Nach der ersten Niederlage redet der Gegner, je Match. */
    rival: {
      auswahl: 'Nicht schlecht. Aber ich hab ja auch nur vierzig Jahre Vorsprung.',
      kerzen: 'Ha! Im Dunkeln bin ich eine KATZE! Komm, noch mal!',
      boden: 'Erst das Gleichgewicht, dann das Doppel. Ich halt dir den Stuhl fest.',
      flut: 'Ebbe. Passiert. Kommt auch wieder Flut.',
      kante: 'Siehst du. Geschenkt gibt es hier nichts.',
      rabatt: 'Junges Gemüse! Mein Rabatt läuft übrigens bis hundert.',
      samt: 'Wundervoll gescheitert, mein Schatz! Das Publikum will eine Zugabe!',
      vorkampf: 'Ich hab GEWONNEN? Warte, hat das jemand gefilmt?',
      hauptkampf: 'Das war Show. Die zweite Runde wird echt, ja?',
      glanz: 'Und? Lässt sich so einer kaufen?',
      puls: 'Hundertsiebzig. Der Puls, nicht die Punkte. Bitte noch einmal von vorn.',
      quali: 'Das Ergebnis liegt im Rahmen der Erwartung. Leider, muss ich sagen.',
      finale: 'Das war es schon? Ich hatte mir mehr davon erhofft.',
      heinzMatch: 'Rosi hätte dir jetzt ein Stück Kuchen gegeben. Also, weiter.',
      miaMatch: 'Pssst. Gewonnen. Ganz leise. Das tut richtig weh.',
      kalleMatch: 'Tja. Dann mach mal den Mund auf. Oder wirf noch mal.',
      brunoMatch: 'HA! Doppel reimt sich auf Stoppel! Noch mal!',
      selmaMatch: 'Versuch eins: gescheitert. Genau dafür wiederholt man Versuche.',
      rexMatch: 'Sogar Reinhold gewinnt. Das hätte ich nicht gedacht. Noch eins?',
      lotteMatch: 'Zweiunddreißig Jahre warte ich darauf. Da schaffe ich auch noch eine Runde.'
    } as Record<string, string>,
    /** Ab der zweiten meldet sich deine Ecke. */
    corner: {
      heinz: ['Trink einen Schluck. Die Scheibe ist gleich noch da.', 'Ich hab 1987 neunmal hintereinander verloren. Beim zehnten Mal war der andere müde.'],
      mia: ['Der hat nur GLÜCK gehabt! Ganz ekliges Glück!', 'Ich hab mitgezählt: Du hast schöner verloren als er gewonnen hat!'],
      kalle: ['Verlieren macht durstig. Und danach trifft man wieder.', 'Im Pfeil hat noch keiner aufgegeben. Nur manchmal die Rechnung vergessen.'],
      enno: ['Gegenwind. Weiter.', 'Wer nie kentert, war nie draußen.'],
      violetta: ['Jede große Premiere ging schief, mein Schatz. Die zweite Vorstellung ist die gute.', 'Kopf hoch, der Hut muss gerade sitzen!'],
      rex: ['Ich verliere auch. Ich nenne es nur anders.', 'Haare richten, lächeln, noch mal.'],
      selma: ['Die Streuung wird kleiner. Sie merken es nur noch nicht.', 'Drei Atemzüge, dann Versuch Nummer zwei. Ich führe Protokoll.']
    } as Partial<Record<FigureId, readonly string[]>>,
    anyone: ['Kopf hoch. Das nächste Leg gehört dir.', 'Einmal durchatmen und noch mal von vorn.'],
    line: (name: string, text: string) => `${name}: „${text}“`,
    mercy: (name: string) => `${name} wird beim nächsten Mal ein bisschen schwächer werfen.`
  }
};
