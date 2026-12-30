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

const TIE = 'Bei Gleichstand gibt es ein Stechen: je ein Dart, der nächste am Bull gewinnt.';

const outs = {
  single: 'Einfach-Out: Der letzte Dart darf überall sitzen, Hauptsache der Rest geht genau auf.',
  double: 'Doppel-Out: Der letzte Dart muss ein Doppel sein, also der schmale Ring ganz außen oder die Mitte des Bull.',
  master: 'Master-Out: Der letzte Dart muss ein Doppel oder ein Triple sein.'
} as const;

const x01 = (format?: MatchFormat): Guide => {
  const start = format?.start ?? 501;
  const out = format?.out ?? 'double';
  return {
    goal: `Spiel deine ${start} Punkte genau auf null, bevor es jemand anderes schafft.`,
    how: [
      'Jede Aufnahme hat drei Darts. Was du triffst, wird von deinem Rest abgezogen.',
      ...(format?.in === 'double' ? ['Doppel-In: Erst nach deinem ersten Doppel zählen deine Punkte.'] : []),
      format ? outs[out] : 'Beim Schluss gibt es drei Regeln: Einfach-Out (irgendein Feld), Doppel-Out (nur ein Doppel) und Master-Out (Doppel oder Triple).',
      out === 'single' ? 'Wirfst du mehr, als übrig ist, hast du dich überworfen: Die Aufnahme zählt nicht.' : 'Wirfst du zu viel oder bleibt 1 übrig, hast du dich überworfen: Die Aufnahme zählt nicht und du stehst wieder beim alten Rest.'
    ],
    end: 'Wer zuerst genau auf null steht, gewinnt das Leg. Wie viele Legs man braucht, steht vor dem Match fest.',
    tips: [
      'Zum Punkten auf die Triple 20 oder Triple 19 zielen. Neben der 20 liegen nur die 1 und die 5.',
      ...(out === 'single' ? [] : ['Stell dir einen geraden Rest. 32 ist ideal: Doppel 16, und wer knapp die einfache 16 trifft, hat Doppel 8.']),
      'Ab 170 zeigt dir die Scheibe den Weg: Golden gefüllt ist das nächste Feld, golden umrandet kommt danach. Gestrichelte Felder gehen genauso.'
    ]
  };
};

const list: Record<Exclude<ModeId, 'x01'>, Guide> = {
  countup: {
    goal: 'Sammle in acht Runden so viele Punkte wie möglich.',
    how: ['Jeder Treffer zählt: einfach, Doppel zweifach, Triple dreifach.', 'Überwerfen gibt es nicht.'],
    end: `Nach acht Aufnahmen gewinnt die höchste Summe. ${TIE}`,
    tips: ['Triple 20 bringt am meisten, nämlich 60.', 'Streuen deine Darts stark, ist die linke untere Seite mit 16, 7, 19 sicherer.']
  },
  cricket: {
    goal: 'Schließ die Zahlen 15 bis 20 und das Bull, und lieg dabei nach Punkten nicht hinten.',
    how: [
      'Drei Marken schließen eine Zahl. Einfach ist eine Marke, Doppel zwei, Triple drei.',
      'Hast du eine Zahl zu und jemand anderes noch nicht, bringt dir jeder weitere Treffer dort Punkte.',
      'Beim Bull zählt der äußere Ring eine Marke, die Mitte zwei. Alle anderen Zahlen zählen nichts.'
    ],
    end: 'Es gewinnt, wer alles geschlossen hat und mindestens so viele Punkte hat wie alle anderen.',
    lights: 'Offene Zahlen leuchten hell. In deiner Farbe leuchtet, was dir noch Punkte bringt.',
    tips: ['Fang mit der 20 an, dann der 19: Sie bringen die meisten Punkte.', 'Liegst du vorn, schließ Zahlen. Liegst du hinten, sammle Punkte.']
  },
  clock: {
    goal: 'Triff 1 bis 20 der Reihe nach und zum Schluss das Bull.',
    how: ['Jeder Treffer auf die verlangte Zahl zählt, egal ob einfach, Doppel oder Triple.', 'Auch ein Doppel oder Triple bringt dich nur eine Zahl weiter.'],
    end: 'Wer zuerst das Bull trifft, ist fertig. Allein zählt, wie wenige Darts du brauchst.',
    lights: 'Hell leuchtet die Zahl, die du brauchst.',
    tips: ['Ziel auf das breite Feld zwischen Triple und Doppel. Dort ist am meisten Platz.']
  },
  finish: {
    goal: 'Löse zehn Finish-Aufgaben, die immer schwerer werden.',
    how: ['Für jede Aufgabe hast du eine Aufnahme, also drei Darts.', 'Der letzte Dart muss ein Doppel sein.', 'Überwirfst du dich, ist die Aufgabe vorbei.'],
    end: 'Nach der zehnten Aufgabe steht fest, wie viele du geschafft hast.',
    tips: ['Die ersten beiden Aufgaben gehen mit einem Dart, die letzten brauchen alle drei.', 'Der Vorschlag neben der Scheibe zeigt dir einen Weg.']
  },
  challenge: {
    goal: 'Triff das angesagte Feld, dann kommt sofort das nächste. Wie lang wird deine Serie?',
    how: ['Für jedes Feld hast du 45 Sekunden und höchstens neun Darts.', 'Nach einem Treffer beginnen Zeit und Darts von vorn.'],
    end: 'Das erste verpasste Feld beendet die Serie.',
    tips: ['Nutz die ersten Darts, um dich heranzutasten.', 'Lieber ruhig zielen, 45 Sekunden sind länger, als sie sich anfühlen.']
  },
  practice: {
    goal: 'Wirf dich warm, so lange du magst.',
    how: ['Es gibt kein Ziel, keinen Gegner und keine Wertung.'],
    end: 'Du hörst auf, wann du willst.',
    tips: ['Such dir eine Zahl und bleib dabei. So merkst du, ob du eher zu hoch oder zu tief wirfst.', 'Probier hier eine andere Wurfhilfe aus, sie steht in den Optionen.']
  },
  drill: {
    goal: 'Eine Übung aus Lottes Trainingsecke. Je besser du bist, desto mehr Sterne gibt es.',
    how: ['Sechs Übungen, eine für jede Fertigkeit.', 'Was zählt, steht auf der Karte der Übung.'],
    end: 'Nach der Übung siehst du deine Sterne und was die Fertigkeit gewonnen hat.',
    tips: ['Lotte sagt dir, was dir gerade am meisten bringt.']
  },
  cutthroat: {
    goal: 'Cricket andersherum: Punkte sind schlecht. Schließ alles und hab dabei die wenigsten.',
    how: [
      'Drei Marken schließen 15 bis 20 und das Bull. Einfach ist eine Marke, Doppel zwei, Triple drei.',
      'Triffst du eine Zahl weiter, die du schon zuhast, bekommen alle Punkte, bei denen sie noch offen ist.'
    ],
    end: 'Es gewinnt, wer alles geschlossen und die wenigsten Punkte hat.',
    lights: 'Offene Zahlen leuchten hell. In deiner Farbe leuchtet, womit du anderen noch Punkte geben kannst.',
    tips: ['Schließ zuerst die 20 und die 19, dort tut es am meisten weh.', 'Drück dem Punkte auf, der am besten dasteht.']
  },
  shanghai: {
    goal: 'In Runde 1 zählt nur die 1, in Runde 2 nur die 2, und so weiter bis zur 7.',
    how: ['Einfach, Doppel und Triple der Rundenzahl bringen Punkte, alles andere nichts.', 'Einfach, Doppel und Triple in einer Aufnahme sind ein Shanghai: Du gewinnst sofort!'],
    end: `Sonst gewinnt nach sieben Runden die höchste Summe. ${TIE}`,
    lights: 'Es leuchtet die Zahl dieser Runde.',
    tips: ['Die späten Runden bringen am meisten.', 'Sitzen schon zwei verschiedene Ringe, ziel auf den dritten.']
  },
  split: {
    goal: 'Neun Runden, jede mit einem anderen Ziel. Wer es ganz verfehlt, verliert die Hälfte.',
    how: ['Alle beginnen mit 40 Punkten.', 'Die Ziele: 15, 16, ein Doppel, 17, 18, ein Triple, 19, 20 und das Bull.', 'Treffer aufs Ziel zählen dazu. Triffst du es mit keinem der drei Darts, werden deine Punkte halbiert.'],
    end: `Nach neun Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Es leuchtet alles, was in dieser Runde zählt.',
    tips: ['Ein sicherer Treffer rettet dich, danach darfst du riskieren.', 'Beim Doppel und beim Triple reicht irgendeines. Nimm die Seite, die dir liegt.']
  },
  killer: {
    goal: 'Mach dich scharf und nimm den anderen ihre fünf Leben.',
    how: [
      'Jeder hat eine eigene Zahl. Drei Marken darauf machen dich scharf, ein Doppel zählt zwei, ein Triple drei.',
      'Bist du scharf, kostet jeder Treffer auf eine fremde Zahl dort ein Leben, Doppel zwei, Triple drei.',
      'Wer nicht beginnt, hat schon eine Marke.'
    ],
    end: `Wer zuletzt noch Leben hat, gewinnt. Nach 15 Runden zählen die meisten Leben. ${TIE}`,
    lights: 'Jede Zahl leuchtet in der Farbe ihres Besitzers.',
    tips: ['Ein Triple auf die eigene Zahl macht dich mit einem Dart scharf.', 'Nimm zuerst den aufs Korn, der selbst schon scharf ist.']
  },
  highscore: {
    goal: 'Sieben Aufnahmen, nur deine drei besten zählen.',
    how: ['In jeder Aufnahme zählen alle Punkte zusammen.', 'Deine drei höchsten Aufnahmen ergeben das Ergebnis.'],
    end: `Nach sieben Aufnahmen gewinnt die höchste Summe. ${TIE}`,
    tips: ['Schlechte Aufnahmen kosten nichts. Also volles Risiko auf die Triple 20!']
  },
  runner: {
    goal: 'Triff die Zahl, auf der das Licht steht, wenn dein Dart einschlägt.',
    how: ['Volltreffer bringen 20 Punkte, im Doppel 40, im Triple 60.', 'Eine Zahl daneben gibt noch 5, im Doppel 10, im Triple 15.', 'Das Licht wird jede Runde schneller und wechselt die Richtung.'],
    end: `Nach acht Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Das wandernde Licht ist dein Ziel.',
    tips: ['Dein Dart braucht Zeit. Ziel ein Feld voraus und warte, bis das Licht kommt.', 'Such dir eine Stelle aus, statt dem Licht hinterherzulaufen.']
  },
  memory: {
    goal: 'Merk dir die Folge der Lichter und wirf die Zahlen, nach denen gefragt wird.',
    how: ['Die erste Folge hat drei Zahlen, jede Runde kommt eine dazu.', 'Danach wird nach drei Stellen gefragt, je Dart eine.', 'Richtig bringt 20 Punkte, im Doppel 40, im Triple 60. Die Nachbarzahl gibt noch 5.'],
    end: `Nach sechs Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Jede Zahl leuchtet etwa eine Sekunde. Wirfst du früher, ist die Vorführung vorbei.',
    tips: ['Sprich die Zahlen leise mit.', 'Merk dir die Stelle auf der Scheibe statt der Zahl, zum Beispiel „oben, links, unten“.']
  },
  territory: {
    goal: 'Erobere mehr Zahlen der Scheibe als alle anderen.',
    how: [
      'Ein Treffer auf eine freie Zahl nimmt sie ein. Doppel zählt zwei, Triple drei: So hoch wird ihre Mauer, höchstens drei.',
      'Fremde Zahlen musst du erst einreißen, jeder Treffer nimmt so viel Mauer weg, wie er zählt.',
      'Das Bull nimmt sich die nächste freie Zahl. Ist keine mehr frei, stärkt es deine schwächste Mauer.',
      'Wer beginnt, besitzt schon die 20 und die 3.'
    ],
    end: `Nach acht Runden gewinnt, wem die meisten Zahlen gehören. ${TIE}`,
    lights: 'Jede Zahl leuchtet in der Farbe ihres Besitzers. Je mehr davon leuchtet, desto höher die Mauer.',
    tips: ['Am Anfang freies Land nehmen, am Ende fremde Zahlen mit niedriger Mauer knacken.', 'Ein Triple auf eine freie Zahl steht gleich mit voller Mauer da.']
  },
  tictac: {
    goal: 'Nimm drei Felder in einer Reihe ein, wie bei Tic-Tac-Toe.',
    how: [
      'Die Scheibe ist in neun Felder geteilt, in der Mitte liegt das Bull.',
      'Drei Marken nehmen ein Feld ein. Einfach ist eine Marke, Doppel zwei, Triple drei. Das äußere Bull zählt zwei, die Mitte drei.',
      'Wer nicht beginnt, hat schon eine Marke in der Mitte.'
    ],
    end: `Drei in einer Reihe gewinnen sofort. Sonst zählt nach zwölf Runden, wer mehr Felder hat. ${TIE}`,
    lights: 'Eingenommene Felder leuchten in der Farbe des Besitzers. Violett trennt die freien Felder.',
    tips: ['Die Mitte gehört zu vier Reihen, sie ist am meisten wert.', 'Hat jemand zwei in einer Reihe, nimm das dritte Feld selbst.']
  },
  bomb: {
    goal: 'Alle zusammen gegen die Uhr: Trennt die Drähte und entschärft so viele Bomben wie möglich.',
    how: [
      'Triff den goldenen Draht. Ist er durch, leuchtet der nächste.',
      'Ein roter Draht kostet fünf Sekunden. Bull und dunkle Zahlen kosten nichts.',
      'Jeder Draht und jede Bombe bringen Zeit zurück, aber immer weniger.'
    ],
    end: 'Ihr habt 60 Sekunden, die nur beim Zielen laufen. Am Ende zählen die durchtrennten Drähte.',
    lights: 'Gold ist dran, Rot ist gefährlich.',
    tips: ['Die ersten Drähte sind drei Zahlen breit: in die Mitte zielen.', 'Schaut schon beim Werfen, welcher Draht als Nächstes kommt.']
  },
  jackpot: {
    goal: 'Füll deinen Topf und sichere ihn, bevor du Rot triffst.',
    how: [
      'Der erste Dart zählt einfach, der zweite doppelt, der dritte dreifach.',
      'Vor jedem Dart werden mehr Zahlen rot: vier, dann acht, dann zwölf.',
      'Rot oder daneben: Der Topf ist weg und wandert in den Jackpot.',
      'Das Bull holt den Jackpot in deinen Topf. Er beginnt bei 50.'
    ],
    end: `Mit dem Knopf „sichern“ hörst du rechtzeitig auf, nach dem dritten Dart ist der Topf von selbst sicher. Nach acht Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Rote Zahlen sind gesperrt. Leuchtet das Bull, lohnt sich der Jackpot.',
    tips: ['Ein guter erster Dart ist schnell gesichert. Weitermachen lohnt sich, wenn um dein Ziel wenig Rot liegt.', 'Liegst du vorn, sichere früher.']
  },
  lucky: {
    goal: 'Jede Runde gilt eine neue Regel. Hol das Beste heraus!',
    how: ['Die Regel steht vor dem ersten Dart da und gilt für alle gleich.', 'Zum Beispiel: Doppel zählt vierfach, nur gerade Zahlen, die 1 zählt 20, der dritte Dart dreifach.'],
    end: `Nach acht Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Was diese Runde besonders viel zählt, leuchtet.',
    tips: ['Lies erst die Regel, dann ziel. Bei „Verkehrt“ ist die 1 plötzlich Gold wert.', 'Bei „Gleiche Zahl dreifach“ dreimal dieselbe Zahl werfen.']
  },
  ladder: {
    goal: 'Lauf als Erster über 40 Felder ins Ziel.',
    how: [
      'Welche Zahl du triffst, ist egal, nur der Ring zählt: einfach ein Schritt, Doppel zwei, Triple drei, äußeres Bull vier, Mitte fünf.',
      'Leitern bringen dich hoch: 5 auf 13, 11 auf 22, 18 auf 27, 29 auf 36.',
      'Rutschen werfen dich zurück: 9 auf 2, 16 auf 8, 24 auf 15, 32 auf 20, 38 auf 28.',
      'Wer nicht beginnt, startet auf Feld 4.'
    ],
    end: `Wer Feld 40 erreicht, gewinnt. Nach 15 Runden gewinnt, wer am weitesten ist. ${TIE}`,
    lights: 'Grün ist eine Leiter, Rot eine Rutsche. Die Felder laufen erst außen, dann innen einmal um die Scheibe.',
    tips: ['Zähl vor dem Wurf: Fehlen zwei Schritte bis zur Leiter, ziel aufs Doppel.', 'Steht eine Rutsche direkt vor dir, überspring sie mit Doppel oder Triple.']
  },
  echo: {
    goal: 'Fang mehr Nachtfalter als alle anderen. Sie sitzen auf der dunklen Scheibe, und nur das Echo verrät, wo.',
    how: [
      'Triffst du die falsche Zahl, sagt das Echo, wie viele Felder du daneben lagst, links oder rechts herum.',
      'Triffst du seine Zahl, bringt das 20 Punkte, im Doppel 40, im Triple 60. Dann sitzt schon der nächste irgendwo.',
      'Das Bull bringt keine Punkte, aber fünf Felder leuchten grün: In einem davon sitzt er.',
      'Echos bleiben stehen, auch bis zu deiner nächsten Aufnahme. Jeder jagt seinen eigenen Falter.'
    ],
    end: `Nach sechs Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Rot heißt höchstens zwei Felder daneben, Gold höchstens fünf, Violett weiter weg.',
    tips: ['Nach dem ersten Echo gibt es nur zwei Verstecke. Wirf auf eines davon, dann weißt du auch das andere.', 'Triff die breite Fläche. Erst wenn du sicher bist, lohnt das Triple.']
  },
  fuse: {
    goal: 'Hol dir die teuren Zahlen, bevor sie ausgehen.',
    how: ['Jede Zahl zählt nur einmal, für alle zusammen. Danach ist ihre Lampe aus.', 'Doppel und Triple zählen wie immer.', 'Wer eine dunkle Zahl trifft, verliert 10 Punkte.', 'Das Bull weckt drei Lampen wieder auf, meist die teuren. Punkte bringt es keine.'],
    end: `Nach sieben Runden oder wenn alles dunkel ist. Die letzte Lampe bringt 50 Punkte extra. ${TIE}`,
    lights: 'Gold leuchtet, was noch zählt.',
    tips: ['Fang mit dem Triple der 20 an, die ist als Erste weg.', 'Ist alles Teure dunkel, weck es mit dem Bull und nimm es dir gleich selbst.']
  },
  bite: {
    goal: 'Sammle Punkte und saug sie den anderen wieder ab.',
    how: ['Alle Felder zählen wie immer.', 'Drei Zahlen leuchten rot und wechseln jede Runde. Triffst du eine, holst du dir dazu 20 Punkte vom Reichsten, im Doppel 40, im Triple 60.', 'Das Bull ist Knoblauch: Bis zu deiner nächsten Aufnahme kann dich niemand beißen.', 'In der letzten Runde dämmert es: Bisse bringen nur noch die Hälfte, und wer begonnen hat, trägt Knoblauch.'],
    end: `Nach acht Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Rot sind die Bissstellen, Grün ist der Knoblauch.',
    tips: ['Wer vorn liegt, sollte mit dem letzten Dart ans Bull denken.', 'Ein Biss zählt doppelt: Du bekommst, was der andere verliert.']
  },
  spin: {
    goal: 'Sammle in acht Aufnahmen so viele Punkte wie möglich, während der Zahlenring wandert.',
    how: ['Es zählt die Zahl, die gerade über dem Feld steht, nicht die gewohnte.', 'Der Ring dreht sich vor jeder Aufnahme, ab der fünften Runde nach jedem Dart.', 'Doppel, Triple und Bull zählen wie immer.'],
    end: `Nach acht Runden gewinnt die höchste Summe. ${TIE}`,
    tips: ['Such vor jedem Wurf die 20. Links und rechts davon stehen weiter die 5 und die 1.', 'Das Bull dreht sich nicht mit. Wenn dir schwindlig wird, ziel dorthin.']
  },
  boss: {
    goal: 'Schlag den DART-O-MAT in acht Runden nach Punkten.',
    how: [
      'Jeder Treffer zählt normal, die Leuchtzahl zählt vierfach.',
      'Der Automat trickst, sagt es aber vorher an. Es gilt immer für beide.',
      'Stromausfall: Das Licht geht nach anderthalb Sekunden aus. Merk dir die Zahl.',
      'Vertauschte Lampen: Es zählt die Zahl genau gegenüber.',
      'Zeitdruck: Für jeden Dart bleiben nur wenige Sekunden.'
    ],
    end: `Nach acht Runden gewinnt die höchste Summe. ${TIE}`,
    lights: 'Es leuchtet die Zahl, die vierfach zählt, außer der Automat vertauscht die Lampen.',
    tips: ['Ein einfacher Treffer auf die Leuchtzahl bringt oft mehr als ein Triple woanders.', 'Bei Zeitdruck das breite Feld nehmen, nicht das Triple.']
  }
};

const [hits, triples, doubles] = STAR_STEPS.map(({ goal }) => goal);

/** Regeln zum Nachlesen, für jedes Spiel nach demselben Muster. */
export const guideEn: Text<typeof guideDe> = {
  now: 'Dein Spiel gerade',
  all: 'Alle Spiele nachschlagen',
  rules: (name: string) => `Regeln: ${name}`,
  parts: { goal: 'Ziel', how: 'So wird gezählt', end: 'Schluss', lights: 'Das leuchtet', tips: 'Tipps' },
  of: (mode: ModeId, format?: MatchFormat): Guide => (mode === 'x01' ? x01(format) : list[mode]),
  board: {
    title: 'Die Scheibe',
    rows: [
      ['Einfach', 'Die großen Flächen zählen so viel, wie außen an der Zahl steht.'],
      ['Doppel', 'Der schmale Ring ganz außen zählt zweifach.'],
      ['Triple', 'Der schmale Ring in der Mitte zählt dreifach. Triple 20 ist mit 60 das wertvollste Feld.'],
      ['Bull', 'Der äußere Ring zählt 25. Die Mitte zählt 50 und gilt als Doppel.']
    ] as const
  },
  stars: {
    title: 'Sterne an den Zahlen',
    text: 'Triffst du eine Zahl oft genug, bekommt sie neben der Scheibe Sterne. Sie zeigen, wo du sicher bist. An den Punkten ändern sie nichts.',
    steps: [
      ['Bronze', `${hits} Treffer auf die Zahl`],
      ['Silber', `dazu ${triples} Triple`],
      ['Gold', `dazu ${doubles} Doppel, auf die du gezielt hast`]
    ] as const,
    bull: 'Beim Bull zählen für Silber und Gold Treffer genau in die Mitte.',
    pay: (i: number): string => `+${RANK_COINS[i]} Münzen, +${RANK_XP[i]} Erfahrung`,
    best: 'So steht es bei dir',
    none: 'Du hast noch keinen Stern. Der erste kommt nach zehn Treffern auf dieselbe Zahl.',
    where: 'Alle Zahlen findest du in der Statistik unter „Würfe“. In den Optionen kannst du die Sterne ausschalten.'
  },
  /** Was es neben dem Werfen gibt. Geheimnisse bleiben geheim. */
  world: {
    title: 'Rund um den Pfeil',
    steps: [
      ['Orte', '„Reingehen“ führt in die Kneipe, „Wohin?“ von dort überall hin. Die Spielhalle ist immer offen, Hafen und Festzelt kommen mit dem Verein dazu, die Stadthalle mit der Stadtmeisterschaft, der Kronenpalast nach deinem ersten Pokal.'],
      ['Geschichte', '„Rettet den Pfeil“ auf der Startseite erzählt in sechs Kapiteln, wie die Kneipe überlebt. Überspringen geht immer. Dort stehen auch die Geschichten der Stammgäste.'],
      ['Münzen und Laden', 'Am meisten bringen Siege, vor allem in Turnieren, dazu Tagesziele und Aufträge der Gäste. Im Laden steht das Günstige vorn. Was „Belohnung“ heißt, gibt es nur für einen Titel.'],
      ['Hausregeln', 'In der Karriere kannst du dir ein Match freiwillig schwerer machen. Dann bringt ein Sieg mehr Münzen. Eine Niederlage kostet nichts extra.'],
      ['Automaten', 'In der Spielhalle sind drei Runden am Tag frei, danach kosten sie eine Spielmarke. Gute Runden bringen Lose, die Lotte gegen Preise tauscht.'],
      ['Ansager', 'Bei Stadt- und Kronenmeisterschaft ruft auf Wunsch ein Ansager auf Englisch aus, was geworfen wurde. Drei Stimmen stehen in den Optionen zur Wahl, jede mit Hörprobe.'],
      ['Hin und wieder', 'Schau öfter vorbei: Vor dem Fenster gilt deine echte Uhrzeit, manche Abende sind besonders, und nach einem Turnier erscheint der Kneipenbote.']
    ] as const
  }
};
