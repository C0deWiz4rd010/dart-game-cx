import type { Practice } from '../../game/ai/practice';
import type { Stake } from '../../game/career/feud';

/** Texte zum Erzrivalen. Namen von Figuren stehen nie mit Fürwort, nur in der ersten Person. */
export const feudDe = {
  title: 'Erzrivale',
  asks: (name: string) => `${name} fordert dich heraus`,
  intro: 'Drei Abende, wer zwei gewinnt, hat die Serie. Ablehnen kostet nichts.',
  /** So fordert jede Figur heraus. */
  challenge: {
    heinz: 'Zweimal war das jetzt knapp. Ich will wissen, woran ich bin. Drei Abende, du und ich.',
    mia: 'Schon wieder so knapp! Ich halt das nicht aus! Drei Abende, ja? Bitte!',
    kalle: 'Im eigenen Laden lass ich so was nicht offen. Drei Abende. Der Verlierer wischt den Tresen.',
    bruno: 'Zweimal gezittert. Drittes Mal ohne. Drei Abende, abgemacht?',
    selma: 'Die Datenlage ist unbefriedigend. Ich schlage eine Messreihe über drei Abende vor.',
    rex: 'Zweimal bist du mir zu nah gekommen. Das klären wir vor Publikum. Drei Abende.',
    paul: 'Du, das war beide Male Glück. Deins oder meins, das finden wir jetzt raus.',
    jule: 'Zwei Krimis reichen mir nicht. Ich will die ganze Staffel.',
    uwe: 'So kann ich nicht in den Feierabend. Drei Abende, dann ist Ruhe.',
    joerg: 'Ein Klavier trägt man auch nicht in einem Rutsch hoch. Drei Abende.',
    gerda: 'Knapp ist auch daneben, sagt man. Ich will es dreimal wissen.',
    ronny: 'Die Leute reden schon über uns. Geben wir ihnen drei Abende.',
    willi: 'In meinem Alter wartet man nicht auf die Revanche. Drei Abende, und zwar bald.',
    pia: 'Der Chat dreht durch! Das wird eine Serie. Drei Folgen, du und ich!',
    enno: 'Zweimal Gleichstand auf See heißt: weiterfahren. Drei Abende.',
    violetta: 'Zwei Vorstellungen, zweimal fast ausverkauft. Ich will die Trilogie.',
    buchhalter: 'Zweimal blieb ein Rest. Reste mag ich nicht. Drei Abende, dann geht es auf.',
    kron: 'Zweimal warst du nah dran. Das kommt sonst nicht vor. Drei Abende.'
  } as Record<string, string>,
  stake: 'Worum geht es?',
  stakes: {
    muenzen: ['100 Münzen', 'Beide legen 100 auf den Tisch, wer gewinnt, nimmt alles.'],
    trikot: ['Das Trikot', 'Wer verliert, trägt fünf Matches lang die Farben des anderen.'],
    tafel: ['Ein Satz an der Tafel', 'Wer verliert, schreibt etwas Peinliches an die Tafel. Fünf Matches bleibt es stehen.']
  } as Record<Stake, readonly [name: string, text: string]>,
  poor: 'Dafür reichen deine Münzen nicht.',
  accept: 'Annehmen',
  decline: 'Lieber nicht',
  evening: (n: number) => `${n + 1}. Abend`,
  score: (won: number, lost: number) => `Serie ${won}:${lost}`,
  waiting: (name: string, n: number) => `${n + 1}. Abend gegen ${name}: nach deinem nächsten Karriere-Match oder morgen.`,
  against: (name: string) => `Duell gegen ${name}`,
  next: (n: number, name: string) => `${n + 1}. Duellabend: ${name}`,
  about: (stake: Stake) => `Einsatz: ${feudDe.stakes[stake][0]}`,
  discard: (isLast: boolean) => ({ title: 'Duell aufgeben?', text: isLast ? 'Damit verlierst du die ganze Serie und deinen Einsatz. Lass es sonst einfach liegen, du kannst jederzeit weiterspielen.' : 'Der Abend zählt als verloren, die Serie geht danach weiter. Lass es sonst einfach liegen, du kannst jederzeit weiterspielen.', confirm: 'Aufgeben', cancel: 'Später weiter' }),
  /** Sagt die Figur selbst. Es muss zu `ai/practice.ts` passen. */
  practice: {
    doppel: ['Ich hab nur Doppel geworfen. Den ganzen Abend.', 'Letzter Pfeil, immer wieder. Meine Doppel sitzen jetzt.'],
    punkte: ['Ich hab die hohen Felder geübt. Das zählst du gleich mit.', 'Hundert Aufnahmen auf Punkte. Mal sehen, ob du mitkommst.'],
    ruhe: ['Ich hab geübt, ruhig zu bleiben. Kein Auf und Ab mehr.', 'Heute werf ich gleichmäßig. Hab ich trainiert.'],
    nerven: ['Wenn du gleich vor dem Ende stehst, bleib ich ruhig. Das hab ich geübt.', 'Ich hab geübt, unter Druck zu werfen. Komm ruhig ran.']
  } as Record<Practice, readonly string[]>,
  practised: {
    doppel: 'Hat Doppel geübt: trifft das Schlussdoppel etwas genauer',
    punkte: 'Hat Punkte geübt: wirft etwas genauer auf die hohen Felder',
    ruhe: 'Hat Ruhe geübt: schwankt nur halb so stark',
    nerven: 'Hat Druck geübt: wirft ruhiger, sobald du kurz vor dem Ende stehst'
  } as Record<Practice, string>,
  card: { record: 'Bilanz', average: 'Schnitt', last: 'Letzte Spiele', you: 'Du', won: 'gewonnen', lost: 'verloren', none: 'noch keine' },
  result: {
    kicker: 'Erzrivale',
    evening: (won: number, lost: number, name: string) => `Serie gegen ${name}: ${won}:${lost}`,
    won: (name: string) => `Serie gewonnen gegen ${name}!`,
    lost: (name: string) => `${name} gewinnt die Serie`,
    muenzen: { won: 'Der ganze Tisch gehört dir: 200 Münzen.', lost: 'Deine 100 Münzen sind weg.' },
    trikot: { won: (name: string) => `${name} trägt jetzt deine Farben, fünf Matches lang.`, lost: (name: string) => `Du trägst jetzt die Farben von ${name}, fünf Matches lang.` },
    tafel: { won: (name: string) => `${name} muss an die Tafel.`, lost: () => 'Kalle drückt dir die Kreide in die Hand.' },
    series: (won: number, lost: number) => `Serien gegeneinander: ${won}:${lost}`
  },
  pawn: {
    trikot: { mine: (name: string, left: number) => `Du trägst die Farben von ${name}, ${left === 1 ? 'nur noch ein Match' : `noch ${left} Matches`}.`, theirs: (name: string, left: number) => `${name} trägt deine Farben, ${left === 1 ? 'nur noch ein Match' : `noch ${left} Matches`}.` },
    tafel: { mine: (left: number) => `Dein Satz steht ${left === 1 ? 'nur noch ein Match' : `noch ${left} Matches`} an der Tafel.`, theirs: (name: string, left: number) => `Der Satz von ${name} steht ${left === 1 ? 'nur noch ein Match' : `noch ${left} Matches`} an der Tafel.` }
  },
  /** Was die Figur an die Tafel schreiben muss. `{ich}` ist der Name des Spielers. */
  theirs: {
    heinz: 'Fünfzig Jahre geübt und gegen {ich} verloren.',
    mia: 'Ich, Mia, war eine Minute lang still. Wegen {ich}.',
    kalle: 'Heute zahlt der Wirt. {ich} trifft besser.',
    bruno: 'Meine Hände haben gezittert. Die von {ich} nicht.',
    selma: 'Fehler in der Versuchsanordnung: {ich} unterschätzt.',
    rex: 'Autogramme gibt es heute bei {ich}.',
    paul: 'Es war kein Glück. {ich} kann das wirklich.',
    jule: 'Staffelfinale: {ich} gewinnt, ich putze die Scheibe.',
    uwe: 'Feierabend! {ich} hat mich nach Hause geschickt.',
    joerg: 'Falsch gehoben. {ich} hat mich sauber abgestellt.',
    gerda: 'Ich nehme alles zurück, was ich über {ich} gesagt habe.',
    ronny: 'Ich übe jetzt mit Klettverschluss. Danke, {ich}.',
    willi: 'Heute hat nur der Willi gezittert. {ich} nicht.',
    pia: 'Sendepause. {ich} hat mir den Stecker gezogen.',
    enno: 'Auf Grund gelaufen. Lotse war {ich}.',
    violetta: 'Der Applaus gehört heute {ich}.',
    buchhalter: 'Buchungsfehler zugunsten von {ich}. Leider korrekt.',
    kron: 'Eins zu null für {ich}. Das bleibt unter uns.'
  } as Record<string, string>,
  /** Und was du schreiben musst. */
  mine: ['{wer} trifft, ich zähle nur mit.', 'Ich dachte, die Scheibe hängt woanders. {wer} nicht.', 'Suche Zielwasser. {wer} hat noch welches.', 'Heute gelernt: nie gegen {wer} wetten.'],
  sign: (name: string) => `gez. ${name}`
};
